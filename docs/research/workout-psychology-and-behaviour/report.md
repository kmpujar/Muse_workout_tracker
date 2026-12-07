# Workout Psychology & Behaviour — Beyond Self-Determination Theory
## Design implications for a 5-day workout tracker (intermediate athlete returning after a break)

**Research date:** 24–25 Nov 2026 (America/Los_Angeles) · **Status:** completed from web index + text fetches of 4 primary sources (see Sources). No live-browser check was needed — this is a literature/design mission, not a price/availability check. Where a claim rests only on a search-result summary, it is flagged `index`.

## Summary — the answer in one paragraph

Do not try to motivate a returning intermediate with more willpower, more sections, or a harsher streak. The evidence points the other way: **make the session so easy to start that motivation is almost irrelevant, make the cue and the next step obvious, fold the “extra” work inside the workout that already counts, measure the week not the day, and make a miss cheap to recover from.** Habits form by repetition in a stable context (median ~66 days, wide range, exercise slower), not by 21 days; if–then plans help modestly in the field (not the famous lab d=0.65); temptation bundling raised gym visits 51% initially in a small RCT and 10–14% in a 6,792-person field trial; a broken streak is demotivating *because of how it is displayed*, independent of what was actually done — so never show a red zero or “you broke it”; effort rises as a goal gets close (goal-gradient) and a small head-start speeds completion, so use short weekly bars that start part-filled; expected tangible rewards can crowd out intrinsic interest (Deci et al., 128 studies), while informational positive feedback helps — so reward with competence feedback, not badges-for-showing-up; and prehab only works if done, so it must be *inside* the main lift, not a separate block to skip. The concrete tracker design is in §15.

**Confidence:** High for the direction of each effect (multiple independent sources agree); moderate for exact effect sizes in a 5-day gym tracker — most cited trials are in other domains (coffee cards, language apps, classrooms) or small gym samples, and several popular numbers (Duolingo streak stats, “3.2× more likely to quit after self-criticism”) could not be traced to a primary source and are **not** used here.

---

## Findings

### 1. Habit formation and cue–routine–reward loops

- A habit is a behaviour triggered automatically by a cue in a familiar context, after repetition + reward — not by conscious will. The popular cue → routine → reward loop (Duhigg, *The Power of Habit*, 2012) is a simplification of operant/classical conditioning; the neuroscience version is chunking in the basal ganglia / dorsolateral striatum, with activity “bracketing” the start (cue) and end (reward) of a learned sequence (Graybiel lab, MIT).
- **Lally et al. (2010), the best direct study:** 96 volunteers, one new health behaviour a day for 84 days, tied to a daily cue (e.g. 15-min run before dinner, 50 sit-ups after morning coffee), self-rated automaticity daily. Automaticity rose steeply then plateaued. **Median time to 95% of plateau: 66 days, range 18–254 days.** Exercise took ~1.5× as long as eating/drinking behaviours to plateau. About half had still not reached a “habit” automaticity score by day 84. A **single missed day had little impact** on later automaticity; too many misses cumulatively lowered the eventual plateau. Limitation: entirely self-reported automaticity.
  - Source: British Psychological Society summary, verified via fetch 25 Nov 2026 — https://www.bps.org.uk/research-digest/how-form-habit ; original: Lally, van Jaarsveld, Potts & Wardle (2010), *European Journal of Social Psychology*, doi:10.1002/ejsp.674
  - A 2024 systematic review (Singh et al., *Healthcare*, 20 studies, 2,601 participants) landed in the same neighbourhood: medians 59–66 days, range 4–335 days — `index`.
- **Design implication:** plan for a 9–12-week runway, not a 21-day challenge. Fix the cue (same days, same time, same preceding action — e.g. “after coffee, kit on”), not the motivation. Make the reward immediate and built-in (see §3, §13): the post-session feeling, the tick, the next chapter of the audiobook — not a distant outcome. Track *repetitions in the same context*, not just total sessions.

### 2. Implementation intentions (if–then planning)

- Gollwitzer (1999): separate the **goal intention** (“I intend to train 5×/week”) from the **implementation intention** (“If situation X arises, then I will do Y”). The plan delegates control to the anticipated cue, so the decision is made in advance, when executive function is available, not in the tired moment.
- **Effect size — read both numbers:** Gollwitzer & Sheeran (2006) meta-analysis, 94 tests, **d = 0.65** (medium–large) on goal attainment. The larger update, Sheeran, Listrom & Gollwitzer (2024/25), 642 tests, finds **d = 0.27–0.66 by outcome type, raw mean d = 0.36, and d = 0.15 after Bayesian correction for publication bias**; the behaviour-change subset was **d = 0.27**, lab effects roughly double field effects. The effect is real but modest in the field — a nudge, not a guarantee.
  - Sources `index`: https://neur.ro/en/implementation-intentions/ ; https://www.idel.com/implementation-intentions-if-then-plans/
- What works best (from that literature): one specific, certain cue + one startable action; if–then format; high prior motivation; rehearsal. Plans that also spelled out *how long* performed about half as well as plain time-and-place plans in cross-study comparisons.
- **WOOP / MCII** (Oettingen): Wish → Outcome → Obstacle → Plan. Fantasy alone *drains* effort (positive fantasies predicted less weight loss, less effort); contrasting the desired outcome with the *internal* obstacle creates commitment, then the if–then plan answers that obstacle. Meta-analysis (Wang et al. 2021, 24 effects, 21 studies, ~16,000 participants): **g = 0.34, 0.24 after bias correction**.
  - Source `index`: https://neur.ro/en/mental-contrasting/
- **Design implication:** in the tracker, one if–then per week, written by the user, in the exact format: *“If [concrete obstacle, e.g. I get home after 19:00], then I will [one small action, e.g. do the 20-min version, not skip].”* Pre-write the two most common ones for a returner: late day → short version; sore knee → swap to the prehab-as-main-lift version (see §15). Do not ask for five plans — one, rehearsed, beats a list.

### 3. Temptation bundling

- Milkman, Minson & Volpp (2014), *Management Science* 60(2):283–299 — field RCT, 226 university gym members who wanted to work out more, 9 weeks. Full treatment (iPod with 4 tempting audio novels, **gym-only access**) visited the gym **51% more** initially than controls ($25 gift-card group); intermediate treatment (same audiobooks on own iPod, encouraged to restrict to gym) **+29%**. Effects **declined over time, especially after Thanksgiving**. After the study, **61% opted to pay** for gym-only access — demand for the commitment device.
  - Source verified via fetch 25 Nov 2026: https://pmc.ncbi.nlm.nih.gov/articles/PMC4381662/
- Larger replication: Kirgios et al. (2020), *Organizational Behavior and Human Decision Processes*, N = 6,792 in a 4-week exercise programme. Audiobook + encouragement to temptation-bundle boosted likelihood of a weekly workout by **10–14%** and average weekly workouts by **10–12%**, during and up to **17 weeks post-intervention**. Merely giving the audiobook already hinted at bundling, so the marginal effect of the encouragement alone was small.
  - Source `index`: https://www.researchgate.net/publication/346246007_Teaching_temptation_bundling_to_boost_exercise_A_field_experiment
- **Design implication:** let the user nominate *one* “only-while-training” pleasure (podcast, audiobook, playlist, show on the bike) and put a field for it on the session screen — “Today’s episode: ___”. This is the cheapest motivational lever in this report, and it works precisely on the boring / prehab parts. Warning from the data: the effect fades — rotate the bundle every 3–4 weeks, do not rely on one novel forever.

### 4. Identity-based habits

- James Clear (*Atomic Habits*, 2018) popularised three layers — outcomes → processes → **identity** — and the idea that every repetition is a “vote” for the type of person you are (“I am someone who trains”). The psychological roots are older: Bem’s self-perception theory (1972) — people infer who they are from what they repeatedly do.
  - Source `index`: https://jamesclear.com/identity-votes
- Empirical support is **real but modest and mixed**: Verplanken & Sui (2019, *Frontiers in Psychology*) — explicitly linking a habit to personal values strengthened habit–identity integration (median correlation 0.71 vs 0.65 control, d = 0.21). Bryan et al. (2011) found calling voters “a voter” (noun) raised turnout in two small studies (e.g. 89.9% vs 79.0%), but Gerber et al. (2016), a larger field test with 4,468 voters, found **no difference** (30.1% vs 31.1%). Treat noun-framing as suggestive, not settled.
  - Source `index`: https://www.earnlaurels.com/blog/identity-based-habits
- **Design implication:** frame the tracker in identity language the user already holds (“returning lifter”, “someone who looks after their knees”), and let *completed* sessions accumulate as evidence (“12 sessions as a person who trains — that’s the proof”), never as a test the user can fail. **Do not** use identity as a threat (“real athletes don’t skip”) — that converts a missed session into an identity failure (see §11). For a returner, the most useful identity is *not* the old PB self; it is “someone rebuilding patiently” — otherwise every session is measured against a past self and loses.

### 5. Friction and choice architecture — too many sections, decision fatigue, Hick's law, cognitive load

- **Fogg Behavior Model (B = MAP):** a behaviour happens only when **Motivation + Ability + a Prompt converge at the same moment**. Fogg’s central claim: motivation is the least reliable lever — it comes in waves. **Ability (simplicity) is the lever to design for.** Ability is a chain whose weakest link decides it: time, money, physical effort, **mental effort**, social deviance, non-routine. Tiny Habits: make it tiny (<30 s to start), anchor it to an existing routine (“After I ___, I will ___”), celebrate immediately.
  - Source `index`: https://www.thebehavioralscientist.com/articles/fogg-behavior-model ; Fogg (2009), *Tiny Habits* (2019).
- **Hick’s law (Hick 1952; Hyman 1953):** decision time rises logarithmically with the number of equally-probable options, **RT = a + b·log₂(n)**. Doubling choices adds a fixed increment; the jump 2→4 costs proportionally more than 20→40. It applies to discrete choices from a closed set — exactly a workout screen with many blocks/sections.
  - Source `index`: https://deplaybook.com/pages/strategies/hicks-law.html
- **Choice overload (Iyengar & Lepper 2000, *JPSP* 79(6):995–1006):** jam tasting, 24 vs 6 varieties — 60% stopped at the 24-jam table vs 40% at the 6-jam table, but **only 3% bought vs 30% bought**. More choice attracted attention and *killed* action; the limited-choice group was also more satisfied.
  - Source `index`: http://bear.warrington.ufl.edu/brenner/mar7588/Papers/iyengar-lepper-jpsp2000.pdf
- **Decision fatigue / cognitive load:** each decision draws on the same limited executive resource; after a long decision session, quality falls and people default to “do nothing” or the easiest option. In a tracker this is the mechanism behind skipping: every extra section is another decision (“do I do the prehab block? the mobility block? the finisher?”), and the easiest decision is to skip the *optional-looking* one — then, by the same logic, the whole session.
- **Design implication — the core structural rule for this tracker:** **one screen, one next action, no more than 3 choices at any decision point.** Pre-decide everything the night before (or at programme start): the day’s session is a single ordered list, already loaded, with a single “Start” and a single “Next”. Prehab must not be a section (see §15). Any choice offered should be **2–3 options, all acceptable** (e.g. “Full / Short / Swap” — see §10), never an open menu of exercises.

### 6. Loss aversion and streaks vs softer weekly progress

- **Loss aversion (Kahneman & Tversky 1979, Prospect Theory):** “losses loom larger than gains” — losing a sum hurts roughly **twice** as much as gaining the same sum pleases. A long streak is therefore defended harder the longer it gets, because the *loss* grows. That is why streaks work — and why they are dangerous.
  - Source `index`: https://en.wikipedia.org/wiki/Loss_aversion (summarising Kahneman & Tversky 1979, *Econometrica*).
- **Silverman & Barasch (2023), “On or Off Track”, *Journal of Consumer Research* 49(6):1095–1117, 7 studies:** people treat **maintaining the logged streak as a goal in itself**, separate from the underlying behaviour. Intact streaks highlighted in a log increased subsequent engagement **independent of actual past behaviour** — in experiments where everyone had done the same things, only the *display* differed. A broken streak is **especially demotivating**: the person has failed twice — missed the behaviour *and* failed the streak goal. The effect is amplified when the break is attributed to oneself, and **attenuated when the streak can be repaired**. The authors’ own advice: **do not highlight broken streaks, do not send “you broke your streak” notices**, and remember “what counts as a streak is malleable.”
  - Source verified via fetch 25 Nov 2026 (Univ. Delaware summary): https://lerner.udel.edu/seeing-opportunity/lerner-professor-researches-how-streaks-motivate-us/ ; manuscript `index`: https://udspace.udel.edu/server/api/core/bitstreams/7e3e3b64-8bf2-4527-ac93-94a160358165/content (doi:10.1093/jcr/ucac029). Secondary numbers from that manuscript’s summaries (e.g. repair lifting continuation 68.7% → 85.2% vs 93.1% intact) are quoted in notes only, not relied on here.
- Duolingo is the cautionary case study, not a proof: its own A/B tests put streak effects at ~+0.4–1.7% retention, far below its correlational marketing claims (“7-day streakers 3.6× more likely to finish”) — correlation, not causation, because motivated people make streaks. Streak freezes / repair exist precisely because a broken streak makes people quit. Treat all Duolingo numbers as **unverified** — `index`, secondary blogs only.
- **Design implication — the softer streak (see §15 for the exact design):** count the **week, not the day**. Primary metric: “3 of 5 this week” (a proportion that can still be completed), plus a rolling 4-week count and a “best week” that never resets to zero. Never display a consecutive-day number as the headline, never show a red zero, never send a break notification. If you keep any streak, make it a **weekly** streak (“4 weeks in a row with ≥3 sessions”) with a built-in grace / repair: one missed week is a “recovery week”, not a reset, and the all-time total keeps counting.

### 7. Goal-gradient effect

- Hull (1932, rats running faster near food) → **Kivetz, Urminsky & Zheng (2006), *Journal of Marketing Research* 43:39–58:** in a real café “buy 10, get 1 free” programme, customers **purchased more frequently the closer they were to the free coffee**; online song-raters visited more often, rated more per visit, and persisted longer as they approached the reward threshold. **Illusionary progress works too:** customers given a 12-stamp card with **2 stamps pre-filled** completed the same 10 purchases faster than those given a blank 10-stamp card (median ~10 vs 15 days in one summary; ~12.7 vs 15.6 days in another — the direction is consistent, the exact days differ by summary, so quote the direction, not a single number). Stronger acceleration toward the first reward predicted **greater retention and faster re-engagement** after it. Effort is a function of *proportion of distance remaining*, not absolute distance.
  - Source verified via fetch 25 Nov 2026: https://business.columbia.edu/faculty/research/goal-gradient-hypothesis-resurrected-purchase-acceleration-illusionary-goal
- **Design implication:** use **short, visible, proportion-based progress** — a weekly bar (0→5) and a 4-week block bar, both visible from the first session. Start the week’s bar part-filled by counting the *planned* session or the warm-up as step 1 (honest endowed progress: the first, easiest step is already done when you open the app). Never use a 12-week bar as the only progress display — at 1/12 it feels infinitely far away and the goal-gradient gives you nothing. Break PB-chasing into the same shape: “2 kg to your next small milestone”, not “40 kg to your old PB”.

### 8. Progress feedback and competence (PBs, progress bars without guilt)

- **Progress Principle (Amabile & Kramer 2011, *Harvard Business Review* / book):** ~12,000 diary entries from 238 professionals — **making progress in meaningful work was the single most frequent trigger of a positive day**, ahead of recognition, incentives or pay; the progress was usually *small*. Setbacks weighed more heavily than equivalent progress. Caveat: observational diary research, not an RCT — it describes what accompanies good days.
  - Source `index`: https://www.ixcoach.com/practices/the-progress-principle
- **Self-efficacy (Bandura 1977):** belief in capability to execute a *specific* behaviour is the most consistent predictor of uptake and maintenance; its strongest source is **mastery experiences** — actually doing the thing and succeeding — ahead of vicarious experience, verbal persuasion, and physiological state. Small, reliably-succeedable steps build it; oversized targets that fail *damage* it. This is why PBs must be re-based for a returner (see below).
- **Design implication — PBs without guilt:**
  1. **Re-base, don’t compare to the old self.** Show two lines: “All-time PB” (historical, grey, no judgement) and “Current-block best / Return PB” (the live target). The live target is the one that can move this week.
  2. **Count process PBs, not just load PBs.** “Most sessions in a week”, “heaviest pain-free squat”, “first Nordic curl without assistance”, “longest run of prehab completed inside the main lift” — these are winnable now, when load PBs are months away.
  3. **Show trend, not gap.** A small sparkline / “last 4 sessions: 60 → 62.5 → 62.5 → 65 kg” beats “You are 35 kg below your PB”. Never show a deficit in red.
  4. **Progress bars that cannot go backwards.** A weekly bar fills; a missed day leaves it unfilled, it does not empty. A rolling 4-week total only ever adds.
  5. **Celebrate the small win at the moment of completion** (Fogg: celebrate immediately) — one line, specific (“That’s your 3rd session this week — your best week since returning”), not a generic badge.

### 9. Social proof and relatedness without shame

- Proximal peer norms matter most: descriptive norms (what people like you *do*) and injunctive norms (what they approve of) from **close peers** were related to exercise intention, while distal peer norms were weaker or unrelated (survey study, *Health Communication* 2011;26:275–85, doi:10.1080/10410236.2010.549814 — `index`: https://pubmed.ncbi.nlm.nih.gov/21400325/).
- In SDT terms, relatedness is a basic need alongside autonomy and competence; in one sports-centre study (Kang et al. 2019, *Psychology & Health*, n=391) basic psychological needs predicted 6-month adherence, with **autonomy the strongest (OR 4.58)** — single study, `index`, do not over-weight the exact OR.
- Shame is the failure mode: guilt/introjected regulation (exercising to avoid shame) predicts *declining* activity over time, while identified/intrinsic regulation predicts more (Emm-Collison et al. 2019, *Psychology of Sport and Exercise* 43:343–349 — `index`). Leaderboards that rank by volume, public “missed” lists, and comparison to fitter peers all risk converting relatedness into shame.
- **Design implication:** social proof, if used at all, should be **normative and non-comparative**: “Most returning lifters train 3× in their first month”, “82% of people who miss a session come back within 3 days” (if true for your cohort — do not invent a percentage), a single training partner / accountability pair rather than a league table. Opt-in, private by default. Never publish a streak leaderboard.

### 10. Autonomy and choice

- Providing choice raises intrinsic motivation, perceived competence, effort, performance and liking — **when the choice is between a small number of meaningful options**. Patall, Cooper & Robinson (2008) meta-analysis, 41 studies; Patall, Cooper & Wynn (2010, *J. Educational Psychology* 102:896–915) — students given a choice of homework reported higher intrinsic motivation, felt more competent, and performed better than no-choice students.
  - Source `index`: https://psycnet.apa.org/record/2010-19093-001
- **The boundary condition matters for this tracker:** Patall et al. (2014) — choice *enhanced* motivation when initial perceived competence was high, but **diminished it when perceived competence was low**. A returner, by definition, has low current competence relative to their old self. And Iyengar & Lepper (§5) show too many options demotivate. The synthesis in the literature is **3–5 options is typically optimal; 2 is often enough**.
- **Design implication — “bounded autonomy”:** the programme is fixed (no choice about *whether* or *what* the core session is), but the user always has a **real, pre-approved choice at the point of friction**: Full / Short (20-min) / Swap (knee-friendly version), and a choice of *order* or *finisher* within a session, and a choice of temptation bundle (§3). That preserves autonomy without re-introducing decision fatigue. Language matters: autonomy-supportive phrasing (“You can choose the short version today — it still counts”) beats controlling phrasing (“You must complete all 5 sessions”).

### 11. Implementation and relapse prevention — what to do after a missed session

- **Marlatt & Gordon (1985) Relapse Prevention Model; Larimer, Palmer & Marlatt (1999) review:** distinguish **lapse** (a single slip) from **relapse** (return to the old pattern). The **abstinence violation effect (AVE)**: after a lapse, guilt, self-blame and a sense of lost control make a full relapse more likely — “I’ve blown it, so why bother” (the “what-the-hell effect”). Later evidence is **mixed** (e.g. Kirchner, Shiffman & Wileyto 2012, 203 smokers, 1,001 lapses: self-blame/guilt after the *first* lapse did not predict relapse; the what-the-hell effect was not consistently replicated — Adriaanse & Ten Broeke 2022). Treat AVE as a well-described risk to design against, not a law.
- Exercise-specific: Stetson et al. (2005, *Annals of Behavioral Medicine*) applied the model to long-term exercisers (n=65): high-risk situations were bad weather, inconvenient time, being alone, negative emotions, fatigue; **positive cognitive coping strategies were most commonly used and associated with positive outcomes**. Guilt and perceived control predicted follow-up outcomes in men only — small sample, do not generalise by sex.
  - Sources `index`: https://learnhubplay.nl/blog/restart-a-habit-after-a-lapse ; https://www.longevityladder.com/subtopics/protocols/habit-formation/two-day-rule/the-relapse-plan
- **Self-compassion (Neff):** self-kindness + common humanity + mindfulness. Neff’s work consistently finds self-compassion predicts better health-behaviour initiation, maintenance and **recovery from setbacks** than self-criticism — self-criticism activates the threat system and avoidance; self-compassion separates the behaviour (“I didn’t train today”) from identity (“I am a failure”) and frees executive function to re-plan.
  - Source `index`: https://www.wilseahumanperformance.com/blog/healthy-relationship-with-exercise
  - **Flagged, not used:** several marketing pages claim a 2022 *Health Psychology* study found self-criticism made people “3.2× more likely to abandon goals” — no primary source could be traced from those pages, so that number is **excluded** from this report.
- **The “never miss twice” rule** (Clear, popularisation of the same relapse logic; consistent with Lally: one miss is harmless, repeated misses compound): the goal after a miss is not perfection, it is **shrinking the gap to the next session**.
- **Design implication — a pre-written relapse script, shown *at the moment of the miss*, not in a settings page:**
  1. Neutral language only: “Missed — no session logged” (a data point), never “Failed / Skipped / You broke your streak”.
  2. Normalise: “Most returners miss 1–2 sessions in a month. One miss doesn’t change your total.”
  3. One concrete next step, already decided: “Your next session is [Day X, time]. Do the Short version if you’re pressed.” + a one-tap “Book the short version” / “Move to tomorrow”.
  4. A 30-second diagnostic (optional, one tap): tired / busy / knee sore / low mood — which routes to the matching if–then plan (§2), not to a lecture.
  5. Fresh-start framing (§14): the next Monday / next week is a clean chapter; the missed week stays in the old chapter.

### 12. Motivation crowding / overjustification

- **Lepper, Greene & Nisbett (1973, *JPSP* 28:129–137):** children who already liked drawing, promised a certificate for drawing, later spent **less** free time drawing than children given the same award unexpectedly or no award. Expected reward → “I do this for the reward” → interest falls when the reward stops.
- **Deci, Koestner & Ryan (1999, *Psychological Bulletin* 125:627–668), meta-analysis of 128 studies:** engagement-contingent, completion-contingent and performance-contingent tangible rewards **significantly undermined free-choice intrinsic motivation (d = –0.40, –0.36, –0.28)**; all expected tangible rewards did. **Positive (informational) feedback enhanced** both free-choice behaviour (**d = +0.33**) and self-reported interest (**d = +0.31**). Unexpected and non-contingent rewards did **not** undermine. Tangible rewards were more detrimental for children than adults.
  - Source `index`: https://psycnet.apa.org:443/doi/10.1037/0033-2909.125.6.627
- The effect is **conditional, not universal** — it is strongest for already-interesting activities, expected tangible rewards, and controlling contexts. It does not mean “never reward”. It means: do not make the tracker’s economy the reason to train.
- **Design implication:** **no points / coins / badges for attendance** as the headline reward. If you use any extrinsic marker, make it (a) unexpected and variable (§13), (b) informational (“You’ve added 7.5 kg to your squat in 4 weeks” — feedback, not a prize), or (c) tied to *competence*, not mere completion. Never remove a reward the user has come to expect — that is when the undermining shows up. And never pay (even in badges) for the prehab work alone — that frames it as a chore done for a token.

### 13. Dopamine and reward timing

- **Schultz, Dayan & Montague (1997, *Science*); Hollerman & Schultz (1998, *Nature Neuroscience* 1:304–309):** dopamine neurons do **not** fire for a reward as such — they fire for **reward prediction error**: a burst to an *unexpected* reward, a burst that migrates to the *cue* that predicts it once learned, and a **dip below baseline when an expected reward is omitted**. A fully predicted reward produces almost no response.
  - Source `index`: https://psycnet.apa.org/record/1999-11400-006
- **Reinforcement schedules (Skinner & Ferster 1957, *Schedules of Reinforcement*):** **variable-ratio** schedules (reward after an unpredictable number of responses) produce the highest response rates and the strongest resistance to extinction — the slot-machine principle. Fixed, predictable rewards extinguish fastest once removed.
- **Implication — and the ethical line:** variable, surprising, *small* rewards sustain behaviour; predictable, escalating rewards create dependence and then a crash. For a workout tracker this means:
  - **Immediate > delayed:** the reward must land *in* the session (the music/podcast moment, the “done” tick, the coach’s specific praise), not at the end of the month. Immediate rewards predict persistence better than delayed rewards of the same size.
  - **Variable, not fixed:** occasional, unexpected acknowledgements (“That was your smoothest set yet”, a new process PB you weren’t chasing) beat a badge every 5 sessions.
  - **Do not build a slot machine.** The same mechanism that sustains a habit can sustain compulsive checking. Use variability sparingly, never for streak repair, never with money-like tokens, and never make the user *chase* the next random reward. The goal is to make the *session itself* rewarding (enjoyment, competence, the bundle), not the tracker.
  - **The omitted-reward dip is the neuroscience of the broken streak:** when a reward the user *expected* (the streak, the badge) fails to arrive, dopamine dips — that is the felt punishment of a miss. Design so that nothing the user expects is ever *taken away* by a miss.

### 14. Behavioural design for exercise adherence in intermediate athletes returning after a break

- **Physiology sets the psychology:** detraining is real and fast — aerobic capacity fell ~7% in 21 days and ~16% by 56 days in endurance-trained people who stopped (Coyle et al.), strength falls more slowly but stays above pre-training levels, and retraining is faster than initial training (“muscle memory”, Seaborne et al. — epigenetic trace after muscle returns to baseline). A 10-week break needed ~5 weeks of retraining to return to prior levels in one summary. Sources `index`: https://timyfit.com/en/guides/getting-back-into-exercise ; https://fitnessinstructor.ai/guides/how-to-get-back-into-working-out
- **The core psychological trap is comparison with the old self.** The US Office of Disease Prevention / IHRSA guidance for restarters is: start slow, **manage expectations** (you will not hit old numbers in week 1), set manageable short-term goals, use a partner, have a plan. Sources `index`: https://odphp.health.gov/news-archive/blog/2016/04/six-tips-to-help-you-restart-your-exercise-habit/
- **Fresh Start Effect (Dai, Milkman & Riis 2014, *Management Science*):** Google searches for “diet”, gym visits and goal commitments all **increase after temporal landmarks** — new week, month, year, semester, birthday. Landmarks create a new mental accounting period, relegate past imperfections to a previous period, and induce a big-picture view. Use Mondays / month starts deliberately as re-entry points — but warn against *waiting* for the perfect landmark.
  - Source `index`: https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf
- **Practical synthesis for a returner (weeks 1–4):** 2–3 short sessions/week first, then build to 5; leave reps in the tank; load below old numbers and let *consistency* be the win; plan 2–4 weeks ahead, not 6 months; treat soreness lasting >3–4 days or joint pain as a signal to lower load, not to push through. The tracker’s job in this phase is to make “I showed up and did the short version” feel like a *complete* success — because, behaviourally, it is.

### 15. Concrete design implications for a 5-day tracker

#### A. Fold prehab / knee / hamstring work into the main workout so it does not feel like extra sections to skip

The evidence problem: structured neuromuscular warm-ups work — FIFA 11+ cut match injuries 35% and training injuries 50% (Soligard et al. 2008, 4,564 female footballers), Nordic hamstring curls cut hamstring injuries ~51% (Petersen et al. 2011), strength training cut all sports injuries ~68% in meta-analytic summaries — **but only if done**, and compliance >80% is needed for protection while <50% gives minimal benefit (Soligard et al. 2010). A separate “Prehab” block is, by Fogg (§5), a new decision, new time cost, new mental effort — the weakest link — and by Hick’s law an extra choice. It will be skipped first.

Sources `index`: https://research.poin-t-go.com/en/how-to/how-to-prevent-acl-injury ; https://www.sportshealing.com/sports-injury-prevention/

**Do this instead:**

1. **No “Prehab” section. No label at all.** The session is one list: Warm-up → Main lift → Accessory. The knee/hamstring work *is* the warm-up for the main lift, or *is* the accessory.
   - Example (leg day): *Warm-up (6 min, part of the session, not a block):* bike 3 min → bodyweight squat 2×8 → **Nordic curl (assisted, 2×5, slow eccentric)** → split squat 2×6/side. *Main:* squat. *Accessory:* Romanian deadlift (hamstring, hip hinge) — which is already a hamstring exercise, not an add-on.
   - Example (upper day): warm-up includes banded external rotations and scap work *as* the first two sets of the first press, with light weight.
2. **Pair, don’t append.** Every prehab movement is a *superset / primer* for the lift that follows it (“Do 5 Nordic curls, then your squat sets — the curls *are* how you warm up your hamstrings for squatting”). The user never decides “do I do prehab?” — they decide “do I start my squats?”, and the prehab is already inside that decision.
3. **Count it as the session.** Progress bars, weekly totals and “session complete” all include the warm-up work. If the user does the warm-up + main lift and skips a finisher, the session still counts — the finisher is the optional part, never the prehab.
4. **Shrink it to the minimum effective dose.** 1–2 movements, 2 sets, 2–3×/week (the Petersen / FIFA 11+ dose), not a 15-minute routine. If it takes >8 minutes it will be skipped; if it takes 4 minutes inside the warm-up it won’t be noticed as “extra”.
5. **Give the *why* once, in one line, at the point of use** (“Nordics halve hamstring injury risk — this is your hamstring warm-up”), not a separate education section. Autonomy-supportive rationale (§10) beats a lecture.
6. **Make the swap, not the skip, the easy option.** Knee sore? One tap swaps squat → split squat / leg press and keeps the Nordic in place. The session adapts; it never presents “skip prehab” as a button.

#### B. Keep PBs and progress bars motivating without guilt

- **Two PBs:** “All-time PB” (grey, historical, never the target) and “Return best” (live, moves weekly). Celebrate the return best.
- **Process PBs alongside load PBs:** most sessions in a week, most weeks with ≥3 sessions, first pain-free heavy set, first unassisted Nordic. These are winnable in weeks 1–4 when load PBs are not.
- **Bars that only fill:** weekly 0→5, 4-week block bar. A miss leaves a gap; it never empties the bar, never turns red, never shows “–1”. Show *proportion remaining* (goal-gradient, §7): “2 more sessions to complete your week” is motivating at 3/5; “You are 35 kg below your PB” is not.
- **Endowed progress, honestly:** the week’s bar starts with the warm-up / first session already counted as step 1 when the user opens the day’s session — the first step is done, the rest is closer than it looks (Kivetz et al.).
- **Trend, not gap:** sparkline of the last 4 sessions for a lift; no deficit number, no red.
- **Specific, immediate, informational praise** (Deci et al. §12): “Squat 65 kg — your heaviest since returning” beats “+50 XP”.

#### C. Use a softer streak

Replace the consecutive-day streak with this stack (all three, in this order on screen):

| Display | What it counts | What a miss does |
|---|---|---|
| **This week: ●●●○○ (3 of 5)** | Sessions this Mon–Sun | Leaves a gap; week can still be completed |
| **Rolling 4 weeks: 14 sessions** | Total, never resets | Miss adds nothing; total never falls |
| **Weeks with ≥3 sessions: 3 in a row** | Weekly streak, with grace | One week <3 = “recovery week”, streak pauses, does not reset to 0; all-time total keeps counting |

Rules: no consecutive-*day* number as headline; no red zero; no “you broke your streak” notification (Silverman & Barasch’s own advice); a “repair” is automatic — do a short session any time in the next 7 days and the week counts as recovered, with no “repaired” badge that marks it as second-class (repair attenuated but did not fully eliminate the demotivation in the studies, so make repair invisible, not a special case). Frame the weekly streak as *malleable* by design: “3 sessions = a full week” is a choice, not a law.

#### D. Reduce skipping — the checklist

1. **One screen, one next action.** Session pre-loaded; “Start” is the only prominent button; “Next” is the only button during the session.
2. **Pre-decide.** The week’s 5 sessions are set on Sunday (or Monday = fresh start, §14). No choosing exercises in the gym.
3. **The Short version is a first-class citizen.** Every session has Full / Short (20 min) / Swap pre-built. Choosing Short *completes* the session — it is not a failure mode. This is the single highest-leverage anti-skipping feature: it converts “I don’t have time / energy → skip” into “I’ll do the short one”.
4. **Shrink the start (Fogg).** The first action is <30 seconds: kit on, open app, start warm-up. The temptation bundle (§3) starts *with* the warm-up — episode 1 plays during the Nordic curls, not after.
5. **One if–then plan per week** (§2), plus the pre-written miss script (§11) shown at the moment of a miss.
6. **Cue consistency** (§1): same days/times, same anchor (“after coffee”), same order. The tracker should prompt at the anchor time, not at a random time.
7. **Make the default the desired behaviour.** The session for today is already open when the app opens; skipping requires an active choice, doing it requires one tap.
8. **Weekly, not daily, accounting.** A missed Tuesday is not a failed week — it is a session that can move to Saturday. The week only “ends” on Sunday.
9. **No shame in the copy.** Audit every string: “missed”, “not done yet”, “moved to tomorrow” — never “failed”, “skipped”, “broken”, “behind”, “lazy”, “cheat”.

#### E. What *not* to build

- Daily streaks, leaderboards, XP/coins for attendance, badges for showing up, red missed-day markers, “you’re X kg below your PB” displays, separate Prehab / Mobility / Finisher sections, open exercise menus, and push notifications that mention a miss. Each is contradicted by at least one study above.

---

## Could not verify / open questions

- **Duolingo streak numbers** (e.g. “7-day streakers 3.6× more likely to finish”, “21% churn reduction from streak freeze”, “users who break a streak have 40% lower D30 retention”) — widely repeated in product blogs, **no primary Duolingo document traced**; the company has published no peer-reviewed streak research. Not used.
- **“Self-criticism after a missed workout makes you 3.2× more likely to quit”** (attributed to a 2022 *Health Psychology* study on marketing pages) — no primary source traced; excluded.
- **Exact goal-gradient timings** (12-stamp card: 10 vs 15 days vs 12.7 vs 15.6 days) differ between summaries of Kivetz et al. (2006); direction is consistent, exact days are not quoted as fact here.
- **Effect sizes in a 5-day gym tracker specifically:** no RCT was found testing this exact tracker design (weekly soft streak + folded prehab + short-version) in intermediate returners. The design above is a synthesis of effects demonstrated in adjacent domains; it should be treated as a principled prototype to test (e.g. A/B: weekly bar vs daily streak; folded vs separate prehab), not as a proven intervention.
- **Prehab dose for a non-team-sport lifter:** FIFA 11+ / Nordic evidence is from team-sport cohorts; the 2–3×/week, 2-set dose is extrapolated to a 5-day lifting split and should be checked against the person's knee history / clinician advice. This report is not medical advice.
- **Identity (Verplanken & Sui) and choice-competence (Patall et al. 2014) effects** are single-study / small-sample findings; the direction is plausible, the magnitude is uncertain.

## Sources

*Read 24–25 Nov 2026. “Verified via fetch” = read in full via browser_open; “index” = read from search-result text only.*

1. Lally habit formation — British Psychological Society summary. https://www.bps.org.uk/research-digest/how-form-habit — verified via fetch, 25 Nov 2026. Original: Lally et al. (2010) *Eur J Soc Psychol*, doi:10.1002/ejsp.674
2. Temptation bundling — Milkman, Minson & Volpp (2014) *Management Science* 60(2):283–299. https://pmc.ncbi.nlm.nih.gov/articles/PMC4381662/ — verified via fetch, 25 Nov 2026
3. Goal-gradient — Kivetz, Urminsky & Zheng (2006) *J Marketing Research* 43:39–58. https://business.columbia.edu/faculty/research/goal-gradient-hypothesis-resurrected-purchase-acceleration-illusionary-goal — verified via fetch, 25 Nov 2026
4. Broken streaks — Silverman & Barasch (2023) *J Consumer Research* 49(6):1095–1117, doi:10.1093/jcr/ucac029. Univ. Delaware summary https://lerner.udel.edu/seeing-opportunity/lerner-professor-researches-how-streaks-motivate-us/ — verified via fetch, 25 Nov 2026; manuscript https://udspace.udel.edu/server/api/core/bitstreams/7e3e3b64-8bf2-4527-ac93-94a160358165/content — index
5. Implementation intentions — Gollwitzer & Sheeran (2006), 94 tests, d=0.65; Sheeran et al. (2024), 642 tests. https://neur.ro/en/implementation-intentions/ — index; https://www.idel.com/implementation-intentions-if-then-plans/ — index
6. WOOP / mental contrasting — Oettingen et al.; Wang et al. (2021) meta-analysis, g=0.34. https://neur.ro/en/mental-contrasting/ — index
7. Temptation bundling replication — Kirgios et al. (2020), N=6,792. https://www.researchgate.net/publication/346246007_Teaching_temptation_bundling_to_boost_exercise_A_field_experiment — index
8. Identity-based habits — Clear, *Atomic Habits*. https://jamesclear.com/identity-votes — index; Verplanken & Sui (2019) and Bryan/Gerber voter studies summarised at https://www.earnlaurels.com/blog/identity-based-habits — index
9. Fogg Behavior Model, B=MAP. https://www.thebehavioralscientist.com/articles/fogg-behavior-model — index
10. Hick’s law. https://deplaybook.com/pages/strategies/hicks-law.html — index
11. Choice overload — Iyengar & Lepper (2000) *JPSP* 79(6):995–1006. http://bear.warrington.ufl.edu/brenner/mar7588/Papers/iyengar-lepper-jpsp2000.pdf — index
12. Choice and autonomy — Patall, Cooper & Wynn (2010) *J Educ Psychol* 102:896–915. https://psycnet.apa.org/record/2010-19093-001 — index
13. Loss aversion — Kahneman & Tversky (1979) Prospect Theory. https://en.wikipedia.org/wiki/Loss_aversion — index
14. Overjustification / rewards — Lepper, Greene & Nisbett (1973); Deci, Koestner & Ryan (1999) *Psychol Bull* 125:627–668, 128 studies. https://psycnet.apa.org:443/doi/10.1037/0033-2909.125.6.627 — index
15. Dopamine prediction error — Schultz, Dayan & Montague (1997); Hollerman & Schultz (1998) *Nat Neurosci* 1:304–309. https://psycnet.apa.org/record/1999-11400-006 — index
16. Progress principle — Amabile & Kramer (2011). https://www.ixcoach.com/practices/the-progress-principle — index
17. Fresh Start Effect — Dai, Milkman & Riis (2014) *Management Science*. https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf — index
18. Relapse prevention — Marlatt & Gordon (1985); Larimer et al. (1999); Stetson et al. (2005). Summaries: https://learnhubplay.nl/blog/restart-a-habit-after-a-lapse — index; https://www.longevityladder.com/subtopics/protocols/habit-formation/two-day-rule/the-relapse-plan — index
19. Self-compassion — Neff (2011), via https://www.wilseahumanperformance.com/blog/healthy-relationship-with-exercise — index
20. Social norms and exercise intention — *Health Communication* (2011) 26:275–85. https://pubmed.ncbi.nlm.nih.gov/21400325/ — index
21. Prehab / injury prevention — FIFA 11+ (Soligard et al. 2008), Nordic hamstring (Petersen et al. 2011). https://research.poin-t-go.com/en/how-to/how-to-prevent-acl-injury — index; https://www.sportshealing.com/sports-injury-prevention/ — index
22. Returning after a break — detraining / muscle memory; ACSM gradual progression. https://timyfit.com/en/guides/getting-back-into-exercise — index; https://odphp.health.gov/news-archive/blog/2016/04/six-tips-to-help-you-restart-your-exercise-habit/ — index; https://fitnessinstructor.ai/guides/how-to-get-back-into-working-out — index

*Working notes per source cluster: notes/source-01-habits-lally.md, notes/source-02-temptation-bundling.md, notes/source-03-goal-gradient-streaks.md, notes/source-04-implementation-woop-fogg.md, notes/source-05-choice-rewards-dopamine.md, notes/source-06-relapse-prehab-return.md*
