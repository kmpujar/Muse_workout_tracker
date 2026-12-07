import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  startDate: text("start_date").notNull(),
  // Goal-block length in weeks: 12, 16, or 20 depending on the goal.
  // The program continues block after block, unbounded.
  blockLength: integer("block_length").notNull().default(12),
  // Program design version: 1 is the previous day design, kept
  // restorable; 2 is the research-aligned design. Switching versions
  // never touches logged sessions, logs, or check rows.
  programVersion: integer("program_version").notNull().default(2),
});

export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull().unique(),
  week: integer("week").notNull(),
  cycle: integer("cycle").notNull(),
  dayIndex: integer("day_index").notNull(),
  title: text("title").notNull(),
  status: text("status", { enum: ["in_progress", "completed"] })
    .notNull()
    .default("in_progress"),
  kneePain: integer("knee_pain"),
  notes: text("notes").notNull().default(""),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const exerciseLogs = sqliteTable("exercise_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  slotId: text("slot_id").notNull(),
  name: text("name").notNull(),
  swappedFrom: text("swapped_from"),
  setsData: text("sets_data").notNull().default("[]"),
  note: text("note").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const checkItems = sqliteTable("check_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  itemId: text("item_id").notNull(),
  label: text("label").notNull(),
  done: integer("done").notNull().default(0),
});

// Day swaps: when two days in the same Sun–Sat week are exchanged
// (e.g. a bike ride replaces Monday's strength session, so the strength
// session moves to the other day — or a missed Monday session moves to
// Saturday and Monday becomes a rest day), the row for a date records
// what actually runs on that date: 0–4 are the week's training
// templates, 5–6 mean a rest day. No row means the date runs its own
// calendar day. A swap only exchanges two dates' assignments, so the
// week always keeps exactly 3 strength days and 2 rest days.
export const dayAssignments = sqliteTable("day_assignments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull().unique(),
  dayIndex: integer("day_index").notNull(),
});

// Adhoc exercises: anything done outside the program (a bike ride, a
// hike, an extra lift), logged against a date. Deliberately separate
// from sessions/exercise_logs so an adhoc entry works on rest days and
// days before the program start, and never feeds session completion,
// volume, or bests. `detail` is free-form ("20 mi", "3 × 10 @ 50 lb",
// "45 min") because adhoc work has no single unit.
export const adhocExercises = sqliteTable("adhoc_exercises", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  name: text("name").notNull(),
  detail: text("detail").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Goal-block settings live on the settings row: block_length is 12,
// 16, or 20 weeks depending on the goal. The program itself is
// unbounded; blocks repeat and progress, they do not end it.

// The comprehensive exercise list, stored in the local database:
// every exercise in the program template (all days, blocks, warm-ups,
// cool-downs, rest days, swaps and alternatives) tagged with the
// muscle groups it trains, plus one occurrence row per exercise per
// day/block/context/role. Occurrences carry the week inside a goal
// block (1-20), so the same stored list serves 12, 16, and 20-week
// blocks and every later block. The client rebuilds the list from
// the program template and re-syncs it when the hash changes.
export const exerciseCatalog = sqliteTable("exercise_catalog", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  normalizedName: text("normalized_name").notNull().unique(),
  name: text("name").notNull(),
  primaryMuscles: text("primary_muscles").notNull().default("[]"),
  secondaryMuscles: text("secondary_muscles").notNull().default("[]"),
  pattern: text("pattern").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const exerciseOccurrences = sqliteTable("exercise_occurrences", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  exerciseNormalizedName: text("exercise_normalized_name").notNull(),
  cycleScope: text("cycle_scope").notNull(),
  dayIndex: integer("day_index").notNull(),
  dayTitles: text("day_titles").notNull().default("[]"),
  blockId: text("block_id").notNull(),
  blockTitle: text("block_title").notNull(),
  context: text("context").notNull(),
  slotIds: text("slot_ids").notNull().default("[]"),
  role: text("role").notNull(),
  alternativeFor: text("alternative_for").notNull().default("[]"),
  weeks: text("weeks").notNull().default("[]"),
  prescriptions: text("prescriptions").notNull().default("[]"),
  setsByWeek: text("sets_by_week").notNull().default("{}"),
});

export const exerciseCatalogMeta = sqliteTable("exercise_catalog_meta", {
  id: integer("id").primaryKey(),
  hash: text("hash").notNull(),
  exerciseCount: integer("exercise_count").notNull().default(0),
  occurrenceCount: integer("occurrence_count").notNull().default(0),
  syncedAt: integer("synced_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
