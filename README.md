# Workout Tracker

A personal workout tracker built to be set up in your own Muse.
The repo ships an **exercise database**, the **full research**
behind the defaults, and a **base UI with a default template** —
not one hard-coded routine for everyone. Your routine is built
for you, from your goals, your issues, your training days, your
experience, and your music taste.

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
3. From your answers, Muse saves your profile
   (`completeProfile`), reads the exercise database
   (`getExerciseCatalog`) and the research in
   [`docs/research/`](docs/research/), and composes your routine
   day by day, saving it with `savePersonalRoutine`. See
   [RESEARCH.md](RESEARCH.md) for how that composition works.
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

## What's in the repo

- `client/` — the tracker UI (Train / History / Program, day
  swaps and rollover, set logging, exercise swaps with videos,
  adhoc logging, conversational onboarding).
- `client/src/program.ts` — the base default template and the
  science principles shown in the Program tab. Defaults, not a
  prescription for everyone.
- `client/src/catalog.ts` — builds the exercise database: every
  exercise tagged by muscle group, with where it occurs.
- `client/src/profile.ts` + `client/src/onboarding.tsx` — personal
  setup: answers, schedule derivation, music taste.
- `server/src/actions.ts` — the actions Muse and the UI call:
  `getState`, `completeProfile`, `savePersonalRoutine`,
  `clearPersonalRoutine`, `getExerciseCatalog`, session logging,
  day swaps, adhoc entries.
- [`docs/research/`](docs/research/) — the full research reports
  and source notes: full-body plan comparisons, volume science,
  ski strength/mobility/carving and dryland, workout psychology,
  HCI/UX, exercise videos, athlete planning science, overall
  athleticism, workout types, and more.
- [RESEARCH.md](RESEARCH.md) — research index and the
  routine-building recipe for agents.
- [DATA-PLAN.md](DATA-PLAN.md) — provenance: which sources fed
  which defaults, and how findings were applied.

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
