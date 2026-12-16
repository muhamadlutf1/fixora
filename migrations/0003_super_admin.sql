ALTER TABLE user_role_assignments RENAME TO user_role_assignments_previous;

CREATE TABLE user_role_assignments (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('ADMIN', 'IT_GA', 'SUPER_ADMIN')),
  assigned_by TEXT REFERENCES users(id),
  assigned_at TEXT NOT NULL
);

INSERT INTO user_role_assignments (user_id, role, assigned_by, assigned_at)
SELECT user_id, role, assigned_by, assigned_at
FROM user_role_assignments_previous;

DROP TABLE user_role_assignments_previous;

CREATE TABLE ticket_activities_new (
  id TEXT PRIMARY KEY NOT NULL,
  ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  actor_id TEXT NOT NULL REFERENCES users(id),
  actor_role TEXT NOT NULL CHECK (actor_role IN ('EMPLOYEE', 'ADMIN', 'IT_GA', 'SUPER_ADMIN')),
  action TEXT NOT NULL,
  description TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  created_at TEXT NOT NULL
);

INSERT INTO ticket_activities_new (
  id, ticket_id, actor_id, actor_role, action, description,
  previous_status, new_status, created_at
)
SELECT
  id, ticket_id, actor_id, actor_role, action, description,
  previous_status, new_status, created_at
FROM ticket_activities;

DROP TABLE ticket_activities;
ALTER TABLE ticket_activities_new RENAME TO ticket_activities;

CREATE INDEX ticket_activities_ticket_created_idx
  ON ticket_activities(ticket_id, created_at);
