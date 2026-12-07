CREATE TABLE user_profile (
  id integer PRIMARY KEY,
  display_name text NOT NULL DEFAULT '',
  goals text NOT NULL DEFAULT '[]',
  goal_note text NOT NULL DEFAULT '',
  issues text NOT NULL DEFAULT '[]',
  issue_note text NOT NULL DEFAULT '',
  training_days text NOT NULL DEFAULT '[1,2,3,4,5]',
  schedule text NOT NULL DEFAULT '[6,0,1,2,3,4,5]',
  experience text NOT NULL DEFAULT 'unspecified',
  music_genres text NOT NULL DEFAULT '[]',
  music_note text NOT NULL DEFAULT '',
  playlist_url text NOT NULL DEFAULT '',
  onboarded integer NOT NULL DEFAULT 0,
  legacy integer NOT NULL DEFAULT 0,
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
INSERT INTO user_profile (id, display_name, goals, goal_note, issues, issue_note, training_days, schedule, experience, music_genres, music_note, playlist_url, onboarded, legacy, created_at, updated_at)
SELECT 1, '', '[]', '', '[]', '', '[1,2,3,4,5]', '[6,0,1,2,3,4,5]', 'unspecified', '[]', '', '', 1, 1, CAST(strftime('%s', 'now') AS integer) * 1000, CAST(strftime('%s', 'now') AS integer) * 1000
WHERE EXISTS (SELECT 1 FROM settings);
--> statement-breakpoint
CREATE TABLE personal_routine (
  id integer PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  rationale text NOT NULL DEFAULT '',
  built_by text NOT NULL DEFAULT 'agent',
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE routine_slots (
  id integer PRIMARY KEY AUTOINCREMENT,
  template_index integer NOT NULL,
  day_title text NOT NULL DEFAULT '',
  day_focus text NOT NULL DEFAULT '',
  block_id text NOT NULL,
  block_title text NOT NULL,
  block_kind text NOT NULL DEFAULT 'superset',
  block_rounds integer NOT NULL DEFAULT 3,
  block_note text NOT NULL DEFAULT '',
  position integer NOT NULL,
  slot_id text NOT NULL,
  exercise_name text NOT NULL,
  prescription text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'strength',
  alternatives text NOT NULL DEFAULT '[]'
);
