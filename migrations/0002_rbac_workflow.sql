CREATE TABLE IF NOT EXISTS user_role_assignments (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'IT_GA')),
  assigned_by TEXT REFERENCES users(id),
  assigned_at TEXT NOT NULL
);

ALTER TABLE tickets ADD COLUMN assigned_to TEXT REFERENCES users(id);
ALTER TABLE tickets ADD COLUMN assigned_team TEXT;
ALTER TABLE tickets ADD COLUMN awaiting_role TEXT
  CHECK (awaiting_role IS NULL OR awaiting_role IN ('ADMIN', 'IT_GA'));
ALTER TABLE tickets ADD COLUMN reviewed_by TEXT REFERENCES users(id);
ALTER TABLE tickets ADD COLUMN approved_by TEXT REFERENCES users(id);
ALTER TABLE tickets ADD COLUMN forwarded_by TEXT REFERENCES users(id);
ALTER TABLE tickets ADD COLUMN resolved_by TEXT REFERENCES users(id);
ALTER TABLE tickets ADD COLUMN closed_by TEXT REFERENCES users(id);

CREATE INDEX IF NOT EXISTS tickets_assigned_to_updated_idx
  ON tickets(assigned_to, updated_at DESC);
CREATE INDEX IF NOT EXISTS tickets_assigned_team_updated_idx
  ON tickets(assigned_team, updated_at DESC);

CREATE TABLE IF NOT EXISTS ticket_activities (
  id TEXT PRIMARY KEY NOT NULL,
  ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL REFERENCES users(id),
  actor_role TEXT NOT NULL CHECK (actor_role IN ('EMPLOYEE', 'ADMIN', 'IT_GA')),
  action TEXT NOT NULL,
  description TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS ticket_activities_ticket_created_idx
  ON ticket_activities(ticket_id, created_at);
