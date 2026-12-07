CREATE TABLE adhoc_exercises (
  id integer PRIMARY KEY AUTOINCREMENT,
  date text NOT NULL,
  name text NOT NULL,
  detail text NOT NULL DEFAULT '',
  created_at integer NOT NULL,
  updated_at integer NOT NULL
);
