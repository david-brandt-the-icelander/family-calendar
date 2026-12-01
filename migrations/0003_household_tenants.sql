-- Each household's login-service tenant (decision households-as-tenants). NULL until the move has made it.
-- The calendar's own members table stays: the way back, and the names and pictures the login service does not keep.
ALTER TABLE households ADD COLUMN tenant_id TEXT;
CREATE UNIQUE INDEX idx_households_tenant ON households(tenant_id) WHERE tenant_id IS NOT NULL;
