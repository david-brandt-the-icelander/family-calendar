// Households as login-service tenants (decision households-as-tenants).
//
// Each household has a tenant of kind "household" (households.tenant_id). Who is in it, and as what, is the login
// service's: the calendar asks its TenantDirectory (tenant, tenantsOf) and changes it through the Internal operations
// the calendar's APPS entry allows ("householdTenants": ensureHouseholdTenant, setHouseholdMember,
// removeHouseholdMember). Roles: the tenant's owner and admins are the calendar's admins, its members the calendar's
// members; a guest is not let in.
//
// MEMBERSHIP chooses where membership is read from: "tables" (the calendar's own `members`, as before; the default)
// or "tenants". The calendar's own tables are still written in both modes, so going back to "tables" loses nothing.
// The tests bind a stand-in directory as TENANTS (test/accounts-mock/); in production it is ACCOUNTS.

export const tenantMode = (env) => env.MEMBERSHIP === 'tenants';
export const directory = (env) => env.TENANTS ?? env.ACCOUNTS;

/** t- and the first 12 hex digits of the household's uuid: the id format the login service takes. */
export const tenantIdFor = (householdId) => `t-${householdId.replace(/-/g, '').slice(0, 12).toLowerCase()}`;

/** The calendar's role for a tenant role, or null for one it does not let in. */
export const calendarRole = (tenantRole) =>
  tenantRole === 'owner' || tenantRole === 'admin' ? 'admin' : tenantRole === 'member' ? 'member' : null;

class TenantFailure extends Error {}
export const isTenantFailure = (e) => e instanceof TenantFailure;

async function call(env, op, ...args) {
  const dir = directory(env);
  if (!dir || typeof dir[op] !== 'function') throw new TenantFailure(`the login service has no ${op}`);
  const r = await dir[op](...args);
  if (r && r.error) throw new TenantFailure(`${op}: ${r.error}`);
  return r;
}

/** Make (or find) the household's tenant with `owner` its owner, and record its id here. Idempotent. */
export async function ensureTenant(env, household, owner, by) {
  const id = household.tenant_id || tenantIdFor(household.id);
  const r = await call(env, 'ensureHouseholdTenant', 'calendar', { id, name: household.name, owner, by });
  if (household.tenant_id !== id) {
    await env.DB.prepare('UPDATE households SET tenant_id = ? WHERE id = ? AND tenant_id IS NULL').bind(id, household.id).run();
  }
  return { id, created: Boolean(r?.created) };
}

export const setMember = (env, tenantId, userId, role, by) => call(env, 'setHouseholdMember', 'calendar', tenantId, userId, role, by);
export const removeTenantMember = (env, tenantId, userId, by) => call(env, 'removeHouseholdMember', 'calendar', tenantId, userId, by);

/** The person's households, from the login service: [{ id, name, role }] in the order they were made. */
export async function householdsFromTenants(env, userId) {
  const refs = (await call(env, 'tenantsOf', userId)) ?? [];
  const roleOf = new Map();
  for (const t of refs) { const role = calendarRole(t.role); if (role) roleOf.set(t.id, role); }
  if (!roleOf.size) return [];
  const ids = [...roleOf.keys()];
  const rows = (await env.DB
    .prepare(`SELECT id, name, tenant_id FROM households WHERE tenant_id IN (${ids.map(() => '?').join(',')})
               ORDER BY created_at ASC, rowid ASC`)
    .bind(...ids).all()).results ?? [];
  return rows.map((h) => ({ id: h.id, name: h.name, role: roleOf.get(h.tenant_id) }));
}

/** A household's members, from the login service, with the name and picture the calendar last saw. */
export async function membersFromTenant(env, householdId) {
  const h = await env.DB.prepare('SELECT tenant_id FROM households WHERE id = ?').bind(householdId).first();
  if (!h?.tenant_id) return [];
  const t = await call(env, 'tenant', h.tenant_id);
  if (!t || t.tenant?.status !== 'active') return [];
  const seen = new Map(((await env.DB
    .prepare('SELECT user_id, name, picture FROM members WHERE household_id = ?').bind(householdId).all()).results ?? [])
    .map((m) => [m.user_id, m]));
  return t.members
    .map((m) => ({ id: m.user, role: calendarRole(m.role), name: seen.get(m.user)?.name ?? 'Someone', picture: seen.get(m.user)?.picture ?? null }))
    .filter((m) => m.role)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * The move: every household gets its tenant, its creator (or, failing that, its first admin) the owner, every other
 * member at their calendar role. Safe to run again: each step is idempotent, and a run only adds or corrects, never
 * removes. Returns what it did, by id only.
 */
export async function backfill(env, by) {
  const households = (await env.DB.prepare('SELECT id, name, created_by, tenant_id FROM households ORDER BY created_at, rowid').all()).results ?? [];
  const report = [];
  for (const h of households) {
    const ms = (await env.DB
      .prepare('SELECT user_id, role FROM members WHERE household_id = ? ORDER BY joined_at, rowid').bind(h.id).all()).results ?? [];
    if (!ms.length) { report.push({ household: h.id, skipped: 'no members' }); continue; }
    const owner = ms.find((m) => m.user_id === h.created_by && m.role === 'admin')?.user_id
      ?? ms.find((m) => m.role === 'admin')?.user_id ?? ms[0].user_id;
    const t = await ensureTenant(env, h, owner, by);
    const set = [];
    for (const m of ms) {
      if (m.user_id === owner) continue;
      await setMember(env, t.id, m.user_id, m.role === 'admin' ? 'admin' : 'member', by);
      set.push({ user: m.user_id, role: m.role });
    }
    report.push({ household: h.id, tenant: t.id, created: t.created, owner, members: set });
  }
  return report;
}
