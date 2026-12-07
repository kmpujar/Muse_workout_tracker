# Workout Tracker

A personal workout tracker built to be set up in your own Muse.
The repo ships an **exercise database**, the **full research**
behind the defaults, and a **base UI with a default template** —
not one hard-coded routine for everyone. Your routine is built
for you, from your goals, your issues, your training days, your
experience, and your music taste.

## How the program is selected — read this before building anything

**No program is given until the analysis is done.** That is the
rule this repo was built on, and a friend's Muse must follow it
exactly. It is what the original user went through before ever
seeing a program, and it is what makes the result a program for
*this* person rather than a template with their name on it.

**1. Conversational onboarding first — one question at a time,
no hard-coded defaults.** Ask, in conversation (or in the app's
first-run chat, which asks the same questions):
name; goals (general athleticism, strength, muscle, a 10K, ski
readiness, climbing — in their own words); issues / limitations
to train around (knee, hamstrings, lower back, shoulder, ankle,
something else, or nothing); training days (3–5, which days);
experience (new, returning after a break, training regularly,
experienced); **running baseline** (how far / how long they can
run now, at what pace, and whether they can run 5K
continuously); **sports** (do they ski, climb, run, hike, bike —
and, for skiing, are they learning to carve, and when is their
next ski trip); **facility** (full gym, dumbbells only, home,
no equipment); and music taste (theirs, or their own playlist
link). If an answer is vague, ask a follow-up — do not guess a
baseline, a ski date, or a load. Save the answers with
`completeProfile`. Nothing here defaults to any one person's
goals, issues, or music.

**2. In-depth AI analysis BEFORE any program is given.** Do not
pick a template and hand it over. Before composing a single day,
analyse the person's goals against the research library in
[`docs/research/`](docs/research/) and write the analysis down
in plain words, citing the report each claim comes from:
- **Whole-body audit.** From `getExerciseCatalog`, count every
  muscle group in direct vs indirect (fractional) sets per week
  — chest, front / side / rear delts, lats, upper and lower back,
  biceps, triceps, forearms and grip, glutes, glute medius,
  adductors, quads, hamstrings (hinge *and* knee-flexion),
  calves, tibialis, abs, obliques, hip flexors, rotator cuff.
  Flag any group with no direct work, or below its minimum
  effective dose, for two weeks running. The audit method is in
  [`docs/research/comprehensive-full-body-plans-and-arms/report.md`](docs/research/comprehensive-full-body-plans-and-arms/report.md)
  (§5, fractional counting: prime mover 1.0, secondary 0.5).
- **Science check.** Volume per muscle per week, progression
  (double progression, RPE), deload every 4th week cutting
  volume ~40–50% at the same loads, taper ~20–40% before a test,
  long-run steps of ~0.5 mi with cutbacks, concurrent training
  (lift first / separate by hours where possible), tendon and
  prehab rules (strength at length, isometric holds, pain ≤3/10),
  and ski in-season rules if relevant (half leg volume, no heavy
  legs 48h before / 72h after skiing). Sources:
  [`docs/research/athlete-workout-planning-science/report.md`](docs/research/athlete-workout-planning-science/report.md),
  [`docs/research/comprehensive-full-body-plans-and-arms/report.md`](docs/research/comprehensive-full-body-plans-and-arms/report.md),
  [`docs/research/program-science-check/report.md`](docs/research/program-science-check/report.md),
  [`docs/research/ski-strength-mobility-carving/report.md`](docs/research/ski-strength-mobility-carving/report.md)
  and [`docs/research/ski-workouts-and-dryland/report.md`](docs/research/ski-workouts-and-dryland/report.md).
- **Check online — do not rely only on the included research.**
  The reports in [`docs/research/`](docs/research/) were researched
  in November–December 2026 and may go stale. They are a starting
  point and an audit method, not the sole authority. Search the web
  for current, primary sources on the person's goals, issues, and
  exercise types, and verify every dose, progression, and safety
  rule against up-to-date sources — not just against the included
  reports. If an online source conflicts with the included
  research, prefer the newer / stronger primary source, note the
  conflict in the written analysis, and explain the choice. Cite
  only sources actually found; do not invent sources or URLs.
- **Gaps and conflicts between goals.** Name them out loud:
  ski readiness now vs a 10K later, climbing grip vs heavy
  deadlifts in the same week, three goals competing for the same
  legs and recovery. Decide — and say — which goal leads this
  block, what is maintenance this block, and what is *not*
  trained this block, and why. Block length follows the goal:
  12 weeks for a first 10K from a 5K base, 16 weeks from very
  little running or for a ski preseason, 20 weeks for a full
  off-season build — see the goal gates in the comprehensive
  full-body report (§6.5).
- **What kind of training fits.** Compare the person's goals,
  days, and facility against the workout types in
  [`docs/research/different-workout-types/report.md`](docs/research/different-workout-types/report.md)
  and the athleticism evidence in
  [`docs/research/overall-athleticism/report.md`](docs/research/overall-athleticism/report.md)
  — and against the psychology in
  [`docs/research/workout-psychology-and-behaviour/report.md`](docs/research/workout-psychology-and-behaviour/report.md)
  (habits, implementation intentions, softer weekly score, no
  daily streak as the headline). A routine that ignores how
  people actually stick to training is not a good routine, however
  scientific its sets and reps are.

**3. Only then build the personalised program and daily
schedule** from the exercise database (`getExerciseCatalog`),
day by day, saving it with `savePersonalRoutine`. One primary
lift per strength day; warm-up → heaviest / plyo first →
accessories → core and mobility → conditioning last; superset
blocks of at most 4 exercises, exactly 1 plyo drill per block,
done first; stretches that target the day's staple — dynamic
warm-up at the front, static cool-down at the end, aimed at the
muscles worked that day. Every day carries a one-line **"Why
today"** (phase + what the day is for), and the reasoning /
sources are shown, not hidden. Verify the built program with
`bun run scripts/program-audit.ts` — deloads, taper, long-run
steps, test-week legs, knee caps, warm-up rules — and fix what
fails before the person ever sees it. See
[RESEARCH.md](RESEARCH.md) for the full routine-building recipe.

**4. No template-picking, no single hard-coded routine, no
exercise added just because it was mentioned.** The base
template in `client/src/program.ts` is a starting point and a
fallback, not the answer. Check every exercise against the
research first — if the evidence does not support it for this
person's goals, issues, and week, it does not go in. If the
person mentions an exercise, check it online / in the research
before adding it; the program must make sense per day and
overall per week, on logic and science, not on a name-drop.

**5. Testing, progression, and life-happens are part of the
program, not an afterthought.** Baseline tests in the Coach tab
(5K time, bench / squat / deadlift 5RM, ankle dorsiflexion,
single-leg balance), re-tested every 4–6 weeks; auto-progression
with RPE (add load only at the top of the rep range at RPE ≤7);
and one revised week when life happens (missed / sick / sore /
travelling). See "What's new — coaching update" below.

## Set it up in Muse

1. Give your Muse access to this repo (share the repo link in
   chat, or connect GitHub and select the repo), then ask it to
   set up the Workout Tracker from the repo.
2. Muse should ask you a few natural questions, **one at a time** —
   not a form:
   - What should I call you?
   - What are you training for? (general athleticism, strength,
     muscle, a 10K, ski readiness, climbing — or your own words)
   - Anything to train around? (knee, hamstrings, lower back,
     shoulder, ankle, something else — or nothing)
   - Which days can you actually train? (3 to 5)
   - How would you describe where you're starting from?
   - What do you want in your ears while you train? (your taste,
     or your own Spotify / Apple Music playlist link)
   Then, before any program is given, Muse asks the follow-ups
   the analysis needs and does the analysis in
   "How the program is selected" above: your **running baseline**
   (how far / long you can run now, and at what pace), your
   **sports** (ski, climb, run, hike, bike — and for skiing,
   carving and your next trip), and your **facility** (full gym,
   dumbbells only, home, no equipment). The in-app first-run chat
   asks the six questions above; the follow-ups happen in
   conversation with Muse, which is where the analysis lives.
3. From your answers, Muse first analyses your goals against the
   research (whole-body audit, science check, gaps and conflicts
   between goals — see "How the program is selected" above),
   writes that analysis down in plain words with its sources,
   and only then saves your profile (`completeProfile`), reads
   the exercise database (`getExerciseCatalog`) and the research
   in [`docs/research/`](docs/research/), and composes your
   routine day by day, saving it with `savePersonalRoutine`.
   See [RESEARCH.md](RESEARCH.md) for how that composition works.
4. Open the tracker. Your week sits on your days, sessions open
   at the right size for your experience (low-impact by default
   if you flagged a knee or ankle), and the playlist buttons play
   your taste — or your own playlist.

Prefer to answer in the app? Open the tracker first: first run is
the same conversation, one question at a time, with quick-reply
chips. You can redo setup any time from the Program tab
("Your Setup"), and ask Muse to adjust your routine whenever a
goal changes, an issue flares, or a lift stalls. "Back to base
defaults" in the Program tab removes the personalised routine;
logged sessions are always kept.

## What's new — coaching update

Three trainer-first additions, on top of the tracker above. Full
detail, per file, in [CHANGELOG.md](CHANGELOG.md).

1. **Auto-progression + RPE check-in.** After you log sets, each
   exercise shows a "Next time" suggestion on the day sheet and a
   summary in the new **Coach tab**: add weight only when you hit
   the top of the rep range with a couple of reps left (RPE 7 or
   less) — double progression. Tap how a set felt (RPE 6–10) after
   logging it, and tap how you feel before training (Fresh / Okay
   / Wrecked) at the top of a training day. Wrecked pulls the
   suggested loads back about 10%. The rule is written next to
   every suggestion — nothing is a black box. A lift that has not
   moved in 3 sessions is flagged with a back-off / swap-the-
   variation plan.
2. **Life-happens adjustment.** In the Coach tab, pick what
   happened — missed a session, sick, sore, or travelling — and
   get **one** revised week, not a redesign: a missed session
   moves to the next rest day (one tap applies the swap), sick
   keeps two easy anchor sessions, sore keeps the press day and
   easy runs with legs light, travelling becomes two short
   bodyweight hotel sessions. The 5-day intent and the rest days
   survive; the plan can be saved for the week and dismissed.
3. **Test / re-test every block.** Baseline tests in the Coach tab
   — 5K time, bench / squat / deadlift 5RM, ankle dorsiflexion
   (knee-to-wall, cm), single-leg balance (sec) — then re-test
   every 4–6 weeks. Each test shows progress vs its baseline and
   one plain line on what the result means for the next block.

The program itself was audited at the same time, day by day and
week by week, against the research in `docs/research/` — see
[CHANGELOG.md](CHANGELOG.md) for the fixes (deloads that used to
add work, a taper that barely tapered, the 5 → 6.2-mile long-run
jump, heavy legs in test week, a conditioning finisher after
runs, the knee block growing to five items, a static stretch in a
dynamic warm-up, run days labelled "~90 min"). Every day now
carries a one-line **"Why today"** on the day sheet.

## What's in the repo

- `client/` — the tracker UI (Train / History / Program / Coach,
  day swaps and rollover, set logging, exercise swaps with videos,
  adhoc logging, conversational onboarding).
- `client/src/program.ts` — the base default template and the
  science principles shown in the Program tab. Defaults, not a
  prescription for everyone.
- `client/src/coaching.ts` — the coaching rules (double
  progression, RPE, readiness, life-happens plans, fitness tests)
  as pure, tested logic — no React, no network.
- `client/src/coaching.test.ts` — 22 tests for the coaching rules.
- `client/src/catalog.ts` — builds the exercise database: every
  exercise tagged by muscle group, with where it occurs.
- `client/src/profile.ts` + `client/src/onboarding.tsx` — personal
  setup: answers, schedule derivation, music taste.
- `server/src/actions.ts` — the actions Muse and the UI call:
  `getState`, `completeProfile`, `savePersonalRoutine`,
  `clearPersonalRoutine`, `getExerciseCatalog`, session logging,
  day swaps, adhoc entries, plus the coaching actions
  `getCoachingState`, `saveReadiness`, `saveExerciseRpe`,
  `saveFitnessTest`, `createWeekAdjustment`,
  `updateWeekAdjustment`.
- `drizzle/0009_coaching_rpe_tests_adjustments.sql` — the coaching
  tables (`readiness_logs`, `exercise_rpe`, `fitness_tests`,
  `week_adjustments`).
- `scripts/program-audit.ts` — dumps every week of the program
  and asserts the coherence rules (deload, taper, test week,
  long-run steps, knee cap, warm-up, "why" lines). Run with
  `bun run scripts/program-audit.ts`; it exits non-zero on failure.
- [`docs/research/`](docs/research/) — the full research reports
  and source notes: full-body plan comparisons, volume science,
  ski strength/mobility/carving and dryland, workout psychology,
  HCI/UX, exercise videos, athlete planning science, overall
  athleticism, workout types, and more.
- [RESEARCH.md](RESEARCH.md) — research index and the
  routine-building recipe for agents.
  which defaults, and how findings were applied.

## Updating your install (for a friend's Muse)

No hosting, no shared backend: each person's Muse holds their own
tracker and their own data. When this repo changes, pull the new
version into your install like this — ask your Muse to do it, or
follow the steps yourself.

**How to check for updates**

1. Ask Muse: "Check the public Workout Tracker repo
   (https://github.com/kmpujar/Muse_workout_tracker) for updates
   since my install — what changed, and is any of it worth
   pulling in?"
2. Muse compares the repo's latest commit with the version your
   install was built from (see [CHANGELOG.md](CHANGELOG.md) for
   what each release changed) and tells you, in plain words, what
   is new and whether it matters for you. Read the changelog
   before saying yes.

**How to apply an update**

1. Say yes to the specific changes Muse listed — never "update
   everything blind". New code files and migrations are applied;
   your answers to the onboarding questions are never re-asked
   unless a change needs a new one.
2. Muse pulls the latest source files from the repo into your
   tracker install and applies any new database migrations (for
   example `drizzle/0009_*.sql` added the coaching tables). The
   tracker restarts with the new code.

**What must survive an update — check these before you call it done**

- **Your personal data: `app.db`.** Never overwritten, never
  deleted, never replaced with a copy from the repo. The repo has
  no database file in it — if an update step touches `app.db`
  except by applying a migration to it, stop.
- **Your profile** (`user_profile` / onboarding answers — your
  name, goals, issues, training days, experience, music taste).
  An update must not reset these to defaults or re-run onboarding.
- **Your logged sessions, set logs, checkmarks, day swaps, and
  adhoc entries.** These are in `app.db`; a code update must not
  clear them. After updating, open the tracker and confirm your
  History tab still shows your sessions.
- **Your personal routine** (`personal_routine`, if your Muse
  built one for you). Updates change the *default template*
  (`client/src/program.ts`); they must not wipe a personalised
  routine. If a template change conflicts with your routine, Muse
  should ask before touching it.
- **Program versions.** Version 1 stays restorable from the
  Program tab; an update must not delete it.

**If something looks wrong after an update:** tell Muse exactly
what changed (a missing session, a reset profile, a wrong week)
and ask it to check `app.db` against the backup behaviour above
before it does anything else. Do not re-run setup to "fix" a
broken update — that would overwrite your profile.

## Privacy

Your data is yours. Logged sessions, profile answers, and your
routine live in your own tracker's local database (`app.db`),
which is **not** in this repo. The repo contains code, the
exercise database definition, research, and defaults — no one's
personal data, goals, issues, or music taste baked in as defaults
for the next person.

An install that predates personal setup keeps its existing
program, schedule, and music exactly as they were (a legacy
profile); setup is offered, never forced.

## Training notes

- Weeks run Sunday to Saturday. Goal blocks of 12, 16, or 20
  weeks repeat and progress — the program has no end date.
- A superset block never renders more than 4 exercises. Hard work
  first, stretches last. Every non-anchor exercise has swaps.
- Issue guidance in the tracker is general training information,
  not medical advice. Pain that sharpens, spreads, or comes with
  numbness or weakness needs a clinician, not a program tweak.
