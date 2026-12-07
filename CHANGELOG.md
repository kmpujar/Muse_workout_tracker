# Changelog — public Workout Tracker

## Coaching update (unreleased — not yet pushed)

Three trainer-first features, plus a full scientific audit of the
program itself. No external hosting was added and none is planned:
the app stays a Muse-hosted tracker, each person's Muse holding
their own data, no shared backend to maintain.

### 1. Auto-progression + RPE check-in

- **New: `client/src/coaching.ts`** — the coaching rules as pure,
  tested logic (no React, no network): double progression
  (`suggestNext`), RPE-based auto-regulation, readiness
  adjustment, life-happens plans, fitness-test parsing, deltas,
  due dates, and next-block advice. Sources are cited in the file
  header (double progression / RP / ACSM volume landmarks in
  `docs/research/comprehensive-full-body-plans-and-arms/report.md`;
  RPE and pain rules in `docs/research/program-science-check/` and
  `docs/research/ski-strength-mobility-carving/`).
- **New: `client/src/coaching.test.ts`** — 22 tests, 42
  assertions, all passing. Covers add-load / add-rep / hold /
  back-off, upper (+5 lb) vs lower (+10 lb, rounded to the nearest
  5 lb) steps, bodyweight progression, wrecked-readiness override,
  stall detection, test parsing/deltas, and all four life-happens
  plans.
- **New tables: `drizzle/0009_coaching_rpe_tests_adjustments.sql`**
  (journal idx 8) — `readiness_logs` (one row per date),
  `exercise_rpe` (one RPE per session + slot, unique index),
  `fitness_tests`, `week_adjustments`. Verified by applying
  migrations 0001–0009 to a scratch SQLite database: all four
  tables created, inserts work, the RPE unique index rejects
  duplicates.
- **New server actions in `server/src/actions.ts`** —
  `getCoachingState` (readiness + RPE joined to session dates +
  tests + adjustments), `saveReadiness`, `saveExerciseRpe`
  (upsert per session + slot), `saveFitnessTest`,
  `createWeekAdjustment`, `updateWeekAdjustment` (active /
  completed / dismissed). All validated with zod; `saveReadiness`
  and `saveExerciseRpe` upsert rather than duplicate.
- **UI in `client/src/App.tsx`** — readiness picker (Fresh / Okay
  / Wrecked) at the top of training day sheets, with the
  adjustment note; RPE picker (6–10) on each logged exercise
  once a set is done, with the "RPE 7 or less at the top reps is
  what earns more weight" hint; a "Next time: …" suggestion chip
  under each exercise's prescription, with a stall note when a
  lift has not moved in 3 sessions; a new **Coach tab**
  (`CoachView`) with the next-loads list (prescriptions read from
  the program template, so double progression applies against the
  real rep range), the life-happens picker, and the test log.
- **Rule, in plain words (shown in the app):** add weight only
  when you hit the top of the rep range on every set with a couple
  of reps left (RPE 7 or less). Inside the range, hold the load
  and add a rep. Below the range at RPE 9–10, pull back about 10%.
  Wrecked today overrides everything to a 10% back-off.

### 2. Life-happens adjustment

- `planLifeAdjustment` in `client/src/coaching.ts`; UI in the
  Coach tab. One revised week per situation, not a redesign:
  - **Missed a session** — moves it to the next rest day (one tap
    applies the move through the existing `swapDays` action);
    if no rest day is left, it rolls to next week. 100% volume.
  - **Sick** — rest until the fever is gone, then two anchor
    sessions at Short size, no plyo, no heavy legs. ~50% volume.
  - **Sore / achy** — press day and easy runs stay; leg days go
    low-impact at half leg volume, no plyo. ~60% volume. Sharp
    pain, swelling, or a changed gait is a clinician's call, not a
    program tweak.
  - **Travelling** — two 20–30 minute bodyweight hotel sessions
    plus one easy run or bike ride. ~40% volume.
- Plans save per week via `createWeekAdjustment` (with an optional
  "what happened" note), list under "Active plans this block",
  and dismiss via `updateWeekAdjustment`. The 5-day intent and the
  rest days are preserved in every plan.

### 3. Test / re-test every block

- Six tests in `client/src/coaching.ts` (`FITNESS_TESTS`): 5K run
  time (mm:ss), bench / squat / deadlift 5RM (lb), ankle
  dorsiflexion knee-to-wall (cm), single-leg balance (sec), each
  with a plain-language "how to test" line.
- Coach tab form logs a test (`parseTestValue` handles `24:30`
  for the 5K); the first result per kind is the baseline, later
  results show % change vs baseline (sign-corrected for timed
  tests), a re-test-due flag after 35 days, and one line of
  next-block advice (`nextBlockAdvice`: ≥+5% keep and raise
  loads; flat hold; −5% or worse rebuild and re-test in 4 weeks).

### Program audit — scientific coherence fixes

Audited every day (order, volume, intensity, exercise selection),
every week (progression, recovery), and every block (goal, deload,
test) in `client/src/program.ts`, against `docs/research/`. No new
exercise was added. Fixes, all verified by the audit script:

- **(A) Deloads added work — fixed.** Block C first appeared in
  Week 4 and the run-day conditioning finisher first appeared in
  Week 4, so deload weeks had *more* checklist items than the
  weeks they were meant to recover from. Deload weeks now drop
  Block C and the conditioning finisher entirely; strength sets
  65 → 34 (−48%), checklist items 69 → 63 (v1) instead of rising.
- **(B) Long-run spike — fixed.** The Week 9 → test jump was
  5 → 6.2 mi (+24%). Week 8's cutback is now 4.0 (was 3.5) and
  Week 9 is 5.5, so the test is +13% — a one-off checkpoint, not
  a training jump. (16/20-week blocks already built +0.5 mi/week
  to ~6.0 before the test.)
- **(C) Taper barely tapered — fixed.** Taper was 74 → 66 sets
  (−11%); recreational-10K taper guidance is ~20–40%. Taper
  weeks now run Block B at 2 rounds and Block C at 1 round, and
  drop the conditioning finisher: 74 → 50 sets (−32%).
- **(D) Test-week legs — lightened.** Test week (Week 10) ran
  full heavy legs (bench 4×5, squat 4×5, deadlift 4×4) on top of
  the 6.2-mile test. Block A on Squat and Deadlift Day is now
  deload-style (2 rounds) in test week, and the conditioning
  finisher is dropped: 74 → 58 sets.
- **(G) Conditioning finisher after runs — removed.** Run days
  in Build carried an extra finisher (e.g. a bike interval after
  the long run) — fatigue where the run already did the work.
  No run day carries a conditioning finisher in any week now.
- **(H) Knee block capped.** The knee block grew to 5 items in
  Build — a second leg session on a press day. It is now capped
  at 3 items in Build and 2 in deload/taper (2 in Rebuild,
  unchanged).
- **(K) Static stretch in a dynamic warm-up — removed.** Press
  Day's first warm-up variant held an "Overhead triceps stretch
  20 sec / side" while its own note said static holds wait for
  the cool-down. Replaced with wall slides (dynamic, already in
  rotation). Static triceps work stays in the cool-down.
- **(L) Run-day time label — fixed.** Run days were labelled
  "~90 min total"; a 2-mile easy run plus warm-up, core, and
  cool-down is ~40–45 minutes. Labels now read ~40–45 min.
- **"Why today" — added.** `DayPlan.why` (one plain-language
  line: the phase this week + what the day is for) is set for
  every day of every week and rendered at the top of the day
  sheet ("Why today: …"). No jargon.
- **Audit script hardened.** `scripts/program-audit.ts` now
  asserts all of the above for Versions 1 and 2 and exits
  non-zero on failure: deload checklist/strength cuts, taper
  20–40%, long-run jump ≤15%, test-week Block A at 2 rounds with
  no finisher, no finisher on run days, knee-block caps, no
  static stretch in warm-ups, and a "why" line on every day.

### What changed per file

- `client/src/coaching.ts` — **new** (coaching rules, pure logic).
- `client/src/coaching.test.ts` — **new** (22 tests).
- `client/src/App.tsx` — Coach tab + `CoachView`; readiness
  picker, RPE picker, suggestion chips on day sheets; `coaching`
  query wired into `App` and `DaySheet`; Coach tab added to the
  tab bar.
- `client/src/program.ts` — `DayPlan.why` + `dayWhy()`; deload /
  taper / test-week round and filter rules; long-run miles
  (W8 4.0, W9 5.5); knee-block cap in `withKneeBlock`; warm-up
  stretch fix; run-day focus labels; conditioning finisher
  removed from run days; unused `TUE_COND` / `THU_COND` removed.
- `server/src/schema.ts` — `readinessLogs`, `exerciseRpe`,
  `fitnessTests`, `weekAdjustments` tables.
- `server/src/actions.ts` — six coaching actions (see above).
- `drizzle/0009_coaching_rpe_tests_adjustments.sql` — **new**
  migration; `drizzle/meta/_journal.json` idx 8.
- `scripts/program-audit.ts` — coherence assertions added.
- `README.md` — coaching features, updated file list, and the
  Muse update guide (how to check for updates, apply them, and
  what must survive: `app.db`, profile, logged sessions,
  personal routine, Program Version 1).
- `CHANGELOG.md` — **new** (this file).

### How to verify

1. `bun install --frozen-lockfile` then `bun run typecheck`
   (client + server, strict) — expect no errors.
2. `bun test client/src/coaching.test.ts` — expect 22 pass,
   0 fail.
3. `bun run scripts/program-audit.ts` — expect the weekly dump
   plus "AUDIT OK: deload/taper/test-week/long-run/knee/why
   checks all pass (v1 + v2)." (exit 0).
4. Apply `drizzle/0001`–`0009` in order to a scratch SQLite
   database and confirm the four coaching tables exist and the
   `exercise_rpe` unique index rejects a duplicate
   (session_id, slot_id).
5. In the app: log a session, tap an RPE, open the Coach tab —
   the next-loads list should name the exercise and the rule;
   pick a life-happens situation and confirm one revised week;
   log a 5K as `24:30` and confirm it stores as 1470 seconds and
   shows as `24:30`. Check a deload week (Week 4 or 8) has no
   Block C and no conditioning finisher, and that every day sheet
   shows a "Why today" line.
6. **Known limitation:** there is no live artifact runtime for
   this copy, so step 5's UI checks were verified by code review
   and typecheck, not by driving the rendered app. Drive the Coach
   tab and a day sheet in Muse before pushing.

### Not in this update

- No external hosting (Vercel / Render / Fly / GitHub Pages) and
  no external data storage — per the owner's decision, the app
  stays Muse-hosted, each person's Muse holding their own data.
- No new exercises were added to the program. No personal health
  data, names, emails, or music defaults were added.
- The personal tracker (the owner's own Muse instance) was not
  touched: this work lives only in `~/workspace/public-workout-tracker/`.
