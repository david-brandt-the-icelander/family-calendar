-- Membership is the login service's (decision households-as-tenants); the move was verified on 2026-12-01.
-- What the calendar still needs of a person is the name and picture it last saw, which the login service's tenant
-- directory does not give: one row per person, not per household.
CREATE TABLE profiles (
  user_id  TEXT PRIMARY KEY,                    -- the login service's id
  name     TEXT NOT NULL,
  picture  TEXT,
  seen_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO profiles (user_id, name, picture)
  SELECT user_id, name, picture FROM members WHERE rowid IN (SELECT MAX(rowid) FROM members GROUP BY user_id);
DROP TABLE members;
