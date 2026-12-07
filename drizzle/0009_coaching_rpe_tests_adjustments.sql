CREATE TABLE readiness_logs (
  id integer PRIMARY KEY AUTOINCREMENT,
  date text NOT NULL UNIQUE,
  readiness text NOT NULL,
  note text NOT NULL DEFAULT '',
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE exercise_rpe (
  id integer PRIMARY KEY AUTOINCREMENT,
  session_id integer NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  slot_id text NOT NULL,
  exercise_name text NOT NULL,
  rpe integer NOT NULL,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX exercise_rpe_session_slot_idx ON exercise_rpe (session_id, slot_id);
--> statement-breakpoint
CREATE TABLE fitness_tests (
  id integer PRIMARY KEY AUTOINCREMENT,
  date text NOT NULL,
  kind text NOT NULL,
  value real NOT NULL,
  unit text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  created_at integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE week_adjustments (
  id integer PRIMARY KEY AUTOINCREMENT,
  week_start text NOT NULL,
  kind text NOT NULL,
  reason text NOT NULL DEFAULT '',
  plan_json text NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'active',
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
