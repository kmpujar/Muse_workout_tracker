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

Each person's actual routine is built for them: conversational
onboarding collects their goals, issues, training days, experience,
and music taste, and their Muse composes the routine from the
exercise database and this research, saving it with the
`savePersonalRoutine` action. See [README.md](README.md) for the
setup flow.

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
[DATA-PLAN.md](DATA-PLAN.md).

## How an agent builds a routine from this

1. **Ask, one question at a time.** Name, goals, issues to train
   around, training days, experience, music taste. Never assume
   another person's answers. Save with `completeProfile`.
2. **Read the database and the research.** `getExerciseCatalog`
   for exercises, muscle tags, occurrences, and the audit; the
   reports above for volume, session order, and goal-specific
   rules (ski timing, 10K build, climbing grip, arm dose).
3. **Compose per template day** (0 press, 1 long run, 2 squat,
   3 quality run, 4 deadlift — only the days in the person's
   schedule): mobility first, one plyo drill, main supersets of at
   most 4 exercises, finisher, closing stretches last. One primary
   lift per strength day. Every exercise gets a prescription and
   swap alternatives from the catalog where possible.
4. **Train around stated issues** with the guidance the tracker
   shows (low-impact defaults for knee/ankle, spine-sparing
   hinges for lower back, and so on) — general information, never
   a diagnosis.
5. **Save with `savePersonalRoutine`**, rationale in plain words.
   Keep `slotId`s stable across revisions so logged sets keep
   mapping. `clearPersonalRoutine` returns to the base defaults.
