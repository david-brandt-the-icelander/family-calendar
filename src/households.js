// Households, their members and invites. A household is the isolation boundary: it is created for
// somebody the first time they open the calendar, and anybody else gets in by an invite link.
// Who is in a household is its login-service tenant's (src/tenants.js); the calendar keeps names and pictures only.

import { json, fail, uuid, randomToken } from './lib.js';
import { ensureTenant, setMember, removeTenantMember, householdsFromTenants, membersFromTenant } from './tenants.js';

const INVITE_DAYS = 7;
export const INVITE_RE = /^[A-Za-z0-9_-]{16,64}$/;

/** Keep the name and picture we show for a person current: the login service is the authority. */
export async function touchMember(env, user) {
  await env.DB
    .prepare(`INSERT INTO profiles (user_id, name, picture) VALUES (?,?,?)
              ON CONFLICT(user_id) DO UPDATE SET name = excluded.name, picture = excluded.picture, seen_at = datetime('now')`)
    .bind(user.id, user.name || user.email || 'Someone', user.picture ?? null)
    .run();
}

export const myHouseholds = (env, userId) => householdsFromTenants(env, userId);

/** First visit: a household of one, and that person the owner of its tenant. */
export async function createHouseholdFor(env, user) {
  const id = uuid();
  const name = String(user.name || user.email || 'Family').slice(0, 80);
  await env.DB.prepare('INSERT INTO households (id, name, created_by) VALUES (?,?,?)').bind(id, name, user.id).run();
  try {
    await ensureTenant(env, { id, name, tenant_id: null }, user.id, user.id);
  } catch (e) {
    await env.DB.prepare('DELETE FROM households WHERE id = ?').bind(id).run();
    throw e;
  }
  return { id, name, role: 'admin' };
}

export async function membership(env, householdId, userId) {
  return (await membersFromTenant(env, householdId)).find((m) => m.id === userId) ?? null;
}

export const members = (env, householdId) => membersFromTenant(env, householdId);

export async function renameHousehold(env, householdId, body) {
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
  if (!name) return fail('name_required', 400, 'name is required');
  await env.DB.prepare('UPDATE households SET name = ? WHERE id = ?').bind(name, householdId).run();
  return json({ ok: true });
}

export async function createInvite(env, user, householdId, origin, base = '/apps/z-calendar') {
  const token = randomToken(24);
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM invites WHERE expires_at <= datetime('now')`),
    env.DB
      .prepare(`INSERT INTO invites (token, household_id, created_by, expires_at)
                VALUES (?,?,?, datetime('now', '+${INVITE_DAYS} days'))`)
      .bind(token, householdId, user.id),
  ]);
  return json({ token, url: `${origin}${base}/join/${token}`, days: INVITE_DAYS }, 201);
}

export async function listInvites(env, householdId) {
  const rows = await env.DB
    .prepare(`SELECT token, created_at, expires_at FROM invites
               WHERE household_id = ? AND expires_at > datetime('now') ORDER BY created_at DESC`)
    .bind(householdId).all();
  return json({ invites: rows.results ?? [] });
}

export async function revokeInvite(env, householdId, token) {
  await env.DB.prepare('DELETE FROM invites WHERE household_id = ? AND token = ?').bind(householdId, token).run();
  return json({ ok: true });
}

/**
 * Spend an invite: the person joins that household's tenant as a member, and the link is gone. Single use, so a link
 * pasted into a group chat lets in exactly one person. Returns the household id, or null.
 */
export async function acceptInvite(env, user, token) {
  const inv = await env.DB
    .prepare(`DELETE FROM invites WHERE token = ? AND expires_at > datetime('now') RETURNING household_id, created_by`)
    .bind(token).first();
  if (!inv) return null;
  const h = await env.DB.prepare('SELECT id, name, tenant_id, created_by FROM households WHERE id = ?').bind(inv.household_id).first();
  const t = await ensureTenant(env, h, h.created_by, user.id);
  // Never lowers anyone: someone already in the tenant keeps their role.
  if (!(await membership(env, h.id, user.id))) await setMember(env, t.id, user.id, 'member', inv.created_by ?? user.id);
  await dropEmptyOwnHouseholds(env, user.id, inv.household_id);
  return inv.household_id;
}

/**
 * Whoever opens the calendar before following an invite already has a household of one, made on
 * their first visit; the client shows only the first household, so they would never see the one
 * they joined. A household of theirs with nobody else, no people and no schedules holds nothing:
 * it goes. One with anything in it stays. Its tenant stays in the login service, which the calendar ignores
 * once no household names it.
 */
async function dropEmptyOwnHouseholds(env, userId, joinedId) {
  const mine = await householdsFromTenants(env, userId);
  const candidates = (await Promise.all(mine.filter((h) => h.id !== joinedId).map(async (h) => {
    const row = await env.DB.prepare(
      `SELECT h.id FROM households h WHERE h.id = ?1 AND h.created_by = ?2
          AND NOT EXISTS (SELECT 1 FROM people p    WHERE p.household_id = h.id)
          AND NOT EXISTS (SELECT 1 FROM schedules s WHERE s.household_id = h.id)`).bind(h.id, userId).first();
    if (!row) return null;
    const ms = await membersFromTenant(env, h.id);
    return ms.every((m) => m.id === userId) ? h.id : null;
  }))).filter(Boolean);
  if (!candidates.length) return;
  await env.DB.batch(candidates.flatMap((id) => [
    env.DB.prepare('DELETE FROM invites WHERE household_id = ?').bind(id),
    env.DB.prepare('DELETE FROM households WHERE id = ?').bind(id),
  ]));
}

/** An admin removes anybody else; anybody may leave. Their own schedules go with them. */
export async function removeMember(env, actor, role, householdId, userId) {
  if (userId !== actor.id && role !== 'admin') return fail('forbidden', 403, 'only an admin removes somebody else');
  const all = await members(env, householdId);
  const target = all.find((m) => m.id === userId);
  if (!target) return fail('not_found', 404, 'not in this household');
  if (target.role === 'admin' && all.filter((m) => m.role === 'admin').length <= 1) return fail('last_admin', 409, 'a household needs an admin');
  const h = await env.DB.prepare('SELECT tenant_id FROM households WHERE id = ?').bind(householdId).first();
  // The login service refuses to remove a tenant's owner: the household's owner stays (they hand it over there).
  const r = await removeTenantMember(env, h.tenant_id, userId, actor.id).catch((e) => ({ refused: String(e.message) }));
  if (r?.refused) return fail('owner_stays', 409, 'the household\'s owner cannot be removed here');
  await env.DB.prepare(`DELETE FROM schedules WHERE household_id = ? AND owner_kind = 'user' AND owner_id = ?`).bind(householdId, userId).run();
  return json({ ok: true });
}
