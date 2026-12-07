ALTER TABLE settings ADD COLUMN block_length integer NOT NULL DEFAULT 12;
--> statement-breakpoint
CREATE TABLE exercise_catalog (
  id integer PRIMARY KEY AUTOINCREMENT,
  normalized_name text NOT NULL UNIQUE,
  name text NOT NULL,
  primary_muscles text NOT NULL DEFAULT '[]',
  secondary_muscles text NOT NULL DEFAULT '[]',
  pattern text NOT NULL DEFAULT '',
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE exercise_occurrences (
  id integer PRIMARY KEY AUTOINCREMENT,
  exercise_normalized_name text NOT NULL,
  cycle_scope text NOT NULL,
  day_index integer NOT NULL,
  day_titles text NOT NULL DEFAULT '[]',
  block_id text NOT NULL,
  block_title text NOT NULL,
  context text NOT NULL,
  slot_ids text NOT NULL DEFAULT '[]',
  role text NOT NULL,
  alternative_for text NOT NULL DEFAULT '[]',
  weeks text NOT NULL DEFAULT '[]',
  prescriptions text NOT NULL DEFAULT '[]',
  sets_by_week text NOT NULL DEFAULT '{}'
);
--> statement-breakpoint
CREATE INDEX exercise_occurrences_exercise_idx ON exercise_occurrences (exercise_normalized_name);
--> statement-breakpoint
CREATE TABLE exercise_catalog_meta (
  id integer PRIMARY KEY,
  hash text NOT NULL,
  exercise_count integer NOT NULL DEFAULT 0,
  occurrence_count integer NOT NULL DEFAULT 0,
  synced_at integer NOT NULL
);
