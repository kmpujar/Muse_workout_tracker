# Design Brief: Motivating Fitness / Workout Tracker UI — HCI & UX Research

**For:** a 5-day athletic workout tracker — strength, running, ski/climb prehab — that feels motivating, warm, and easy on the eyes.
**Constraints honoured throughout:** no emojis as decoration; celebration in words, type, colour and motion, not pictographs.
**Read:** 25 November 2026. Primary sources marked `verified live`; the rest are `index` (search-result text) from reputable publishers. Where a number comes from a secondary/blog summary it is flagged as such — do not quote it as primary evidence.

## Summary — the answer in one page

Design for **autonomous motivation, not compliance**. Self-determination theory (SDT) is the strongest organising frame: satisfy **autonomy** (choice, no trapping), **competence** (visible, honest progress) and **relatedness** (connection, not public shaming), and long-term adherence follows; guilt, pressure and external rewards predict dropout. That means:

1. **Weekly, not daily, success.** Score the week as 4 of 5 sessions, with a built-in grace / swap day. A rigid daily streak turns one missed day into a failure and, in the research summarised below, into abandonment. Lally et al. found a single missed day did *not* materially disturb habit formation.
2. **One screen, one job, one big action.** The session sheet is the product. Pre-fill last session's weight/reps, make repeating a set **1 tap** and editing it **2 taps** (the Hevy benchmark), start the rest timer automatically on completion, and put the primary action in the thumb zone at 48 dp / 44 pt.
3. **Warm light mode by default, dark mode as a real option.** For normal vision, light mode (dark text on light) wins on acuity and proofreading in controlled studies, and the advantage grows as type gets smaller. Offer dark mode — some low-vision users need it and many users prefer it at night — but do not default to it, and never use pure black / pure white or harsh neon.
4. **Warm, muted palette; one energetic accent, used sparingly.** Warm off-white surfaces, deep warm charcoal text, a burnt-orange / terracotta accent for the primary action and progress, a muted sage/teal for "done", and a desaturated slate for secondary information. Colour is never the only signal: done is also a checkmark + label + filled bar.
5. **Celebrate with language and typography, not emojis.** A personal best is a large numeral, a "New best" label, and a sentence in plain language ("Squat — 80 kg × 5, up from 77.5 kg last week"). A finished week is a completed bar and a short summary, not a badge shower.
6. **Meet WCAG 2.2 AA as a floor, platform guidance as the target:** body text ≥ 4.5:1, large text ≥ 3:1, UI components ≥ 3:1, touch targets 48×48 dp (Android) / 44×44 pt (iOS), body 16 px / 16 sp / 17 pt, line-height 1.4–1.5, text resizable to 200%.

### Proposed palette and type (design proposal, to be contrast-checked before shipping)

| Role | Proposal | Notes |
|---|---|---|
| Surface (light) | Warm off-white, e.g. #FAF7F1 | Not pure white — reduces glare, feels warm |
| Surface, card | #FFFFFF or #FFFDF8, 1 px warm-grey border | Cards group a session / exercise (Gestalt common region) |
| Ink / primary text | Warm near-black, e.g. #211D19 | Must reach ≥ 4.5:1 on the surface |
| Secondary text | Warm grey-brown, e.g. #6B6259 | Only for metadata; check ≥ 4.5:1, or darken |
| Accent / primary action | Burnt orange / terracotta, e.g. #C75B2B | Energy and warmth; small areas only — buttons, progress fill, today's marker |
| Done / positive | Muted sage/teal, e.g. #3E7A5E | Calm "complete", not neon green |
| Running | Deep teal, e.g. #2F6F6A | Distinguishes run days from strength at a glance |
| Prehab | Warm ochre / muted gold, e.g. #A97B1F | Distinct, still warm; check contrast when used as text |
| Missed / rest | Warm grey, never red | Rest is neutral, not failure |
| Alert (only for real errors) | Deep red, used sparingly, always with words | Never use red for a missed workout |
| Dark mode (optional) | Warm charcoal #1E1B18 surface, #F5EFE6 text, same terracotta softened | Avoid pure black #000000 and pure white text |

Verify every pair with a contrast checker (e.g. WebAIM) — the hex values above are starting points, not verified ratios.

### Proposed type scale

| Role | Size | Use |
|---|---|---|
| Screen title | 28–34 pt / 28–32 px | "Today — Lower Body" |
| Section heading | 20–22 pt | Exercise name |
| Body | 17 pt iOS / 16 sp Android / 16 px web | Instructions, notes |
| Numbers (weight, reps, pace) | 20–28 pt, tabular numerals, semibold | The most important figure on a set row |
| Secondary / metadata | 15 pt / 14 sp | "Last week: 77.5 × 5", timestamps |
| Caption / label | 12–13 pt, never below 11 pt | Field labels, units — only if contrast ≥ 4.5:1 |

One family only (system font: SF Pro on iOS, Roboto on Android, or a single warm humanist sans on web). Two weights do the hierarchy work: regular for body, semibold for headings and numbers. Line-height 1.4–1.5 for body, 1.2 for large numerals.

---

## Findings

### 1. Motivation psychology in fitness apps

**Self-determination theory (SDT) — the core frame.** Ryan & Deci (2000) posit three innate psychological needs — **competence, autonomy, relatedness** — "which when satisfied yield enhanced self-motivation and mental health and when thwarted lead to diminished motivation and well-being" (*American Psychologist*, 55(1), 68–78). Source: https://selfdeterminationtheory.org/SDT/documents/2000_RyanDeci_SDT.pdf — `index`.

A systematic review by Teixeira et al. (2012) of 66 empirical studies found autonomous motivation (exercising because it is personally valued) predicted long-term exercise adherence far more reliably than controlled motivation (guilt, pressure, external reward). A 2022 meta-analysis of gamified fitness interventions (Mazeas et al., 16 RCTs, n=2,407) found a moderate short-term effect (Hedges g = 0.42) that fell to g = 0.15 after the intervention ended — gamification decorates; need satisfaction sustains. Both summarised at: https://razfit.app/blog/gamification-fitness-psychology-science/ — `index`, secondary summary; treat effect sizes as reported-there, not re-verified.

**Mapping SDT to features (empirical, fitness-app specific).** Villalobos-Zúñiga et al. (MobileHCI '21) built a taxonomy mapping app features to the three needs, then built and field-tested "Agon", a step-counter app, for one month with 49 participants. Their mapping, confirmed by users' perceptions: **autonomy → informed choices** (choose your goal, swap a session, set your own target); **competence → progress monitoring** (clear, honest feedback on improvement); **relatedness → comparison / connection with peers** (but note: comparison can also demotivate — see below). DOI: 10.1145/3447526.3472039. Source: https://portal.so.ucr.ac.cr/sites/default/files/documents/3447526.3472039.pdf — `index`.

**Applied to this tracker:**

| Need | Do | Do not |
|---|---|---|
| Autonomy | Let the user swap days, choose a lighter "recovery" variant, skip without penalty, set their own weekly target (3, 4 or 5 days) | Lock the plan, force a fixed order, nag with push notifications that cannot be snoozed, hide the skip option |
| Competence | Show last session beside this one, show the delta ("+2.5 kg"), show a trend line even when it is flat, celebrate a completed set immediately | Show only a leaderboard, show a red failure state, compare to an idealised target the user never chose |
| Relatedness | Optional sharing of a completed week with a coach / training partner; a short note field ("felt strong on the climb") | Public streak leaderboards, shaming copy, social comparison as the default home screen |

**Goal-setting theory (Locke & Latham).** Specific, challenging goals produce higher performance than vague or easy ones — but only while they remain achievable; an impossible goal demotivates. The five principles are clarity, challenge, commitment, feedback, and task complexity; "goals without feedback loops are wishes with deadlines" and feedback without a goal "accomplishes little". Source: https://www.atlassian.com/work-management/strategic-planning/setting-goals/theory — `index`. Application: one concrete goal per 4–6 week block, stated in the user's words ("Squat 80 kg × 5", "Run 5 km in under 28:00", "Do prehab 3×/week without knee pain"), visible on the Week screen, with a progress bar and a next-step line ("2 sessions to go this week"). Break it into process goals (complete the sessions) rather than only outcome goals (hit the number).

**Feedback loops.** Effective feedback answers Hattie & Timperley's three questions — Where am I going? How am I going? Where to next? — and is specific, timely and actionable. In control-theory terms (Carver & Scheier), the comparator detects the gap between goal and current state; crucially, affect tracks the *rate* at which the gap closes, not the absolute distance — a user moving fast toward 60% feels better than one crawling toward 100%. Design implication: show velocity ("3 weeks in a row up on squat", "pace improving 12 s/km over 4 runs"), not just distance to a distant goal. Sources: https://reframo.nulalabs.co/mental-models/feedback-loops-and-metrics and https://yukaichou.com/gamification-analysis/control-theory-carver-scheier-feedback-loops/ — `index`.

**Goal-gradient effect and endowed progress.** Effort accelerates as the perceived distance to a goal shrinks (Hull, 1932; Kivetz, Urminsky & Zheng, 2006). Nunes & Drèze (2006) showed a 10-stamp card with 2 stamps pre-applied completed at ~34% vs ~19% for a blank 8-stamp card requiring identical effort. Source: https://www.productphilosophy.com/articles/goal-gradient-progress-mechanics — `index`. Application: a weekly bar that starts the week already showing the plan (5 slots, today highlighted) rather than an empty 0%; a 4-week block that credits the sessions already done; never fake progress — credit only real steps (e.g. the plan being set counts as step 1 of the week). Beware the post-goal drop: when a block ends, immediately offer the next block ("Start Week 5 — same structure, +2.5 kg target") so motivation does not collapse after the reward.

**Progress visualisation.** Use the right chart for the question: line charts for trends over time (estimated 1RM, run pace, weekly volume), bar charts for weekly comparisons, progress bars/rings for goal completion, heatmaps for frequency patterns. Always show the numeric value as text beside the visual, do not rely on colour alone, start bar axes at zero, limit the palette (one source cites a six-hue ceiling), and make small gains visible by zooming the axis to the relevant range rather than 0–max. Sources: https://nes-turas-styleguide-cms-prd.azurewebsites.net/design/data-visualisation/choosing-the-right-visualisation-type/ and https://rep-stack.com/blog/training-data-visualization/ — `index`.

**Streaks vs guilt — the central risk.** Streaks work through loss aversion (losing feels ~twice as bad as gaining feels good) and the endowment effect (you value the streak because it is yours). That is why they boost short-term engagement — and why breaking one can end the habit entirely: "Users often view extending their streak as more important than engaging in the underlying activity. When they break their streaks, they are more likely to stop using the platform entirely" (Journal of Consumer Research, quoted in source). A 2024 *Journal of Medical Internet Research* review found health-app users reporting "aversive feelings like shame, irritation, and guilt" from missed targets and lost streaks; a 2025 *British Journal of Health Psychology* social-listening study found logging and streaks frequently triggered guilt, anxiety and compulsive checking. Source: https://pheidi.training/articles/streak-systems-fitness-apps/ — `index`, secondary synthesis; the JMIR/BJHP findings are reported there, not re-verified from the journals. The Duolingo "21% churn reduction from streak freezes" figure in the same source is vendor-cited — treat as indicative only.

Design rules that follow:
- **Never a daily streak as the headline metric.** Use a weekly completion rate ("4 of 5 this week") and a rolling 4-week consistency view.
- **Build in grace explicitly:** one "life happens" swap/rest day per week, labelled as part of the plan, not as a failure. A missed session shows as a neutral grey "Rest / skipped — plan continues", with a one-tap "Move to Saturday" action.
- **Frame the return, not the miss:** after a gap, the home screen says "Welcome back — today's session is ready" and shows the last completed session, never "You missed 2 days" or a broken-streak graphic.
- **No red X, no disappointed copy, no guilt notifications.** Reminders are gentle, one per day maximum, at the user's chosen time, and phrased as an invitation ("Today: Upper Body, 35 min").

**Habit formation — set expectations honestly.** Lally, van Jaarsveld, Potts & Wardle (2010), *European Journal of Social Psychology*, 40, 998–1009: 96 volunteers, 84 days, one behaviour in a stable daily context. Time to reach 95% of the automaticity plateau ranged from **18 to 254 days, median 66 days**; **missing a single day did not materially affect the habit-formation process**. Source: https://www.bps.org.uk/research-digest/how-form-habit — `index`. Application: do not promise a habit in 21 days (or 66); in onboarding say "most people find the routine starts to feel automatic after several weeks of regular sessions — missing a day does not reset your progress"; anchor the cue to a stable context (same time of day, same "after work" slot) and keep the session start to one tap from the home screen.

### 2. HCI principles

**Nielsen's 10 usability heuristics (1994, unchanged since; updated 2020/2026).** Verified live: https://www.nngroup.com/articles/ten-usability-heuristics/ — `verified live` 2026-11-25. The ones that matter most here:

1. **Visibility of system status** — always show where you are: "Set 2 of 4", "Week 3 of 6", rest timer counting down, a saved confirmation ("Set saved") within a second of tapping.
2. **Match between system and real world** — speak the gym's language: "3 × 5 @ 80 kg", "RPE 8", "Tempo 3-1-1", not system jargon. Order follows the real session: warm-up → main lifts → accessories → prehab / cool-down.
3. **User control and freedom** — undo a logged set, edit weight/reps after saving, leave a session mid-way and resume it, swap exercises. A clearly marked exit from every flow.
4. **Consistency and standards (Jakob's Law)** — users spend most time in other apps; use familiar patterns (bottom tab bar, checkmark to complete, swipe or tap to advance). Do not invent a new gesture for "complete set".
5. **Error prevention** — pre-fill sensible values, constrain inputs (steppers for reps, sensible weight increments of 2.5 kg), confirm before deleting a whole session, never let a typo wipe history.
6. **Recognition rather than recall** — show last session's numbers on the set row; show the exercise demo / coaching cue inline; never make the user remember last week's load.
7. **Flexibility and efficiency of use** — accelerators for the expert: 1-tap repeat set, "repeat last session" button, keyboard/stepper shortcuts on web — hidden from, but not in the way of, the novice.
8. **Aesthetic and minimalist design** — every extra unit of information competes with the relevant units. One session screen shows only: exercise, sets, target, last performance, the input, the complete button. Charts live on the Progress tab, not in the session.
9. **Help users recognise, diagnose and recover from errors** — plain-language messages ("That weight looks much higher than last week — is 180 kg correct?") with a one-tap fix, not error codes.
10. **Help and documentation** — short, in-context coaching cues ("Brace, drive through heels") beat a manual; a searchable exercise library is the documentation.

**Fitts's Law (1954).** Time to acquire a target is a function of distance and size: `T ≈ a + b·log₂(2D/W)`. Make frequent, important targets big and near the thumb: the "Complete set" button full-width at the bottom of the set row, ≥ 48 dp tall; the rest-timer dismiss and "next exercise" buttons in the same zone. Make rare/destructive targets small and far: delete is a text link, not a big red button, and requires confirmation. A big visual button with a small hit area silently breaks the law — the hit area must be the full 48 dp. Sources: https://www.parallelhq.com/blog/ux-laws-design-principles and https://wings.design/insights/designing-for-the-human-mind-essential-ui-ux-laws-and-the-power-of-animation — `index`.

**Hick's Law (Hick–Hyman, 1952).** Decision time rises logarithmically with the number of equally likely choices. Application: at session start, offer one primary action ("Start today's session"); in the session, one next set at a time; in the exercise library, group by movement pattern (Squat / Hinge / Push / Pull / Prehab) rather than a flat list of 200 exercises. Use progressive disclosure: advanced fields (tempo, rest interval, RPE) collapsed behind "Details" until the user asks. Same sources as Fitts, above.

**Cognitive load and Miller's Law (7 ± 2).** Working memory holds roughly 5–9 chunks. Chunk the session into blocks (Warm-up, Main, Accessory, Prehab), show at most one exercise's sets in full detail at a time, and chunk numbers (weight and reps as two fields, not a free-text string). Gestalt grouping does the work visually: proximity (sets of one exercise together), similarity (all set rows look alike; all "done" rows share the sage fill), common region (each exercise in its own card). Source: https://www.krueger-design.co/archive/user-experience-psychology-laws — `index`.

**Affordances and feedback.** A tappable row looks tappable (full-width, clear label, chevron or button shape); a completed set looks completed (filled sage background, checkmark, struck-through or dimmed target). Feedback within ~100 ms for a tap (visual state change) and within 1 s for a save ("Saved — rest 2:30"). The Doherty Threshold (system responds in < 400 ms so the user stays in flow) is the reason logging must feel instant, even offline — queue the save, show the state immediately. Source for Doherty/affordance framing: https://skillmd.com/skills/jpoindexter/laws-of-ux-and-psychology — `index`.

**Visual hierarchy.** One dominant element per screen: on Today, the session title + start button; in a session, the current set's weight/reps; on Progress, the single trend line. Hierarchy is built with size and weight first, colour second, position third — never colour alone. The current set is larger and higher-contrast than completed sets; completed sets recede (smaller, muted).

**Colour psychology — warm, without harsh neon.** Warm colours (red, orange, amber) feel active, close, human and energetic and appear to move forward — useful for emphasis and calls to action; cool colours (blue, teal, green) feel calm, stable and trustworthy — useful for backgrounds and structure. The risk of a fully warm, highly saturated palette is that it feels loud, stressful or cheap if every element competes. Practical rule from the sources: let warm colour do one of three jobs — primary action, alert, or brand accent — and keep large areas muted/neutral. Avoid pure red (#FF0000), neon green (#39FF14) and pure yellow (#FFFF00): they cause visual vibration and legibility loss; restrict highly saturated orange to small elements and pair it with off-white or near-black text, not mid-grey. Sources: https://huebert.io/blog/color-temperature-in-design and https://www.media.io/colors/orange-color.html — `index`. Note: colour psychology is a pattern of associations shaped by culture and context, not a fixed law — the palette above is justified by warmth + contrast + restraint, not by a claim that "orange = motivation" in all cultures.

**Typography.** See the type scale in the Summary. The governing rules: use platform text styles (iOS Dynamic Type styles, Android sp) so the user's own size setting flows through; never hardcode point sizes for body text; body 16 px / 16 sp / 17 pt minimum; line-height 1.4–1.5 for body, 1.2 for display numerals; tabular (monospaced) figures for weight/reps/pace so numbers do not jitter as they change; maximum two font families, ideally one. Sources: https://ux.detroit3d.com/foundations/type-scale-cheatsheet.html and https://www.typographymaster.com/guide/typography-accessibility — `index`.

### 3. UX patterns for habit / training apps

**TrueCoach-style session sheet (the reference pattern — and its failure modes).** TrueCoach's model: a coach builds daily/weekly modules; the client opens the day's session in the mobile app, sees exercises in order with prescribed sets/reps, logs results inline, watches embedded demo videos, and messages the coach. Strengths to copy: the session as a single vertical sheet, prescribed target visible next to the input, previous performance visible, progress tracked over time. Source: https://www.getapp.ca/software/108073/truecoach and https://apps.apple.com/us/app/truecoach/id1439127794 — `index`.

The cautionary evidence is in TrueCoach's own App Store reviews of its v11 redesign: "Too many button clicks to enter workout results", "Font choice and size for workout results is too small and hard to read", "too many colors that don't work together… visually unappealing", "Too many buttons/blocks that look/feel the same, makes it hard to navigate", and losing the swipe to the next exercise made it "hard to keep track of where you are". Source: same App Store page, user reviews section — `index`. Every one of those complaints maps to a principle in §2 — treat them as a checklist of what not to do: keep result type large, keep the colour count low, make each exercise visually distinct (card + number + name), and make "next exercise" a single obvious action.

**Reducing friction to log a set — the decisive interaction.** Hevy's published comparison (its own site, so read as a vendor benchmark, but the interaction pattern is concrete and widely copied) describes the winning pattern: a vertical scrolling workout screen, previous weight/reps/RPE shown inline for each set, **repeating a set takes one tap, changing values takes two**, tapping the checkmark completes the set and starts the auto rest timer, RPE is entered inline in the same row, set-type toggles (warm-up / normal / failure / drop) sit at the start of the row. Source: https://www.hevyapp.com/compare/alpha-progression/ — `index`. Implement exactly this, with these additions: pre-fill from last session (not from an empty template); a large numeric keypad / steppers, not a scrolling picker, for weight; an undo toast ("Set undone") for 5 seconds after completion; offline-first saving so a gym with no signal never blocks logging.

**Checklists and progress bars.** A session is a checklist with a visible completion state: each exercise shows "2 of 4 sets", the session header shows a thin progress bar, the week shows "3 of 5 sessions". This exploits the goal-gradient effect (§1) and the Zeigarnik effect (unfinished items stay in mind). Keep checklists to 3–7 items per block; pre-tick nothing the user has not done — endowed progress must credit real steps only (see §1).

**Weekly progress.** One screen, three elements: (a) a 5-slot week strip (Mon–Fri, each slot labelled by type — Strength / Run / Prehab — filled sage when done, terracotta outline for today, warm grey for rest/swap); (b) a single sentence ("3 of 5 done — 2 to go, next: Friday Run"); (c) the week's trend for the headline metric (e.g. total volume bar chart, this week vs last week, with the delta in words: "+8% volume vs last week"). Avoid a second, competing metric on the same screen.

**Personal bests.** Detect automatically (heaviest load for a given rep range, fastest pace for a distance, longest prehab streak of *completed* weeks — never a daily streak). Present as: large numeral + "New best" label + comparison to previous best + date. Keep a "Personal bests" list on the Progress tab, one row per lift/run, with the date achieved. Do not push a notification that interrupts a session; show the PB on the set row immediately after logging, and again in the session summary.

**Celebration without emojis.** Replace pictographs with: (1) typographic scale — the PB numeral grows; (2) colour — the row fills sage, the bar completes in terracotta; (3) language — specific, earned sentences: "New best — Squat 80 kg × 5." / "Fourth session this week. That is the plan, done." / "You have run every planned run for three weeks."; (4) restrained motion — a 300 ms fill animation on the progress bar, a gentle fade on the completed card; respect `prefers-reduced-motion` by making it instant. No confetti cannons, no badge walls, no emoji strings. The tone is a good coach: warm, specific, brief.

**Empty states — the first-use problem.** NN/g's finding, summarised in the onboarding literature: a new user who hits a blank, unexplained screen is as likely to leave as to continue; front-loaded feature tours are frequently skipped and poorly retained; teach in context at the moment of need. An empty state must contain: what will live here, why it is empty, and one clear starting action — plus, where possible, sample/template content the user can edit rather than a blank canvas. Source: https://ux.detroit3d.com/patterns/onboarding-empty-states.html — `index`. For this tracker: the first Progress screen shows a *sample* week (clearly labelled "Example — your data will look like this") with the real charts; the first Today screen shows the full 5-day plan already built, with "Start Day 1" as the only primary button; the first empty log shows "No sessions yet — your first session is Day 1: Lower Body, about 40 minutes."

**Onboarding — do, don't tour.** No 5-step modal carousel. Maximum three questions, each of which visibly changes the next screen (goal, days per week, equipment / knee or shoulder notes for prehab), each skippable, each with its reason stated in one line ("So we can set your starting weights"). Then straight into Day 1. Progressive disclosure thereafter: RPE, tempo and rest-interval controls appear only after the first week, or when the user opens "Details". Every tip is dismissible and never shown twice after demonstrated competence. Same onboarding source as above.

**Session structure — the 5-day athletic week (illustrative, not a training prescription).** The mission asks for strength, running and ski/climb prehab across 5 days. A structure consistent with the patterns above (to be validated by a coach — no training-programming source was consulted for load, volume or exercise selection; see "Could not verify"):

| Day | Focus | Session sheet shape |
|---|---|---|
| Mon | Lower-body strength | Warm-up (2) → Squat pattern, hinge, single-leg, core (4 exercises, 3–4 sets each) |
| Tue | Run — easy / aerobic | Distance or time target, pace shown live, one-line note field ("How did it feel?") |
| Wed | Upper-body strength + climb prehab | Push, pull, shoulder prehab block (band work, rotator cuff), finger/wrist prep as checklist |
| Thu | Run — intervals or tempo | Structured intervals as a checklist (e.g. 6 × 3 min), rest timer auto-starts |
| Fri | Ski prehab + full-body strength | Quad-dominant, lateral / balance work, hip and knee prehab, core — explicitly labelled "Prehab" so it is not judged as a PB day |

Each day's sheet carries the same layout (title → goal line → blocks → summary), so recognition, not recall, does the work. Prehab blocks are checklists (done / not done) rather than load-chasing rows — this protects competence (a prehab day cannot "fail" on weight) and signals that prehab is part of the plan, not an optional extra.

### 4. Light-mode vs dark-mode readability and eye strain

**Verified live — NN/g literature review:** https://www.nngroup.com/articles/dark-mode/ — `verified live` 2026-11-25.

- In people with normal (or corrected-to-normal) vision, **visual performance tends to be better with light mode**. Piepenbrock et al. (2013, *Ergonomics*, n=169, young and older adults): light mode won on both visual acuity and proofreading, at every age; the advantage grew as font size shrank — "the smaller the font, the better it is for users to see the text in light mode". Mechanism: a brighter field constricts the pupil, reducing spherical aberration and increasing depth of field, so text focuses more sharply with less effort.
- **Fatigue: no significant difference.** The same study measured eyestrain, headache, muscle strain, back pain and well-being before and after, and found no significant effect of contrast polarity on any fatigue measure. Dark mode is not, on this evidence, "better for your eyes" in the sense of reducing strain.
- **Ambient light matters.** Dobres et al. (2017, MIT AgeLab, *Applied Ergonomics*): in simulated daytime there was no significant polarity effect; at night, light mode still performed better, particularly for small text. The light-mode advantage is therefore not absolute — it shrinks or vanishes in bright ambient light — but it does not reverse for normal vision.
- **The exception:** some people with low vision, in particular cloudy ocular media such as cataract, read faster in dark mode (Legge et al., 1985; Sloan, 1977, on CRT displays — NN/g notes the CRT caveat). A small 2018 study (Aleman et al., *Scientific Reports*, n=7) also suggested sustained light-mode reading thins the choroid, a marker associated with myopia — intriguing, small-n, not a basis for a default.
- **NN/g's recommendation:** "we don't recommend switching to dark mode by default if your target audience includes the general population", but "we strongly recommend that designers allow users to switch to dark mode if they want to" — for long-term effects, for low-vision users, and because some users simply prefer it.

**Design decision for this tracker:** warm light mode is the default. Offer a warm dark mode (charcoal, not pure black; softened terracotta accent; text at ≥ 4.5:1) in Settings and follow the OS setting on first launch if the user has one — but do not force it, and do not present dark mode as the "eye-strain" option. Reduce glare in light mode by using off-white rather than pure white, and by keeping brightness under the user's control (the honest advice in the literature is "match the screen to the room"). In dark mode, avoid pure white text on pure black (halation / "blooming" for users with astigmatism is plausible but, per the secondary literature, untested — do not claim it as fact), use slightly dimmed text (#E8E0D4 on #1E1B18) and increase font weight a touch for small labels.

### 5. Accessible design

| Requirement | Standard | Target for this tracker |
|---|---|---|
| Normal text contrast | WCAG 2.2 AA 1.4.3 — **≥ 4.5:1** | ≥ 4.5:1 everywhere; aim for ≥ 7:1 (AAA) for body text where cheap to do so |
| Large text contrast (≥ 18 pt, or ≥ 14 pt bold) | WCAG 2.2 AA 1.4.3 — **≥ 3:1** | ≥ 4.5:1 anyway for numerals that carry the workout |
| UI components, icons, input borders, focus ring, chart elements needed to understand content | WCAG 2.2 AA 1.4.11 — **≥ 3:1** against adjacent colours | 3:1 minimum; progress-bar track vs fill must also differ by more than colour (fill + % label) |
| Touch target, minimum | WCAG 2.2 AA 2.5.8 — **24×24 CSS px** | Not the design target — see next row |
| Touch target, platform | iOS HIG **44×44 pt**; Android Material **48×48 dp**; WCAG AAA 2.5.5 — 44×44 CSS px | **48×48 dp / 44×44 pt minimum for every tappable control**, 8 dp spacing between adjacent targets; the "Complete set" button is full-width and ≥ 56 dp tall |
| Text resizing | WCAG 2.2 AA 1.4.4 — readable at **200%** without loss of content/function | Use Dynamic Type / sp units; test the session sheet at the largest accessibility size — rows must wrap, not clip or overlap |
| Text spacing | WCAG 2.2 AA 1.4.12 — must survive line-height 1.5×, paragraph spacing 2×, letter spacing 0.12×, word spacing 0.16× | No fixed-height text containers |
| Font size | No WCAG minimum; platform guidance | Body 16 px / 16 sp / 17 pt; metadata ≥ 13 pt; nothing essential below 12 pt; see type scale in Summary |
| Colour alone | WCAG 2.2 1.4.1 — do not use colour as the only means of conveying information | Done = sage fill **+** checkmark **+** "Done" label; today = terracotta **+** "Today" label; PB = "New best" text, not just a colour |
| Motion | WCAG 2.2 2.3.3 / platform Reduce Motion | Progress-fill and completion animations ≤ 300 ms, subtle; honour `prefers-reduced-motion` / Reduce Motion by making them instant |
| Labels for assistive tech | iOS VoiceOver / Android TalkBack | Every icon button has an accessible label ("Complete set 2 of 4, Squat 80 kg"); set rows expose weight, reps and state as text; progress bars expose value/min/max |

Sources: WCAG 2.2, W3C Recommendation — https://www.w3.org/TR/WCAG22/ (`index`); WebAIM WCAG 2 checklist — https://webaim.org/standards/wcag/WCAG2Checklist.pdf (`index`); platform summary — https://www.floow.design/blog/mobile-app-accessibility (`index`). Verify the shipped palette and targets with a contrast checker and with the platform accessibility scanners before release; the numbers above are the standards, the hex values in the Summary are proposals to be checked against them.

**Gym-specific accessibility notes (applied reasoning, not sourced claims):** the session screen is used one-handed, with chalk/sweat, in bright light or outdoors for runs, and mid-set with an elevated heart rate. That raises the bar above the WCAG floor: larger targets, larger numerals, higher contrast, no reliance on fine colour distinctions (e.g. do not distinguish "warm-up" from "working" sets by a pale tint alone — label them), and no interaction that requires precise dragging or multi-finger gestures during a session.

---

## Applied recommendations — build order

**Screens (4 tabs, bottom navigation):** Today · Week · Progress · Library. No more. Settings is a single gear on Today.

1. **Today (the home screen).** Session title, one-line goal ("Squat 80 kg × 5 — last week 77.5 × 5"), duration estimate, one primary button "Start session". Below it, the week strip (5 slots). Below that, one sentence of context ("3 of 5 done this week"). Nothing else.
2. **Session sheet.** Vertical scroll, one exercise card at a time in full, the rest collapsed to a header ("Deadlift — 0 of 3 sets"). Inside a card: exercise name, demo/coaching cue (one line), target ("3 × 5 @ 80 kg"), last session ("Last: 77.5 × 5, RPE 8"), set rows with weight / reps / RPE inline and a checkmark button, "Add set" as a quiet text button. Completing a set starts the rest timer (visible, dismissible, with +30 s). Finishing the last set auto-advances to the next exercise and shows a one-line summary ("Squat done — best set 80 × 5").
3. **Session summary.** Duration, volume, best set, a "New best" block if any, and a free-text note field ("How did it feel?"). One button: "Done — back to Week". No rating stars, no emoji reaction picker.
4. **Week.** The 5-slot strip, the week's volume bar chart vs last week, the block goal with its progress bar, and the swap/rest actions ("Move Friday's run to Saturday", "Swap to recovery session").
5. **Progress.** One headline trend at a time with a metric switcher (Squat e1RM / Run pace / Weekly volume / Prehab completion). Line chart for trends, bar chart for weekly comparison, PB list below. Every chart labelled in words ("Squat estimated 1RM, last 8 weeks") with the current value in text.
6. **Library.** Exercises grouped by pattern (Squat / Hinge / Push / Pull / Prehab — shoulder, hip/knee, finger/wrist), each with a one-line cue and a demo. Search, not a flat list.

**Copy rules (write these into the style guide):** specific, not generic ("Squat 80 × 5" beats "Great job!"); process, not outcome ("Fourth session this week" beats "You're on fire"); neutral about rest ("Rest day — planned" beats any red or disappointed wording); no emojis, no exclamation-mark pile-ups, no "Don't break the chain".

**What to measure after launch (so the brief can be tested):** time from opening the app to first set logged (target: under 10 s, 2 taps); sets logged per session vs sets prescribed; week-4 retention of users who missed a day in week 1 vs week 2 (the streak hypothesis predicts the missed-day cohort should *not* churn faster if grace is working); share of sessions completed at the largest Dynamic Type size without layout breakage.

---

## Could not verify / Open questions

- **Ski/climb prehab programming.** No source was consulted for which prehab exercises, loads, volumes or progressions are appropriate for skiing or climbing, or for knee/shoulder safety. The prehab blocks in §3 are structural (checklist format, labelled as prehab, not load-chasing) only. A coach or physiotherapist must supply the exercise selection and progression before this ships; do not present the day plan in §3 as a training prescription.
- **Streak-guilt journal findings.** The JMIR 2024 review and BJHP 2025 social-listening study are reported via a secondary synthesis (Pheidi); the underlying papers were not opened. The direction of the finding (guilt/shame from rigid streaks) is consistent across sources, but exact wordings and effect sizes should not be quoted from this brief.
- **Duolingo streak-freeze figure (21% churn reduction)** is vendor-cited in a secondary source — indicative only.
- **Gamification meta-analysis effect sizes** (g = 0.42 short-term, 0.15 follow-up) are from a secondary summary of Mazeas et al. (2022); not re-verified against the paper.
- **Colour hex values** in the Summary are design proposals, not measured contrast ratios. Every text/background pair must be checked (target ≥ 4.5:1) before shipping.
- **Astigmatism / halation in dark mode** is described in secondary literature as plausible but untested — not stated as fact in this brief.
- **No live product was tested.** TrueCoach/Hevy patterns are from their public pages and App Store reviews, not from hands-on use of the current apps; Hevy's comparison pages are vendor-authored and favour Hevy.

## Sources

- Ryan, R. M. & Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. *American Psychologist*, 55(1), 68–78. https://selfdeterminationtheory.org/SDT/documents/2000_RyanDeci_SDT.pdf
- Villalobos-Zúñiga, G. et al. (2021). Informed Choices, Progress Monitoring and Comparison with Peers: Features to Support the Autonomy, Competence and Relatedness Needs, as Suggested by the Self-Determination Theory. *MobileHCI '21*. https://portal.so.ucr.ac.cr/sites/default/files/documents/3447526.3472039.pdf
- Teixeira et al. (2012) systematic review; Mazeas et al. (2022) meta-analysis — as summarised at https://razfit.app/blog/gamification-fitness-psychology-science/
- Locke & Latham goal-setting theory — https://www.atlassian.com/work-management/strategic-planning/setting-goals/theory
- Lally, P. et al. (2010). How are habits formed: Modelling habit formation in the real world. *European Journal of Social Psychology*, 40, 998–1009 — via https://www.bps.org.uk/research-digest/how-form-habit
- Goal-gradient / endowed progress (Hull 1932; Kivetz et al. 2006; Nunes & Drèze 2006) — https://www.productphilosophy.com/articles/goal-gradient-progress-mechanics
- Feedback loops / control theory — https://reframo.nulalabs.co/mental-models/feedback-loops-and-metrics ; https://yukaichou.com/gamification-analysis/control-theory-carver-scheier-feedback-loops/
- Nielsen, J. 10 Usability Heuristics for User Interface Design — https://www.nngroup.com/articles/ten-usability-heuristics/ (verified live 2026-11-25)
- Nielsen Norman Group. Dark Mode vs. Light Mode: Which Is Better? — https://www.nngroup.com/articles/dark-mode/ (verified live 2026-11-25)
- Laws of UX / Fitts, Hick, Miller, Gestalt — https://www.parallelhq.com/blog/ux-laws-design-principles ; https://wings.design/insights/designing-for-the-human-mind-essential-ui-ux-laws-and-the-power-of-animation ; https://www.krueger-design.co/archive/user-experience-psychology-laws
- Streaks vs guilt — https://pheidi.training/articles/streak-systems-fitness-apps/
- Onboarding & empty states — https://ux.detroit3d.com/patterns/onboarding-empty-states.html
- Hevy logging pattern (1-tap repeat / 2-tap edit, auto rest timer) — https://www.hevyapp.com/compare/alpha-progression/
- TrueCoach model and v11 App Store review criticism — https://apps.apple.com/us/app/truecoach/id1439127794 ; https://hevycoach.com/compare/truecoach/
- Progress visualisation — https://nes-turas-styleguide-cms-prd.azurewebsites.net/design/data-visualisation/choosing-the-right-visualisation-type/ ; https://rep-stack.com/blog/training-data-visualization/
- Colour temperature & warm-colour use — https://huebert.io/blog/color-temperature-in-design ; https://www.media.io/colors/orange-color.html
- WCAG 2.2 — https://www.w3.org/TR/WCAG22/ ; WebAIM checklist — https://webaim.org/standards/wcag/WCAG2Checklist.pdf ; platform accessibility summary — https://www.floow.design/blog/mobile-app-accessibility
- Type scale (iOS 17 pt body, Android 16 sp Body Large, web 16 px) — https://ux.detroit3d.com/foundations/type-scale-cheatsheet.html ; https://www.typographymaster.com/guide/typography-accessibility
