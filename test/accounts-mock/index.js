// Stands in for the login service's Internal entrypoint in the tests: the TenantDirectory (tenantsOf, tenant) and the
// household operations the calendar is allowed (ensureHouseholdTenant, setHouseholdMember, removeHouseholdMember),
// with the login service's rules that matter here: kind household only, one owner kept, idempotent.
// GET /mock/tenants answers its state, for the tests to read.
import { WorkerEntrypoint } from 'cloudflare:workers';

const TID = /^t-[0-9a-f]{12}$/;

async function schema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS tenants (id TEXT PRIMARY KEY, name TEXT, kind TEXT, status TEXT DEFAULT 'active')`),
    db.prepare(`CREATE TABLE IF NOT EXISTS tenant_members (tenant_id TEXT, user_id TEXT, role TEXT, PRIMARY KEY (tenant_id, user_id))`),
  ]);
}

export class Internal extends WorkerEntrypoint {
  get db() { return this.env.DB; }
  async tenantsOf(userId) {
    await schema(this.db);
    const r = await this.db.prepare(`SELECT t.id, t.name, m.role FROM tenant_members m JOIN tenants t ON t.id = m.tenant_id
                                     WHERE m.user_id = ? AND t.status = 'active' ORDER BY t.name`).bind(userId).all();
    return r.results;
  }
  async tenant(id) {
    await schema(this.db);
    const t = await this.db.prepare('SELECT id, name, kind, status FROM tenants WHERE id = ?').bind(id).first();
    if (!t) return null;
    const m = await this.db.prepare('SELECT user_id AS user, role FROM tenant_members WHERE tenant_id = ?').bind(id).all();
    return { tenant: t, members: m.results.map((x) => ({ ...x, handle: null })) };
  }
  async ensureHouseholdTenant(app, { id, name, owner }) {
    if (app !== 'calendar') return { error: 'not allowed' };
    if (!TID.test(id)) return { error: 'bad id' };
    await schema(this.db);
    const t = await this.db.prepare('SELECT kind FROM tenants WHERE id = ?').bind(id).first();
    if (t && t.kind !== 'household') return { error: 'not a household' };
    if (!t) await this.db.prepare(`INSERT INTO tenants (id, name, kind) VALUES (?,?,'household')`).bind(id, name).run();
    await this.db.prepare(`INSERT INTO tenant_members VALUES (?,?,'owner') ON CONFLICT DO UPDATE SET role = 'owner'`).bind(id, owner).run();
    return { tenant: { id, name, kind: 'household', status: 'active' }, created: !t };
  }
  async setHouseholdMember(app, tenantId, userId, role) {
    if (app !== 'calendar' || !['admin', 'member'].includes(role)) return { error: 'not allowed' };
    const cur = await this.db.prepare('SELECT role FROM tenant_members WHERE tenant_id = ? AND user_id = ?').bind(tenantId, userId).first();
    if (cur?.role === 'owner') return { member: { user: userId, role: 'owner' } };
    await this.db.prepare(`INSERT INTO tenant_members VALUES (?,?,?) ON CONFLICT DO UPDATE SET role = excluded.role`).bind(tenantId, userId, role).run();
    return { member: { user: userId, role } };
  }
  async removeHouseholdMember(app, tenantId, userId) {
    if (app !== 'calendar') return { error: 'not allowed' };
    const cur = await this.db.prepare('SELECT role FROM tenant_members WHERE tenant_id = ? AND user_id = ?').bind(tenantId, userId).first();
    if (cur?.role === 'owner') return { error: 'an owner stays' };
    await this.db.prepare('DELETE FROM tenant_members WHERE tenant_id = ? AND user_id = ?').bind(tenantId, userId).run();
    return { removed: Boolean(cur) };
  }
}

export default {
  async fetch(request, env) {
    await schema(env.DB);
    const t = await env.DB.prepare('SELECT * FROM tenants ORDER BY id').all();
    const m = await env.DB.prepare('SELECT * FROM tenant_members ORDER BY tenant_id, user_id').all();
    return Response.json({ tenants: t.results, members: m.results });
  },
};
