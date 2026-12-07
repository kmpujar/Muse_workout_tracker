# Research

This repo is not one hard-coded routine. It ships:

- **An exercise database** — every exercise in the base template,
  tagged by muscle group and pattern, with where it occurs (days,
  blocks, warm-ups, cool-downs, rest days, swap alternatives). It
  lives in the tracker's local database (`exercise_catalog` +
  `exercise_occurrences`), is rebuilt from `client/src/catalog.ts`,
  and is readable through the `getExerciseCatalog` action, which
  also returns a body-part audit (direct days and fractional sets
  per week in representative Build weeks).
- **The full research** behind the defaults, in
  [`docs/research/`](docs/research/) — complete reports and source
  notes, not summaries.
- **A base UI with defaults** — the template in
  `client/src/program.ts` renders until a personalised routine
  replaces it day by day.

Each person's actual routine is built for them only after an
in-depth analysis — never by picking a template. Conversational
onboarding collects their goals, issues, training days,
experience, running baseline, sports, facility, and music taste,
and their Muse analyses those answers against this research,
writes the analysis down with its sources, and only then composes
the routine from the exercise database, saving it with the
`savePersonalRoutine` action. The full rule is in
[README.md](README.md) ("How the program is selected"); the
recipe below is the agent's working version of it. See
[README.md](README.md) for the setup flow.

## The reports

All reports were researched in November–December 2026 for an
intermediate-athlete profile. Personal framing has been removed;
the research content, caveats, and sources are intact. Each folder
holds `report.md` plus `notes-*.md` source notes.

| Topic | Report |
| --- | --- |
| Athlete workout planning science — weekly structure, session order, periodisation, concurrent running + lifting, prehab | [docs/research/athlete-workout-planning-science/](docs/research/athlete-workout-planning-science/report.md) |
| Comprehensive full-body plans compared — nine published plans, direct arm dose, volume science, body-part audit, unbounded goal blocks, in-season ski rules | [docs/research/comprehensive-full-body-plans-and-arms/](docs/research/comprehensive-full-body-plans-and-arms/report.md) |
| Different workout types explored — splits, HIIT, kettlebell, calisthenics, Olympic lifting, CrossFit-style, plyo, mobility, hybrid strength + running | [docs/research/different-workout-types/](docs/research/different-workout-types/report.md) |
| Overall athleticism — every workout type that could help, evidence tiers, doses, where each fits in a week | [docs/research/overall-athleticism/](docs/research/overall-athleticism/report.md) |
| Ski strength, mobility, and carving | [docs/research/ski-strength-mobility-carving/](docs/research/ski-strength-mobility-carving/report.md) |
| Ski workouts and dryland training | [docs/research/ski-workouts-and-dryland/](docs/research/ski-workouts-and-dryland/report.md) |
| Isometric hamstring and lunge holds — evidence check | [docs/research/isometric-hamstring-and-lunge-holds/](docs/research/isometric-hamstring-and-lunge-holds/report.md) |
| Workout psychology and behaviour — habits, temptation bundling, streaks, bounded autonomy, prehab adherence | [docs/research/workout-psychology-and-behaviour/](docs/research/workout-psychology-and-behaviour/report.md) |
| Motivating fitness UI — HCI/UX, self-determination theory, light vs dark, accessibility | [docs/research/motivating-fitness-ui-hci-ux/](docs/research/motivating-fitness-ui-hci-ux/report.md) |
| Exercise videos — tutorial sourcing and verification batches | [docs/research/exercise-videos/](docs/research/exercise-videos/report.md) |
| Program science check — progression, deloads, run build rules | [docs/research/program-science-check/](docs/research/program-science-check/report.md) |

Provenance for how each finding was applied to the defaults is in

## How an agent selects and builds a program — analysis first

**No program is given until the analysis is done.** This is a
must, not a suggestion. The original user went through this exact
process before ever seeing a program, and a friend's Muse must
do the same for them. Template-picking is not analysis.

### Step 1 — Ask, one question at a time

Name, goals, issues to train around, training days, experience,
music taste — then the follow-ups the analysis needs: **running
baseline** (current distance / time / pace, can they run 5K
continuously), **sports** (ski, climb, run, hike, bike; for
skiing, carving and next trip date), **facility** (full gym,
dumbbells only, home, no equipment). If an answer is vague, ask
a follow-up; never guess a baseline, a date, or a load. Save with
`completeProfile`. Never assume another person's answers, and
never hard-code anyone's goals, issues, or music as defaults.

### Step 2 — In-depth AI analysis, written down, before any program

Analyse the person's goals against the reports above and write
the analysis in plain words, citing the report each claim comes
from. It must cover, at minimum:

- **Check online — do not rely only on the included research.**
  The reports above were researched in November–December 2026
  and may go stale. They are a starting point and an audit
  method, not the sole authority. Search the web for current,
  primary sources on the person's goals, issues, and exercise
  types, and verify every dose, progression, and safety rule
  against up-to-date sources — not just against the included
  reports. If an online source conflicts with the included
  research, prefer the newer / stronger primary source, note the
  conflict in the written analysis, and explain the choice. Cite
  only sources actually found; do not invent sources or URLs.

- **Whole-body audit.** From `getExerciseCatalog`, count every
  muscle group in direct vs indirect (fractional) sets per week
  in representative Build weeks — chest, front / side / rear
  delts, lats, upper and lower back, biceps, triceps, forearms
  and grip, glutes, glute medius, adductors, quads, hamstrings
  (hinge *and* knee-flexion), calves, tibialis, abs, obliques,
  hip flexors, rotator cuff. Flag any group with no direct work
  or below its minimum effective dose for two weeks running.
  Method: fractional counting, prime mover 1.0, secondary 0.5 —
  comprehensive full-body report §5. Minimum effective direct
  dose on top of compounds: 6–8 sets/muscle/week, 2–3×/week
  (ACSM ~10 total sets/muscle/week; RP direct-only MEV biceps 8
  / triceps 6 — comprehensive full-body report §3).
- **Science check.** Volume per muscle per week; double
  progression and RPE; deload every 4th week cutting volume
  ~40–50% at the same loads; taper ~20–40% before a test;
  long-run steps of ~0.5 mi with cutbacks every 3–4 weeks and
  no jump over ~15% into a test; concurrent training (lift first
  or separate by hours where possible, ~80/20 easy/hard running);
  tendon and prehab rules (strength at length, isometric holds,
  pain ≤3/10); ski in-season rules if relevant (half leg volume,
  no heavy legs 48h before / 72h after skiing). Sources: athlete
  planning science, comprehensive full-body plans, and the
  program science check reports.
- **Gaps and conflicts between goals.** Name them: ski readiness
  now vs a 10K later, climbing grip vs heavy deadlifts in the
  same week, three goals competing for the same legs and
  recovery. Decide and say which goal leads this block, what is
  maintenance this block, and what is *not* trained this block.
  Block length follows the goal: 12 weeks for a first 10K from a
  5K base, 16 weeks from very little running or for a ski
  preseason, 20 weeks for a full off-season build — goal gates in
  the comprehensive full-body report §6.5. A block is 12/16/20
  weeks, then repeats; the program has no end date.
- **What kind of training fits.** Compare goals, days, and
  facility against the workout-types report (splits, HIIT,
  kettlebell, calisthenics, Olympic lifting, CrossFit-style,
  plyo, mobility, hybrid strength + running) and the overall
  athleticism report (evidence tiers, doses, where each fits in
  a week) — and against the psychology report (habits,
  implementation intentions, temptation bundling, softer weekly
  score, no daily streak as the headline). If the person's week
  cannot hold what their goals ask for, say so and prioritise,
  rather than silently cramming it in.

### Step 3 — Only then compose the routine

1. **Read the database and the research.** `getExerciseCatalog`
   for exercises, muscle tags, occurrences, and the audit; the
   reports above for volume, session order, and goal-specific
   rules (ski timing, 10K build, climbing grip, arm dose).
2. **Compose per template day** (0 press, 1 long run, 2 squat,
   3 quality run, 4 deadlift — only the days in the person's
   schedule): mobility first, one plyo drill, main supersets of at
   most 4 exercises, finisher, closing stretches last. One primary
   lift per strength day. Every exercise gets a prescription and
   swap alternatives from the catalog where possible.
3. **Stretches target the day.** Dynamic warm-up at the front,
   static cool-down at the end, aimed at the muscles worked that
   day, especially the staple. General-mobility extras are fine;
   the definite day-specific ones must not be missed.
4. **Train around stated issues** with the guidance the tracker
   shows (low-impact defaults for knee/ankle, spine-sparing
   hinges for lower back, and so on) — general information, never
   a diagnosis.
5. **One-line "why" per day/block.** Every day carries a
   plain-language line (phase + what the day is for) on the day
   sheet, and the analysis and its sources are shown to the
   person, not hidden.
6. **Verify before handing it over.** Run
   `bun run scripts/program-audit.ts` and fix what fails
   (deloads, taper, long-run steps, test-week legs, knee caps,
   warm-up rules, "why" on every day). A program that fails its
   own audit is not given out.
7. **Save with `savePersonalRoutine`**, rationale in plain words.
   Keep `slotId`s stable across revisions so logged sets keep
   mapping. `clearPersonalRoutine` returns to the base defaults.

### What is never done

- No template-picking: the base template in
  `client/src/program.ts` is a starting point and a fallback,
  not the answer.
- No exercise added just because the person mentioned it —
  check it against the research first; if the evidence does not
  support it for this person's goals, issues, and week, it does
  not go in.
- No program given before the Step 2 analysis is written down.
  If the analysis is missing, the routine is missing too.
- Never rely solely on the included research. The reports are
  dated November–December 2026; check online for current primary
  sources, and if they conflict with the included research,
  prefer the newer / stronger primary source and note the
  conflict. Cite only sources actually found.

### Ongoing, not an afterthought

Test / re-test, auto-progression, and life-happens adjustment
are part of the program: baseline tests (5K, bench / squat /
deadlift 5RM, ankle dorsiflexion, single-leg balance) re-tested
every 4–6 weeks; double progression with RPE; one revised week
when life happens. See [README.md](README.md) and
[CHANGELOG.md](CHANGELOG.md).
