# Building this web artifact

This directory is a web artifact — a TypeScript space: a React client in
`client/`, server actions in `server/src/actions.ts`, the schema in
`server/src/schema.ts`, and Drizzle SQL migrations in `drizzle/` (see
`space.json` for its runtime and slug).

Build, audit, and ship it only through the web-artifact tools your builder
instructions describe. Do not hand-edit the built bundle under
`~/workspace/ts-spaces/<slug>/.space-build/`, and do not `bun run build`:
neither publishes the artifact.

If you are not the builder subagent (for example, the main assistant landed
here), do not build from this directory. List the existing artifacts and
request a change by describing the edit — that spawns a builder to do the
work.

## This artifact's data

This artifact's data lives in `~/workspace/ts-spaces/<slug>/app.db`, managed by
the app. If you are the main agent, follow your own Artifacts instructions for
reading and changing a web artifact's records. Do not run sqlite or scripts
against `~/workspace/ts-spaces/<slug>/app.db`.

## Personal setup, exercise database, agent-built routines

The repo ships the exercise database (`client/src/catalog.ts`, stored
in `exercise_catalog` / `exercise_occurrences`, read via
`getExerciseCatalog`), the full research (`docs/research/`, indexed
by `RESEARCH.md`), and a base UI with a default template
(`client/src/program.ts`) — not one hard-coded routine for everyone.
A new person answers conversational onboarding (one question at a
time: name, goals, issues, training days, experience, music taste;
`client/src/onboarding.tsx`, saved via `completeProfile`), and their
agent composes their routine from the database + research, saving it
via `savePersonalRoutine` (replaces defaults day by day;
`clearPersonalRoutine` restores defaults). Never hard-code one
person's goals, issues, or music as defaults for the next. Installs
predating setup carry a legacy profile (migration 0008) and keep
their program, schedule, and music untouched. See README.md.

**Program selection is analysis-first, and it is a must.** No
program is given until the analysis is done: onboarding, then
follow-ups (running baseline, sports, facility), then an in-depth
analysis against `docs/research/` (whole-body audit, science
check, gaps and conflicts between goals) written down with its
sources, and only then the personalised routine from the exercise
database. No template-picking, no exercise added just because it
was mentioned. **Check online, too:** the included research was
researched in November–December 2026 and may go stale — it is a
starting point and an audit method, not the sole authority.
Search the web for current, primary sources on the person's
goals, issues, and exercise types, verify doses, progressions,
and safety guidance against up-to-date sources, and if an online
source conflicts with the included research, prefer the newer /
stronger primary source, note the conflict, and explain the
choice. Cite only sources actually found; do not invent sources
or URLs. Full rule: README.md ("How the program is
selected") and RESEARCH.md ("How an agent selects and builds a
program — analysis first").
