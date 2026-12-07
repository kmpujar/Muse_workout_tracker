// The training program, exactly as agreed in the goal conversation:
// 3 strength days (Mon/Wed/Fri) + 2 cardio days (Tue/Thu), conditioning and
// core on all 5 days, knee-strength work for skiing folded into each
// strength day's finisher, inside repeating goal blocks. A block is
// 12, 16, or 20 weeks depending on the goal; it is not a finish line.
// The program continues block after block, unbounded: the first block
// opens with Rebuild (Weeks 1-3, the rebound after a break), later
// blocks open with Base at full volume, and every block ends with a
// peak/test window and a taper into the next block. Ski readiness is
// the short-term goal of the first block (it is already ski season);
// the 10K test and climbing strength are longer-term goals that sit
// later in the block and carry into the blocks after it.
//
// One barbell anchor per strength day, and each anchor owns its day:
// Monday is press day (barbell bench press), Wednesday is squat day
// (front squat), Friday is deadlift day (conventional deadlift). Squat,
// deadlift, and chest press each appear every week, but never two
// bench-press variations on the same day and never a second barbell
// anchor stacked onto another anchor's day — an intermediate lifter
// trains one big lift hard, then accessories around it.
//
// Barbell anchors are `locked` — they never swap. The one exception is
// the squat anchor: front squat and Zercher squat are the same slot with
// two carries, swappable anytime (the user's standing call, 2026-12-02),
// so it keeps its staple badge and carries exactly one alternative.
// Every other non-anchor slot carries same/similar muscle-group
// alternatives so the user can vary a session without changing what it
// trains.
//
// Full rework, 2026-12-02 (user-authorized, after a full-program audit
// and an online science check of its claims): the loaded warm-up primer
// is gone (mobility only before the anchor); plyo runs 2×/week (Mon +
// Fri); Friday's loaded power block was removed entirely 2026-12-02 at
// the user's call (the hang clean pull rejected as an unsupervised
// Olympic-lift derivative, and no replacement power exercise wanted —
// the plyo set is Friday's only power work before the deadlift);
// Wednesday pairs the squat with a hinge, not a second squat pattern,
// and carries two presses, not three (overhead press moved to Friday);
// Friday no longer stacks deadlift + RDL + Nordic (hip thrust is Block
// B's default, RDL in its swap list); deloads cut strength rounds
// ~40–50% at the same loads and carry no VO2 work; the long run builds
// ~0.5 mi at a time with cutbacks (the 10% rule did not survive the
// science check); anchors carry an RPE 7–8 load rule; Peak keeps Build
// volume through the Week 10 test, whose Thursday is now easy; the
// rest-day flow lost its duplicate Cat-cow and most of its holds.
// Knee tails stay unlabelled inside the main blocks, per the user's
// explicit earlier direction, which the audit finding did not override.
//
// Rebuild scaling, 2026-12-02 (user-authorized, after a level check
// found Weeks 1–3 running at ~89–94% of Build volume despite the
// phase copy promising a 50/70/80% ramp): the ramp is now coded, not
// just written. Rebuild rounds step up week by week (main superset
// sets 40 → 48 → 56 against Build's 72), anchors run at RPE 6–7
// until Build, knee tails are cut to two items a day, run days carry
// no conditioning finisher, plyo is Friday-only for the first two
// weeks (Monday's dose joins in Week 3), and the day sheet opens on
// the Short version in Rebuild weeks unless the user has picked
// otherwise. VO2 and tempo work was already deferred to Week 5+.
// Everything from Week 4 on is unchanged, and no slot or check ID
// moved, so logged sessions and check rows still map.
//
// Fold-in + Rebuild block budget, 2026-12-03 (user direction): the
// plyo set is no longer a standalone section — it rides at the head of
// Block A on Monday and Friday, done first in that block (see
// plyoSet/monPlyoSet and SupersetBlock.headItems). And in Rebuild
// weeks only, the strength days consolidate from three superset blocks
// to two (plus the core finisher as the smaller half) — see
// consolidateRebuild. Weeks 4–12 keep the A/B/C structure. No slot or
// check ID changed in either move.
//
// The structure follows the evidence-based consensus for intermediate
// athletes (ACSM 2026 position stand, NSCA exercise-order and
// return-to-training guidance, Eastside Athletics' published session
// flow): every muscle group trained 2–3x/week across 3 full-body days,
// warm-up → plyo/power → one primary lift → antagonist-paired accessories
// → core/mobility → conditioning, with post-workout stretches closing
// every session last, a 50/30/20/10
// volume ramp after the break, and deloads every 4–8 weeks that cut
// volume ~40–60% while keeping loads. The sourced principles are in
// SCIENCE_BASIS below and rendered in the Program tab.
//
// Program versions (2026-12-06, user direction: "Keep it all
// versioned. So we can easily go back if necessary"): Version 1 is
// the day design below exactly as it stood before the comprehensive
// full-body research was applied. Version 2 layers the research
// design on top of it (see applyResearchV2): the per-day arm
// finisher, side delts, standing calf raise, wrist extensors, grip
// hold, tempo squat, and ski-first timing rules. The selected
// version is stored server-side; switching never touches logged
// sessions, set logs, check rows, swaps, or adhoc entries. Existing
// slot and check IDs keep their meaning in both versions; Version 2
// only adds new IDs for genuinely new slots.
//
// Block-size fix, 2026-12-03 (user direction): one plyo drill per block,
// never a stack — the drill rotates by week and Monday/Friday never
// repeat one in the same week (see plyoSet/monPlyoSet). The knee items
// left the superset blocks for their own labelled block right after
// Block A (see withKneeBlock), and capSupersetBlocks plus the App.tsx
// render cap enforce the hard rule: no superset block renders more
// than 4 rows. This supersedes the fold-in note below where they
// conflict (plyo still rides at the head of Block A, one drill only).

export interface Alternative {
  name: string;
  prescription: string;
}

export interface Slot {
  id: string;
  name: string;
  prescription: string;
  note?: string;
  locked?: boolean;
  kind?: "strength" | "run";
  alternatives?: Alternative[];
}

export interface SupersetBlock {
  id: string;
  title: string;
  kind: "superset";
  rounds: number;
  restNote: string;
  slots: Slot[];
  // Checklist moves rendered after the superset slots inside the same
  // section card. The program no longer populates this (the knee moves
  // that rode here until 2026-12-03 now sit in their own block after
  // Block A — see withKneeBlock); the field stays so the render cap in
  // App.tsx still counts any tail a future change adds.
  tailItems?: Slot[];
  // The ONE plyo drill for this block (Monday and Friday Block A),
  // rendered ahead of the superset slots, done first: power work before
  // the main lift. Exactly one item, rotating by week — see plyoSet.
  // Same check IDs as the old standalone plyo block, so stored check
  // rows still map. headNote carries the plyo note.
  headItems?: Slot[];
  headNote?: string;
}

export interface ChecklistBlock {
  id: string;
  title: string;
  kind: "checklist";
  note?: string;
  items: Slot[];
}

export type Block = SupersetBlock | ChecklistBlock;

export interface DayPlan {
  dayIndex: number; // 0 = Monday
  short: string;
  title: string;
  focus: string;
  blocks: Block[];
  // One plain-language line: why this day looks the way it does this
  // week — the phase, the anchor, and what the day is for. Rendered
  // at the top of the day sheet (App.tsx). No jargon: a training
  // reason a person can read in five seconds and trust.
  why?: string;
}

export interface Phase {
  name: string;
  weeks: string;
  guidance: string;
}

export type BlockLength = 12 | 16 | 20;

export type ProgramVersion = 1 | 2;

export const PROGRAM_VERSIONS: {
  version: ProgramVersion;
  label: string;
  detail: string;
}[] = [
  {
    version: 2,
    label: "Version 2 · Research design",
    detail:
      "Arm finisher every strength day, side delts, calves, wrist extensors, tempo squat, and ski-first timing. This is the current design.",
  },
  {
    version: 1,
    label: "Version 1 · Previous design",
    detail:
      "The day design before the research was applied: one direct arm slot per strength day. Kept whole, so you can go back any time.",
  },
];

export function phaseForWeek(
  week: number,
  cycle = 1,
  blockLength: BlockLength = 12,
): Phase {
  if (week <= 3)
    return cycle <= 1
      ? {
          name: "Rebuild",
          weeks: "Weeks 1–3",
          guidance:
            "Back from a break, and ski season is already here. Rounds step up each week: about half of full volume in Week 1, two-thirds in Week 2, four-fifths in Week 3. Anchors at RPE 6–7, 2–3 reps in the tank. Two knee moves a day, no conditioning after the runs, plyo on Friday only for two weeks. The sheet opens on the Short version. Ski readiness comes first: leg strength, single-leg control, and tendon holds build while the volume is still low. No heavy legs within 48 hours before skiing, or 72 hours after a multi-day trip. Week 4 is a deload.",
        }
      : {
          name: "Base",
          weeks: "Weeks 1–3",
          guidance:
            "A new block, not a restart. Full volume from Week 1, anchors at RPE 7–8, heavier than last block where the reps allow. The long run starts from the base you kept, not from zero. Week 4 is a deload.",
        };
  if (week >= blockLength - 3)
    return {
      name: "Peak & Test",
      weeks: `Weeks ${blockLength - 3}–${blockLength}`,
      guidance: `The goal window of the block. Strength holds at Build volume with heavier anchor reps (RPE 8). The 10K test is Week ${blockLength - 2} (Tuesday); Thursday of test week is easy. Weeks ${blockLength - 1}–${blockLength} taper: less volume, same intensity. Week ${blockLength} is a transition into the next block, not a finish line.`,
    };
  return {
    name: "Build",
    weeks: `Weeks 4–${blockLength - 4}`,
    guidance:
      "Block A goes to 4 sets. Main lifts: 5–8 reps. Top the range with a rep to spare, add weight next time (2.5 kg upper, 5 kg lower). VO2 work on Thursdays. Every fourth week is a deload: half the volume, same loads. Ski strength stays in every week; the 10K build and climbing pull/grip work progress behind it. Ski weeks: leg volume about half of Build, intensity held, no heavy legs within 48 hours before skiing or 72 hours after a multi-day trip. Arms can still progress.",
  };
}

export function isDeloadWeek(week: number, blockLength: BlockLength = 12): boolean {
  return week % 4 === 0 && week <= blockLength - 4;
}

export interface GoalMilestone {
  when: string;
  title: string;
  detail: string;
}

// Goal order (user direction, 2026-12-06): ski readiness is the
// short-term goal, because it is already ski season. The 10K and
// climbing strength are longer-term: they progress through the block
// and are tested late in it, then carry into the next block. A block
// can run 12, 16, or 20 weeks; the milestones move with the length,
// and the program itself has no end date.
export function goalMilestones(blockLength: BlockLength): GoalMilestone[] {
  return [
    {
      when: "Weeks 1–4 · now",
      title: "Ski readiness first",
      detail:
        "Short-term goal. Single-leg strength, descent control, adductors, calves, and tendon holds every strength day, at Rebuild volume so ski days still feel good. Heavy ski weeks: leg volume about half of Build, intensity held, 2 strength days, runs easy. No heavy legs within 48 hours before skiing, or 72 hours after a multi-day trip.",
    },
    {
      when: "Week 4",
      title: "First check: ski legs",
      detail:
        "Deload week. Step-downs, split squats, and calf holds should feel steadier than Week 1, and a ski day should not wreck the next two days.",
    },
    {
      when: `Weeks 5–${blockLength - 4}`,
      title: "Build: 10K base and climbing strength",
      detail:
        "Longer-term goals, progressing behind ski work. Long run builds about half a mile at a time, Thursday alternates tempo and VO2, pull-ups and dead hangs build climbing pull and grip.",
    },
    {
      when: `Week ${blockLength - 2}`,
      title: "10K test",
      detail:
        "Tuesday of test week is the 10K. It is a checkpoint inside the ongoing program, not the end of it. The time sets the next block's run target.",
    },
    {
      when: `Weeks ${blockLength - 1}–${blockLength}`,
      title: "Taper, then the next block",
      detail:
        "Less volume, same intensity. Then the next 12, 16, or 20-week block starts at Base volume with heavier loads. Climbing strength keeps building there; hangboard work stays easy and only alongside regular climbing.",
    },
  ];
}

// Long-run build: about half a mile at a time, never a big jump, with
// cutbacks in the deload weeks (4 and 8) and a taper after the Week 10
// test. The old "+10% a week" framing was dropped in the 2026-12-02
// rework: the 10% rule has no evidence behind it (Damsted 2018 review;
// GRONORUN found 10% and 24% builds injured runners at the same rate).
// The guardrail that holds up is small absolute steps and no spikes.
// The Week 9 → test jump used to be 5 → 6.2 mi (+24%): a test should
// not be a spike. Week 8's cutback is now 4.0 (not 3.5) and Week 9 is
// 5.5, so the test is +13% — a one-off checkpoint, not a training jump.
const TUE_MILES = [2, 2.5, 3, 2.5, 3.5, 4, 4.5, 4, 5.5, 6.2, 4.5, 5];

// Long-run distance for any block length and any block number. The
// first 12-week block keeps its exact build above. Longer blocks keep
// building about half a mile at a time with deload cutbacks until the
// 10K test in Week blockLength-2; later blocks start from the base
// already built (4 miles) instead of resetting to 2.
function tueMilesFor(week: number, cycle: number, blockLength: BlockLength): number {
  if (cycle <= 1 && blockLength === 12) return TUE_MILES[week - 1] ?? 3;
  const testWeek = blockLength - 2;
  if (week === testWeek) return 6.2;
  if (week > testWeek) return week === blockLength ? 5 : 4.5;
  const start = cycle <= 1 ? 2 : 4;
  let base = start;
  let miles = start;
  for (let w = 2; w <= week; w++) {
    if (isDeloadWeek(w, blockLength)) {
      miles = Math.max(start, base - 1);
    } else {
      base = Math.min(6, base + 0.5);
      miles = base;
    }
  }
  return Math.round(miles * 10) / 10;
}

interface ThuRun {
  name: string;
  prescription: string;
  note?: string;
}

// Thursday quality work for any block length: easy with strides while
// the base builds, hill sprints in Week 3, then tempo and VO2 work
// alternating, easy in deload, test, and taper weeks.
function thuRunFor(week: number, blockLength: BlockLength): ThuRun {
  const testWeek = blockLength - 2;
  if (week === blockLength)
    return { name: "Easy Shakeout Run", prescription: "30 min easy, then 4 × 20-sec strides", note: "Ski-ready. Easy aerobic work only. The next block starts next week." };
  if (week === testWeek)
    return { name: "Easy Run + Strides", prescription: "20 min easy, then 4 × 20-sec strides", note: "10K test week. Tuesday was the test. This stays easy: no hard session in test week." };
  if (week > testWeek)
    return { name: "Easy Run + Strides", prescription: "20 min easy, then 4 × 20-sec strides", note: "Taper. Keep it light." };
  if (isDeloadWeek(week, blockLength))
    return { name: "Easy Run + Strides", prescription: "25 min easy, then 4 × 20-sec strides", note: "Deload week. No VO2 work. Easy only, so the strength deload actually deloads." };
  if (week <= 2)
    return { name: "Easy Run + Strides", prescription: "20–25 min easy, then 4 × 20-sec strides", note: "All conversational pace." };
  if (week === 3)
    return { name: "Easy Run + Strides + Hill Sprints", prescription: "25 min easy, then 4 × 20-sec strides, then 4 × 8-sec hill sprints with a full walk back down", note: "Hill sprints start Week 3. Short and steep, full recovery. Stop if the reps slow down." };
  // Quality weeks from Week 5: tempo, VO2, VO2, tempo, ... A 10K is
  // raced at about 90% of VO2max, so threshold work matters as much
  // as intervals.
  const qualityIndex = [5, 6, 7, 9, 10, 11, 13, 14, 15, 17].filter((w) => w < week && !isDeloadWeek(w, blockLength)).length;
  if (qualityIndex % 3 === 0)
    return { name: "Tempo Run", prescription: week >= 9 ? "25 min at comfortably hard threshold pace" : "20 min at comfortably hard threshold pace", note: "Quality weeks alternate VO2 intervals and tempo. A 10K is raced at about 90% of VO2max, so threshold work matters as much as intervals." };
  return qualityIndex % 3 === 1
    ? { name: "VO2 Intervals", prescription: "5 × 800 m at ~5K pace / 2 min easy jog" }
    : { name: "VO2 Intervals", prescription: "4 × 4 min hard / 2 min easy jog" };
}

const RUN_ALTS: Alternative[] = [
  { name: "Treadmill Run", prescription: "Same duration / distance, flat" },
  { name: "Flat Trail Run", prescription: "Same duration / distance, no steep descents" },
  { name: "Bike — Zone 2 Swap", prescription: "Same duration, conversational (low-impact swap)" },
  { name: "Elliptical — Zone 2", prescription: "Same duration, conversational" },
  { name: "Incline Treadmill Walk", prescription: "Same duration at 10–12% grade (low-impact swap)" },
  { name: "Easy Row — Zone 2", prescription: "Same duration, conversational" },
  { name: "Downhill Repeats — Gentle Grade", prescription: "Short, controlled downhill repeats on a gentle grade. Weeks 5+ only. Eccentric tolerance for hiking descents." },
];

const THU_ALTS: Alternative[] = [
  { name: "Treadmill Session", prescription: "Same session, flat" },
  { name: "Track Session", prescription: "Same session on the track" },
  { name: "Bike Intervals", prescription: "Same hard / easy structure on the bike (low-impact swap, less interference with lifting)" },
  { name: "Rower Intervals", prescription: "Same hard / easy structure, hard on the work reps" },
  { name: "Ski-Erg Intervals", prescription: "Same hard / easy structure, hard on the work reps" },
];

// The rotating extra is also where most of the isometric tendon work
// lives: wall sits, Spanish squat holds, split squat holds, and calf raise
// holds load the patellar and Achilles tendons inside the day finisher —
// tendon strength is folded into the session, never a block of its own.
//
// Evidence check on the user's old holds (researched 2026-11-25):
// - Lunge hold: NOT a separate slot. At front thigh ~parallel / back knee
//   hovering it is the same bottom position as the split squat hold —
//   same muscles, same joint angles. It is merged into that hold's name
//   instead of double-counting one angle (isometric gains are
//   angle-specific, so a duplicate adds volume, not a new stimulus).
// - Ham hold: the generic bent-knee floor bridge hold is NOT kept — it
//   is best established as a test, has the lowest biceps femoris
//   selectivity, and no training trial in healthy athletes. Only the
//   redefined single-leg long-lever version is kept: heel far, knee
//   15–30°, hips extended — a low-fatigue complement to RDLs and
//   Nordics (which stay primary), never a replacement for them, and
//   with no evidence it improves hamstring flexibility.
const KNEE_BONUS: Slot[] = [
  { id: "knee-bonus", name: "Wall sit", prescription: "2 × 45 sec", note: "Isometric tendon hold for quads and patellar tendon. Build toward 90 seconds." },
  { id: "knee-bonus", name: "Terminal knee extensions (band)", prescription: "2 × 12 / side" },
  { id: "knee-bonus", name: "Single-leg balance", prescription: "2 × 30 sec / side" },
  { id: "knee-bonus", name: "Spanish squat hold", prescription: "2 × 30 sec", note: "Isometric tendon hold. Quads loaded, knees calm." },
  { id: "knee-bonus", name: "Split squat hold (lunge hold)", prescription: "2 × 30 sec / side", note: "Isometric tendon hold. Bottom position, front leg loaded. Add load or a deeper angle to progress." },
  { id: "knee-bonus", name: "Single-leg calf raise hold", prescription: "2 × 30 sec / side", note: "Isometric tendon hold. Achilles loading at the top of the raise." },
  { id: "knee-bonus", name: "Single-leg long-lever bridge hold", prescription: "3 × 20–30 sec / side", note: "Heel far, knee nearly straight (15–30°), hips up. Add a plate when 30 seconds is easy." },
  { id: "knee-bonus", name: "Side-lying hip abduction", prescription: "2 × 15 / side", note: "Glute-med endurance for single-leg and ski control. Slow, pelvis stacked." },
  { id: "knee-bonus", name: "Ski tuck hold", prescription: "2 × 30 sec", note: "Isometric hold in a ski tuck: quarter squat, shins angled forward, back flat. Builds the stance you hold on a descent." },
];

// Wednesday's descent slot: see the variation note inside kneeItems.
// The name matches the existing VIDEOS / HOW_TO entries for the move
// exactly, so the tail gets its video and form cues with no new wiring.
const WED_DESCENT_SLOT: Slot = {
  id: "knee-deficit-lunge",
  name: "Deficit Reverse Lunge",
  prescription: "3 × 8 / side, 3 sec down",
  note: "Descent control: step back off a small plate into a deep lunge and brake the whole way down. Dumbbells at your sides once every rep is clean.",
  alternatives: [
    { name: "Reverse Lunge — Slow Lower", prescription: "3 × 8 / side, 3 sec down" },
    { name: "Skater Squat", prescription: "2 × 6 / side" },
  ],
};

function kneeItems(dayIndex: number, week: number, rebuild = week <= 3): Slot[] {
  // Trimmed to the essentials so the day fits ~90 minutes: ankle mobility and
  // tibialis work live in the warm-ups, Wednesday's Block B, and the rest-day
  // sheet instead of repeating here. They sit in their own labelled block
  // right after Block A (see withKneeBlock) — until 2026-12-03 they rode
  // inside the superset blocks as tails, which stacked Block A to 7 rows.
  // Rework note (2026-12-02): the first two items used to open the session
  // inside the warm-up as a loaded "primer" (2 sets of step-downs and split
  // squats before the anchor). That pre-fatigued the main lift, against
  // NSCA exercise order (power, main lift, then assistance). The warm-up is
  // mobility only now; every knee item sits after Block A.
  // Every item carries alternatives: the easy option is Swap, never Skip.
  const base: Slot[] = [
    { id: "knee-stepdown", name: "Slow eccentric step-downs", prescription: "3 × 8 / side, 3 sec down", note: "Step back up with the other leg.", alternatives: [{ name: "Lateral step-downs", prescription: "2 × 8 / side" }, { name: "Decline single-leg squat", prescription: "2 × 8 / side" }] },
    { id: "knee-split", name: "Split squat — slow lower", prescription: "3 × 8 / side", alternatives: [{ name: "Bulgarian split squat", prescription: "3 × 8 / side" }, { name: "Reverse lunge", prescription: "3 × 8 / side" }] },
    { id: "knee-lat-stepdown", name: "Lateral step-downs", prescription: "2 × 8 / side", note: "The ski / side-to-side control piece.", alternatives: [{ name: "Slow eccentric step-downs", prescription: "3 × 8 / side, 3 sec down" }, { name: "Cossack squat", prescription: "2 × 6 / side" }] },
    { id: "knee-copenhagen", name: "Copenhagen plank / side plank leg lift", prescription: "2 × 20–30 sec / side", note: "Hip control so the knee tracks straight.", alternatives: [{ name: "Side plank", prescription: "2 × 30 sec / side" }, { name: "Side-lying hip abduction", prescription: "2 × 15 / side" }] },
    { id: "knee-calf", name: "Slow calf raises", prescription: "2 × 12, 2-sec hold at top", note: "The top hold is Achilles tendon loading. Steady, no bouncing.", alternatives: [{ name: "Single-leg calf raise", prescription: "2 × 10 / side" }, { name: "Bent-knee calf raise", prescription: "2 × 12" }] },
  ];
  // Wednesday variation (2026-12-02): Monday already carries the slow
  // eccentric step-down as a full Block A slot, so dealing Wednesday the
  // same move as a tail was a straight repeat — same pattern, same
  // tempo, nothing distinguishing the two doses. Wednesday's place in
  // the pool becomes the deficit reverse lunge instead: the same job
  // (single-leg eccentric braking for hiking descents and ski turns) in
  // a different pattern — stepping back off a plate into a deep, loaded
  // lunge instead of tapping down off a step. Monday keeps the step-down
  // as its main slot and Friday keeps it as a tail; only Wednesday's
  // copy changes. Same dose (3 × 8 / side), so weekly set counts and
  // the Rebuild ramp are untouched.
  const pool =
    dayIndex === 2
      ? base.map((i) => (i.id === "knee-stepdown" ? WED_DESCENT_SLOT : i))
      : base;
  // Drop items already covered inside that day's main blocks.
  const covered: Record<number, string[]> = {
    0: ["knee-stepdown"], // Mon Block A has step-downs
    2: ["knee-copenhagen"], // Wed Block B
    4: ["knee-calf"], // Fri Block B
  };
  const drop = new Set(covered[dayIndex] ?? []);
  const bonus = KNEE_BONUS[(week - 1) % KNEE_BONUS.length];
  const bonusWithAlts: Slot | undefined = bonus
    ? {
        ...bonus,
        alternatives: [
          { name: "Wall sit", prescription: "2 × 45 sec" },
          { name: "Spanish squat hold", prescription: "2 × 30 sec" },
          { name: "Single-leg balance", prescription: "2 × 30 sec / side" },
        ],
      }
    : undefined;
  const all = [
    ...pool.filter((i) => !drop.has(i.id)),
    ...(bonusWithAlts ? [bonusWithAlts] : []),
  ];
  if (rebuild) {
    // Rebuild: two knee items a day, not five. The day's first strength
    // item plus the rotating bonus hold (the tendon/balance piece).
    // The knee work is scaled, not dropped; the full set returns in
    // Build. Items left out simply do not render those weeks — the
    // same pattern as the retired warm-up primer check rows.
    const first = all[0];
    return [first, bonusWithAlts].filter((x): x is Slot => x !== undefined);
  }
  return all;
}

// The plyo drill: exactly ONE drill per block (user direction,
// 2026-12-03, after a day stacked three drills plus lifts plus a knee
// tail into a 7-row "superset"). The drill rides at the head of Block A
// as its single headItem, done first in that block, and rotates by week
// so the drills spread across days and weeks instead of piling into one
// session: Monday and Friday never carry the same drill in the same
// week (their pools are offset). Item IDs are unchanged from the
// multi-drill era, so stored check rows still map.
interface PlyoSet {
  items: Slot[];
  note: string;
}

const PLYO_POGO: Slot = { id: "plyo-pogo", name: "Pogo hops", prescription: "2 × 10", note: "Builds Achilles stiffness." };
const PLYO_STICK: Slot = { id: "plyo-stick", name: "Landing sticks", prescription: "2 × 6" };
const PLYO_STEPOFF: Slot = { id: "plyo-stepoff", name: "Low box step-off & stick", prescription: "2 × 6" };
const PLYO_BOX: Slot = { id: "plyo-box", name: "Box Jump — Step Down", prescription: "3 × 5", note: "Jump up, stand tall, always step down. Never jump down. Low box, soft landing." };
const PLYO_CMJ: Slot = { id: "plyo-cmj", name: "Countermovement jump", prescription: "3 × 5" };
const PLYO_BOUND: Slot = { id: "plyo-bound", name: "Lateral bound", prescription: "3 × 5 / side" };

function plyoExtra(week: number): Slot {
  // Rotates by which build week reaches the extra slot, so all three
  // drills actually occur inside a block. The old week % 3 pick made
  // ski hops unreachable: the weeks that selected the extra slot
  // never lined up with the weeks that selected ski hops.
  const extras: Slot[] = [
    { id: "plyo-ski", name: "Ski hops", prescription: "3 × 20 sec", note: "Feet together, side to side over a line. Quick off the ground, landings quiet. The rhythm of linked ski turns." },
    { id: "plyo-hop", name: "Single-leg hop to stick", prescription: "3 × 5 / side" },
    { id: "plyo-medball", name: "Med-Ball Chest Pass", prescription: "3 × 6", note: "Throw hard into a wall, catch, reset." },
  ];
  const picked = extras[Math.floor((week - 1) / 5) % extras.length];
  if (picked === undefined) throw new Error("Plyo extra pool is empty");
  return picked;
}

function pickOne(pool: Slot[], week: number): Slot {
  const item = pool[(week - 1) % pool.length];
  if (item === undefined) throw new Error("Plyo pool is empty");
  return item;
}

// Friday's drill.
function plyoSet(week: number, blockLength: BlockLength = 12, cycle = 1): PlyoSet {
  const lowDose = (cycle <= 1 && week <= 3) || isDeloadWeek(week, blockLength) || week >= blockLength - 3;
  if (lowDose)
    return {
      note: isDeloadWeek(week, blockLength)
        ? "Plyo first, one drill. Landing quality only."
        : "Plyo first, one drill. Landings quiet.",
      items: [pickOne([PLYO_POGO, PLYO_STICK, PLYO_STEPOFF], week)],
    };
  if (week < blockLength - 3)
    return {
      note: "Plyo first, one drill. No depth jumps. Landings quiet.",
      items: [pickOne([PLYO_POGO, PLYO_BOX, PLYO_CMJ, PLYO_BOUND, plyoExtra(week)], week)],
    };
  return {
    note: "Plyo first, one drill. Keep it sharp, not heavy.",
    items: [pickOne([PLYO_POGO, PLYO_BOX, PLYO_CMJ], week)],
  };
}

// Monday's drill: the second plyo day of the week (Mon + Fri are 4 days
// apart). Added in the 2026-12-02 rework — plyo used to be Friday-only.
// The pool order is offset from Friday's so the two days never repeat a
// drill in the same week. Rebuild exception (2026-12-02 scaling):
// Weeks 1–2 are Friday-only — getWeekPlan does not include this drill
// until Week 3.
function monPlyoSet(week: number, blockLength: BlockLength = 12, cycle = 1): PlyoSet {
  const lowDose = (cycle <= 1 && week <= 3) || isDeloadWeek(week, blockLength) || week >= blockLength - 3;
  if (lowDose)
    return {
      note: "Plyo first, one drill. Second plyo day, small dose.",
      items: [pickOne([PLYO_STEPOFF, PLYO_POGO, PLYO_STICK], week)],
    };
  if (week < blockLength - 3)
    return {
      note: "Plyo first, one drill. Fresh only: stop when landings get loud.",
      items: [pickOne([PLYO_BOUND, plyoExtra(week), PLYO_POGO, PLYO_BOX, PLYO_CMJ], week)],
    };
  return {
    note: "Plyo first, one drill. Second plyo day, small dose.",
    items: [pickOne([PLYO_BOX, PLYO_CMJ, PLYO_POGO], week)],
  };
}

// ---------- weekly variety: rotating mobility, core, conditioning ----------
// The skeleton never changes, but the small stuff rotates every week so no
// two weeks feel identical: the mobility drill set cycles through 3
// variants, the core pairing and the conditioning modality cycle through 4,
// the finisher gets a rotating knee bonus drill, and Friday's last plyo drill
// alternates. The rotation is driven by the week number — nothing to set up.

interface SimpleItem {
  name: string;
  prescription: string;
  note?: string;
}

interface CondOption {
  name: string;
  full: string;
  deload: string;
}

function rot<T>(pool: readonly T[], week: number): T {
  const item = pool[(week - 1) % pool.length];
  if (item === undefined) throw new Error("Rotation pool is empty");
  return item;
}

// Warm-up stretches (user spec, 2026-12-06): the warm-up is dynamic
// stretches aimed at the muscle groups worked that day, staple lift
// first; static stretches are the cool-down at the end (see
// DAY_STRETCHES). Press Day warms chest/shoulders/triceps for the
// bench, Squat Day quads/glutes/hips for the front/Zercher squat,
// Deadlift Day hamstrings/glutes/back for the conventional deadlift,
// run days calves/hip flexors/quads. Extra mobility is fine, but
// every variant covers the staple's muscles.
const PRESS_WARMUP: SimpleItem[][] = [
  [
    { name: "Lying Y stretch", prescription: "2 × 6 slow reaches", note: "Chest and shoulder opener for pressing." },
    { name: "Arm swings", prescription: "2 × 10", note: "Dynamic chest opener — swing across, then open wide." },
    { name: "Scap push-ups", prescription: "2 × 10" },
    { name: "Shoulder CARs", prescription: "2 × 4 / side" },
    // No static hold here: the warm-up is dynamic by rule (see the
    // note on mobilityBlock) — the overhead triceps stretch used to
    // sit in this variant, contradicting the block's own copy. Static
    // triceps work belongs in the cool-down, where it already lives.
    { name: "Wall slides", prescription: "2 × 8" },
  ],
  [
    { name: "Lying Y stretch", prescription: "2 × 6 slow reaches", note: "Chest and shoulder opener for pressing." },
    { name: "Arm swings", prescription: "2 × 10", note: "Dynamic chest opener — swing across, then open wide." },
    { name: "Wall slides", prescription: "2 × 8" },
    { name: "Book openers", prescription: "2 × 6 / side" },
  ],
  [
    { name: "Lying Y stretch", prescription: "2 × 6 slow reaches", note: "Chest and shoulder opener for pressing." },
    { name: "Arm swings", prescription: "2 × 10", note: "Dynamic chest opener — swing across, then open wide." },
    { name: "Quadruped thoracic rotations", prescription: "2 × 8 / side" },
    { name: "Scap push-ups", prescription: "2 × 10" },
  ],
];

const SQUAT_WARMUP: SimpleItem[][] = [
  [
    { name: "90/90 hip switches", prescription: "2 × 6 / side" },
    { name: "Goblet squat pry", prescription: "2 × 5" },
    { name: "Knee-over-toe ankle rocks", prescription: "2 × 8 / side" },
  ],
  [
    { name: "World's greatest stretch", prescription: "2 × 4 / side" },
    { name: "Cossack squat rocks", prescription: "2 × 6 / side" },
    { name: "Hip airplane (supported)", prescription: "2 × 5 / side" },
    { name: "Knee-over-toe ankle rocks", prescription: "2 × 8 / side" },
    { name: "Leg swings front-to-back", prescription: "1 × 10 / side" },
  ],
  [
    { name: "Deep squat hold", prescription: "2 × 30 sec" },
    { name: "90/90 lift-offs", prescription: "2 × 6 / side" },
    { name: "Single-leg balance reach", prescription: "2 × 6 / side" },
    { name: "Knee-over-toe ankle rocks", prescription: "2 × 8 / side" },
    { name: "Leg swings front-to-back", prescription: "1 × 10 / side" },
  ],
];

const DEADLIFT_WARMUP: SimpleItem[][] = [
  [
    { name: "World's greatest stretch", prescription: "2 × 4 / side" },
    { name: "Squat-to-stand", prescription: "2 × 6" },
    { name: "Inchworm to plank", prescription: "2 × 5" },
    { name: "Leg swings front-to-back", prescription: "1 × 10 / side" },
    { name: "Cat-cow", prescription: "2 × 8" },
  ],
  [
    { name: "Elephant walk", prescription: "1 × 8 / side" },
    { name: "90/90 hip switches", prescription: "2 × 6 / side" },
    { name: "Thoracic windmill", prescription: "2 × 5 / side" },
    { name: "Leg swings front-to-back", prescription: "1 × 10 / side" },
    { name: "Cat-cow", prescription: "2 × 8" },
  ],
  [
    { name: "Squat-to-stand", prescription: "2 × 6" },
    { name: "Half-kneeling windmill", prescription: "2 × 5 / side" },
    { name: "Bear crawl", prescription: "2 × 10 m" },
    { name: "Leg swings front-to-back", prescription: "1 × 10 / side" },
    { name: "Cat-cow", prescription: "2 × 8" },
  ],
];

const RUN_MOB: SimpleItem[][] = [
  [
    { name: "Leg swings front-to-back", prescription: "1 × 12 / side" },
    { name: "Leg swings side-to-side", prescription: "1 × 12 / side" },
    { name: "Ankle rocks", prescription: "1 × 10 / side" },
    { name: "Walking lunge with rotation", prescription: "1 × 6 / side" },
  ],
  [
    { name: "Leg swings front-to-back", prescription: "1 × 12 / side" },
    { name: "Gate openers / closers", prescription: "1 × 8 / side" },
    { name: "High knees (easy)", prescription: "2 × 15 m" },
    { name: "Butt kicks", prescription: "2 × 15 m" },
    { name: "Slow calf raises", prescription: "1 × 12" },
  ],
  [
    { name: "Leg swings front-to-back", prescription: "1 × 12 / side" },
    { name: "Walking lunge with rotation", prescription: "1 × 6 / side" },
    { name: "Single-leg balance reach", prescription: "1 × 6 / side" },
    { name: "Deep squat hold", prescription: "1 × 30 sec" },
    { name: "Light pogo hops", prescription: "1 × 10" },
  ],
];

// Items only — they sit in the day's closing stretch block (see
// stretchBlock), they are not a block of their own. Keep every stretch to
// a comfortable pull in the
// hamstrings, never a forced pull in the back. Every item carries
// alternatives: Swap, never Skip.
const HAM_ALTS: Record<string, Alternative[]> = {
  "Elephant walk": [
    { name: "Standing forward fold", prescription: "30–40 sec" },
    { name: "Bodyweight good morning", prescription: "2 × 8" },
  ],
  "Strap hamstring stretch": [
    { name: "Wall hamstring stretch", prescription: "30–40 sec / side" },
    { name: "Seated forward fold", prescription: "30–40 sec" },
  ],
  "Jefferson curl — light": [
    { name: "Cat-cow", prescription: "2 × 8" },
    { name: "Prone press-up", prescription: "2 × 8" },
  ],
  "Cat-cow": [
    { name: "Child's pose — side reach", prescription: "30–40 sec / side" },
    { name: "Prone press-up", prescription: "2 × 8" },
  ],
  "Standing forward fold": [
    { name: "Elephant walk", prescription: "2 × 8 / side" },
    { name: "Seated forward fold", prescription: "30–40 sec" },
  ],
  "Half-kneeling hamstring stretch": [
    { name: "Strap hamstring stretch", prescription: "30–40 sec / side" },
    { name: "Wall hamstring stretch", prescription: "30–40 sec / side" },
  ],
  "Bodyweight good morning": [
    { name: "Elephant walk", prescription: "2 × 8 / side" },
    { name: "Single-leg RDL reach (bodyweight)", prescription: "2 × 6 / side" },
  ],
  "Child's pose — side reach": [
    { name: "Cat-cow", prescription: "2 × 8" },
    { name: "Seated forward fold", prescription: "30–40 sec" },
  ],
  "Wall hamstring stretch": [
    { name: "Strap hamstring stretch", prescription: "30–40 sec / side" },
    { name: "Half-kneeling hamstring stretch", prescription: "30–40 sec / side" },
  ],
  "Single-leg RDL reach (bodyweight)": [
    { name: "Bodyweight good morning", prescription: "2 × 8" },
    { name: "Elephant walk", prescription: "2 × 8 / side" },
  ],
  "Seated forward fold": [
    { name: "Standing forward fold", prescription: "30–40 sec" },
    { name: "Strap hamstring stretch", prescription: "30–40 sec / side" },
  ],
  "Prone press-up": [
    { name: "Cat-cow", prescription: "2 × 8" },
    { name: "Child's pose — side reach", prescription: "30–40 sec / side" },
  ],
};

// Warm-up items carry swaps like every other exercise: alternatives
// come from the same day's warm-up pool, so a swap stays targeted at
// the same muscle groups.
function warmupAlternatives(pool: SimpleItem[][], ownName: string) {
  const unique = pool
    .flat()
    .filter((it, i, all) => all.findIndex((o) => o.name === it.name) === i);
  const start = unique.findIndex((it) => it.name === ownName);
  return [1, 2, 3]
    .map((offset) => unique[(start + offset) % unique.length])
    .filter((it): it is SimpleItem => !!it && it.name !== ownName)
    .map((it) => ({ name: it.name, prescription: it.prescription }));
}

function mobilityBlock(dayIndex: number, week: number): ChecklistBlock {
  const pools: Record<number, SimpleItem[][]> = {
    0: PRESS_WARMUP,
    2: SQUAT_WARMUP,
    4: DEADLIFT_WARMUP,
  };
  const title =
    dayIndex === 0
      ? "Warm-Up: Chest/Shoulders"
      : dayIndex === 2
        ? "Warm-Up: Quads/Glutes"
        : "Warm-Up: Hamstrings/Glutes";
  const staple =
    dayIndex === 0
      ? "the bench — chest, shoulders and triceps"
      : dayIndex === 2
        ? "the squat — quads, glutes and hips"
        : "the deadlift — hamstrings, glutes and back";
  return {
    id: "mobility",
    title,
    kind: "checklist",
    note: `About 5–6 minutes. Dynamic stretches to warm up ${staple}. Static holds wait for the cool-down.`,
    items: rot(pools[dayIndex] ?? PRESS_WARMUP, week).map((it, i) => ({
      id: `mob-${i + 1}`,
      ...it,
      alternatives: warmupAlternatives(pools[dayIndex] ?? PRESS_WARMUP, it.name),
    })),
  };
}

function runMobilityBlock(week: number): ChecklistBlock {
  return {
    id: "mobility",
    title: "Pre-Run Warm-Up Stretches",
    kind: "checklist",
    note: "About 5–6 minutes. Calves, hip flexors and quads first; ends with a hamstring and balance primer. Static holds wait for the cool-down.",
    items: [
      ...rot(RUN_MOB, week).map((it, i) => ({
        id: `mob-${i + 1}`,
        ...it,
        alternatives: warmupAlternatives(RUN_MOB, it.name),
      })),
      {
        id: "run-primer",
        name: "Single-Leg RDL Reach (Bodyweight)",
        prescription: "2 × 6 / side",
        note: "Hamstring and balance primer.",
        alternatives: [{ name: "Nordic Curl (Assisted)", prescription: "2 × 5, slow lower" }],
      },
    ],
  };
}

type CorePair = [SimpleItem, SimpleItem];

const MON_CORE: CorePair[] = [
  [{ name: "Dead bug", prescription: "3 × 10 / side" }, { name: "Side plank", prescription: "3 × 30 sec / side" }],
  [{ name: "Bird dog", prescription: "3 × 8 / side" }, { name: "Pallof press", prescription: "3 × 10 / side" }],
  [{ name: "Plank shoulder taps", prescription: "3 × 10 / side" }, { name: "Side plank", prescription: "3 × 30 sec / side" }],
  [{ name: "McGill curl-up", prescription: "3 × 8 / side" }, { name: "Dead bug", prescription: "3 × 10 / side" }],
];

const TUE_CORE: CorePair[] = [
  [{ name: "Dead bug", prescription: "3 × 10 / side" }, { name: "Side plank", prescription: "3 × 30 sec / side" }],
  [{ name: "Pallof press", prescription: "3 × 10 / side" }, { name: "Hollow hold", prescription: "3 × 20 sec" }],
  [{ name: "Bird dog", prescription: "3 × 8 / side" }, { name: "Front plank", prescription: "3 × 30 sec" }],
  [{ name: "Side plank", prescription: "3 × 30 sec / side" }, { name: "McGill curl-up", prescription: "3 × 8 / side" }],
];

const WED_CORE: CorePair[] = [
  [{ name: "Turkish Get-Up", prescription: "3 × 3 / side" }, { name: "Farmer carry", prescription: "3 × 40 m" }],
  [{ name: "Pallof press", prescription: "3 × 10 / side" }, { name: "Farmer carry", prescription: "3 × 40 m" }],
  [{ name: "Suitcase carry", prescription: "3 × 30 m / side" }, { name: "Dead bug", prescription: "3 × 10 / side" }],
  [{ name: "Cable chop", prescription: "3 × 10 / side" }, { name: "Side plank", prescription: "3 × 30 sec / side" }],
  [{ name: "Hollow hold", prescription: "3 × 20 sec" }, { name: "Pallof press", prescription: "3 × 10 / side" }],
];

const THU_CORE: CorePair[] = [
  [{ name: "Pallof press", prescription: "3 × 10 / side" }, { name: "Hollow hold", prescription: "3 × 20 sec" }],
  [{ name: "Dead bug", prescription: "3 × 10 / side" }, { name: "Side plank", prescription: "3 × 30 sec / side" }],
  [{ name: "Cable chop", prescription: "3 × 10 / side" }, { name: "Farmer carry", prescription: "3 × 30 m" }],
  [{ name: "Bird dog", prescription: "3 × 8 / side" }, { name: "Hollow hold", prescription: "3 × 20 sec" }],
];

const FRI_CORE: CorePair[] = [
  [{ name: "Cable chop / med-ball slam", prescription: "3 × 10 / side" }, { name: "Hollow hold", prescription: "3 × 20–30 sec" }],
  [{ name: "Pallof press", prescription: "3 × 10 / side" }, { name: "Farmer carry", prescription: "3 × 40 m" }],
  [{ name: "Dead bug", prescription: "3 × 10 / side" }, { name: "Copenhagen plank", prescription: "3 × 20 sec / side" }],
  [{ name: "Bear plank drag", prescription: "3 × 8 / side" }, { name: "Hollow hold", prescription: "3 × 20–30 sec" }],
];

function coreItems(prefix: string, pool: CorePair[], week: number): Slot[] {
  return rot(pool, week).map((it, i) => ({ id: `${prefix}-core-${i + 1}`, ...it }));
}

// The end of every training day's strength work is ONE flat block. On
// strength days it carries the day's direct arm work plus core; on run
// days, core only. The knee-strength moves sit in their own labelled
// block right after Block A (see withKneeBlock), and the day-targeted
// stretches sit directly inside the closing stretch block.
// Conditioning follows the finisher, and the post-workout stretches
// close the session, last, done while warm.
const FINISH_NOTE_STRENGTH = "Arms and core. About 7 minutes.";
const FINISH_NOTE_RUN = "Core only. About 5 minutes.";

// Direct arm work (2026-12-06, user direction after a coverage check
// found arms trained only secondarily): one small isolation slot per
// strength day, so the full-body plan covers biceps, triceps, and
// forearms directly, not just through pressing, pulling, and grip.
// Press Day gets the biceps curl, Squat Day the reverse wrist curl
// (forearm extensors; the Dead Hang in Wednesday Block C still
// returns in Week 4 for grip), Deadlift Day the triceps pushdown.
// It rides in the existing Finisher checklist rather than a superset
// block: every superset block is already at the 4-row cap in Rebuild
// (see consolidateRebuild), and the finisher keeps the arm work in
// the Short version too. Dose follows the phase scaling: 2 sets in
// Rebuild, deload, and taper weeks, 3 sets otherwise. New check IDs;
// no existing slot or check ID moved, and no back, leg, or core work
// was removed to make room.
function armItem(dayIndex: number, week: number, blockLength: BlockLength = 12, cycle = 1): Slot {
  const sets =
    (cycle <= 1 && week <= 3) || isDeloadWeek(week, blockLength) || week >= blockLength - 1 ? 2 : 3;
  if (dayIndex === 0)
    return {
      id: "mon-biceps-curl",
      name: "Dumbbell Biceps Curl",
      prescription: `${sets} × 10–12`,
      note: "Direct biceps work. Elbows pinned at your sides, no swinging, lower slowly.",
      alternatives: [
        { name: "Hammer Curl", prescription: `${sets} × 10–12` },
        { name: "Cable Curl", prescription: `${sets} × 10–12` },
      ],
    };
  if (dayIndex === 2)
    return {
      id: "wed-reverse-wrist-curl",
      name: "Reverse Wrist Curl",
      prescription: `${sets} × 12–15, slow`,
      note: "Direct forearm work for the wrist extensors, the side gripping neglects. Light and strict.",
      alternatives: [
        { name: "Wrist Curl", prescription: `${sets} × 12–15, slow` },
        { name: "Finger Extensor Band", prescription: `${sets} × 15–20` },
      ],
    };
  return {
    id: "fri-triceps-pushdown",
    name: "Cable Triceps Pushdown",
    prescription: `${sets} × 10–12`,
    note: "Direct triceps work. Elbows pinned at your sides, push to full extension, control the return.",
    alternatives: [
      { name: "Overhead Cable Triceps Extension", prescription: `${sets} × 10–12` },
      { name: "Close-Grip Push-Up", prescription: `${sets} × 12` },
    ],
  };
}

function finishBlock(prefix: string, items: Slot[], note: string): ChecklistBlock {
  return {
    id: `${prefix}-finish`,
    title: "Finisher",
    kind: "checklist",
    note,
    items,
  };
}

// Rebuild shape (user direction, 2026-12-03): in Weeks 1–3 only, the
// main workout reads as two full blocks plus core as the smaller half —
// not three strength blocks. Block C folds into Block B (and on Friday
// the overhead press moves up into Block A), keeping 3–4 superset
// exercises per block. A few Block C moves rest until Week 4 — dips and
// the dead hang on Wednesday, the band pull-apart on Friday — the same
// scale-don't-drop pattern the knee tails use in Rebuild; they return
// with the full A/B/C structure in Week 4. Slot IDs never change, so
// stored logs still map, and Weeks 4–12 are untouched. Stretches stay
// their own closing section in every week, outside this count.
const REBUILD_SHAPE: Record<number, { aExtra: string[]; bSlots: string[] }> = {
  0: { aExtra: [], bSlots: ["mon-lunge", "mon-facepull", "mon-cable-fly", "mon-feetup"] },
  2: { aExtra: [], bSlots: ["wed-bulgarian", "wed-copenhagen", "wed-tibialis", "wed-incline"] },
  4: { aExtra: ["wed-ohp"], bSlots: ["fri-rdl", "fri-cossack", "fri-calf", "fri-legcurl"] },
};

function consolidateRebuild(blocks: Block[], dayIndex: number): Block[] {
  const shape = REBUILD_SHAPE[dayIndex];
  if (!shape) return blocks;
  const supersets = blocks.filter((b): b is SupersetBlock => b.kind === "superset");
  const [a, b] = supersets;
  if (!a || !b || supersets.length < 3) return blocks;
  const byId = new Map<string, Slot>();
  for (const blk of supersets) for (const s of blk.slots) byId.set(s.id, s);
  const pick = (ids: string[]) =>
    ids.map((id) => byId.get(id)).filter((s): s is Slot => s !== undefined);
  const newA: SupersetBlock = { ...a, slots: [...a.slots, ...pick(shape.aExtra)] };
  const newB: SupersetBlock = { ...b, slots: pick(shape.bSlots) };
  let idx = 0;
  return blocks.flatMap((blk): Block[] => {
    if (blk.kind !== "superset") return [blk];
    idx += 1;
    if (idx === 1) return [newA];
    if (idx === 2) return [newB];
    return []; // Block C folds away in Rebuild; its kept moves live in A/B above.
  });
}

// The knee items sit in their own labelled checklist block directly
// after Block A (user direction, 2026-12-03). They used to ride inside
// the superset blocks as unlabelled tails, which is how Block A reached
// 7 rows: plyo drills, lifts, and a step-down tail stacked in one card
// with nothing saying where one part ended. Out here they cannot crowd
// a superset, and the step-down leads the block. The items keep their
// original IDs, so stored check rows and the session progress count are
// unchanged; only their home on the sheet moves.
const KNEE_BLOCK_PREFIX: Record<number, string> = { 0: "mon", 2: "wed", 4: "fri" };

function withKneeBlock(blocks: Block[], dayIndex: number, week: number, rebuild = week <= 3, blockLength: BlockLength = 12): Block[] {
  const items = kneeItems(dayIndex, week, rebuild);
  if (items.length === 0) return blocks;
  // Knee block cap: a deload or taper must not add work — 2 items.
  // Build weeks get 3, not 5: the block is prehab, not a second leg
  // session on a press day. Rebuild already returns 2 from kneeItems.
  const cap = rebuild ? 2 : isDeloadWeek(week, blockLength) || week >= blockLength - 1 ? 2 : 3;
  const capped = items.slice(0, cap);
  const kneeBlock: ChecklistBlock = {
    id: `${KNEE_BLOCK_PREFIX[dayIndex] ?? "day"}-knee`,
    title: "Knee & leg strength",
    kind: "checklist",
    note: "After Block A. One round of each.",
    items,
  };
  const kneeBlockCapped: ChecklistBlock = { ...kneeBlock, items: capped };
  const firstSuperset = blocks.findIndex((b) => b.kind === "superset");
  if (firstSuperset < 0) return [...blocks, kneeBlockCapped];
  return [
    ...blocks.slice(0, firstSuperset + 1),
    kneeBlockCapped,
    ...blocks.slice(firstSuperset + 1),
  ];
}

// Hard rule (user direction, 2026-12-03): a superset block never
// renders more than 4 rows — head items + slots + tail items combined.
// Enforced here at construction (overflow tails drop first, then
// overflow head items; the superset's own slots are never cut) and
// again at render in App.tsx, so no future fold-in can silently stack
// a block back up.
export const MAX_SUPERSET_ROWS = 4;

function capSupersetBlocks(blocks: Block[]): Block[] {
  return blocks.map((b) => {
    if (b.kind !== "superset") return b;
    const total = (b.headItems?.length ?? 0) + b.slots.length + (b.tailItems?.length ?? 0);
    if (total <= MAX_SUPERSET_ROWS) return b;
    let over = total - MAX_SUPERSET_ROWS;
    const tailItems = [...(b.tailItems ?? [])];
    while (over > 0 && tailItems.length > 0) {
      tailItems.pop();
      over -= 1;
    }
    const headItems = [...(b.headItems ?? [])];
    while (over > 0 && headItems.length > 0) {
      headItems.pop();
      over -= 1;
    }
    return { ...b, tailItems, headItems };
  });
}

const MON_COND: CondOption[] = [
  { name: "Kettlebell swing EMOM", full: "8 min: 10 hard-style swings at the top of each minute", deload: "4 min: 8 swings at the top of each minute" },
  { name: "Bike or rower", full: "8 min easy, then 4 × 30 sec harder / 60 sec easy", deload: "5 min easy, then 2 × 30 sec harder / 60 sec easy" },
  { name: "Assault bike", full: "10 sec hard / 50 sec easy × 8", deload: "10 sec hard / 50 sec easy × 4" },
  { name: "Sled push + carry medley", full: "Push 15 m, farmer-carry back, × 6. Light loads", deload: "Push 15 m, farmer-carry back, × 3. Light loads" },
  { name: "Incline treadmill walk", full: "8 min at 10–12% grade, steady brisk pace", deload: "5 min at 10–12% grade, steady" },
  { name: "Jump rope", full: "8 × 1 min on / 1 min easy. Low volume, quiet landings", deload: "4 × 1 min on / 1 min easy" },
];

const WED_COND: CondOption[] = [
  { name: "Sled push (light) or bike intervals", full: "30 sec on / 90 sec off × 6, easy effort", deload: "30 sec on / 90 sec off × 3" },
  { name: "Rower intervals", full: "30 sec on / 90 sec off × 6, smooth power", deload: "30 sec on / 90 sec off × 3" },
  { name: "Kettlebell swing EMOM", full: "8 min: 8 light swings at the top of each minute", deload: "4 min: 8 light swings each minute" },
  { name: "Bike sprints", full: "15 sec hard / 75 sec easy × 6", deload: "15 sec hard / 75 sec easy × 3" },
];

const FRI_COND: CondOption[] = [
  { name: "Kettlebell Carry Medley", full: "Suitcase carry 20 m / side, then 10 kettlebell deadlifts, × 4 rounds", deload: "Suitcase carry 20 m / side, then 10 kettlebell deadlifts, × 2 rounds" },
  { name: "Rower or ski-erg", full: "3 min easy / 1 min moderate, repeat for 8 min", deload: "3 min easy / 1 min moderate × 2" },
  { name: "Bike intervals", full: "1 min moderate / 1 min easy × 5", deload: "1 min moderate / 1 min easy × 3" },
  { name: "Battle ropes", full: "30 sec on / 30 sec off × 6", deload: "30 sec on / 30 sec off × 3" },
  { name: "Kettlebell swing EMOM", full: "8 min: 8 light swings at the top of each minute", deload: "4 min: 8 light swings each minute" },
];

function condBlock(
  prefix: string,
  pool: CondOption[],
  week: number,
  deload: boolean,
  note?: string,
): ChecklistBlock {
  const opt = rot(pool, week);
  return {
    id: `${prefix}-cond`,
    title: "Conditioning Finisher",
    kind: "checklist",
    ...(note ? { note } : {}),
    items: [
      {
        id: `${prefix}-cond-1`,
        name: opt.name,
        prescription: deload ? opt.deload : opt.full,
      },
    ],
  };
}

// ---------- post-workout stretches: the last thing in every session ----------
// Per the user's direction (2026-11-25): the stretches are their own
// closing block, literally last in the whole session — after conditioning,
// nothing after them but the wrap-up. They used to sit inside the
// finisher, mid-session, with conditioning after them; a stretch buried
// mid-sheet reads as filler, and the user is right that a static stretch
// should close the day, not interrupt it.
//
// The block is built to not go stale — the user gets bored of static
// content, so the SECTION moves even where the stretches themselves are
// steady:
// - the lead names the day's staple lift, and the four stretches are
//   aimed at that day's exercises, staple muscles first (see
//   DAY_STRETCHES);
// - the day-targeted stretches rotate through 3 weekly variants;
// - a "why it matters" line rotates every session from the pool below,
//   so the case for the block is never the same sentence twice in a row;
// - every stretch carries swaps (Swap, never Skip), like the rest of the
//   sheet.
// Item IDs stay stretch-* on strength days and postrun-* on run days,
// so stored check rows still map by position.
const STRETCH_WHY: string[] = [
  "Stretching pays when you're warm. Before lifting, long holds blunt power.",
  "Range you open now shows up tomorrow: squat depth, the hinge, descents.",
  "Five quiet minutes. Stiffness builds up across the week. This resets it.",
  "The session ends here, not at the last set. 30–40 seconds per hold is enough.",
  "Done last and warm, this is the cheapest flexibility work in the week.",
  "These target what you just trained, staple lift first — not a generic routine.",
];

const STRETCH_LEAD: Record<number, string> = {
  0: "Built around the bench: chest, triceps and shoulders first, then the lats from your rows.",
  1: "Built around the run: quads and hip flexors, hamstrings, glutes and calves.",
  2: "Built around the squat: quads and hip flexors first, then glutes, hamstrings and lats.",
  3: "Built around the run: quads and hip flexors, hamstrings, glutes and calves.",
  4: "Built around the deadlift: hamstrings and glutes first, then back and shoulders. Gentle, never forced.",
};

// Day-targeted stretches (user direction, 2026-12-06): each day's
// selection is aimed at the exercises done that day, staple lift
// first — bench (chest/triceps/shoulders, lats from rows) on Press
// Day, the run (quads/hip flexors, hamstrings, glutes) on run days,
// front/Zercher squat (quads/hip flexors, glutes, hamstrings from
// the single-leg RDL, lats from pull-ups) on Squat Day, conventional
// deadlift (hamstrings/glutes, back, shoulders from the press) on
// Deadlift Day. Four stretches, one 30–40 sec hold per side each:
// about 5 minutes total, inside this same closing block — no
// separate section, and no generic hamstring set bolted onto days
// that did not train them. Variants rotate weekly; the staple's
// muscles lead every variant.
const HOLD = "30–40 sec / side";
const DAY_STRETCHES: Record<number, SimpleItem[][]> = {
  0: [
    [
      { name: "Doorway chest stretch", prescription: HOLD },
      { name: "Overhead triceps stretch", prescription: HOLD },
      { name: "Cross-body shoulder stretch", prescription: HOLD },
      { name: "Child's pose — side reach", prescription: HOLD },
    ],
    [
      { name: "Doorway chest stretch", prescription: HOLD },
      { name: "Cross-body shoulder stretch", prescription: HOLD },
      { name: "Thread the needle", prescription: "2 × 6 / side" },
      { name: "Overhead triceps stretch", prescription: HOLD },
    ],
    [
      { name: "Doorway chest stretch", prescription: HOLD },
      { name: "Overhead triceps stretch", prescription: HOLD },
      { name: "Book openers", prescription: "2 × 6 / side" },
      { name: "Child's pose — side reach", prescription: HOLD },
    ],
  ],
  1: [
    [
      { name: "Couch stretch", prescription: HOLD },
      { name: "Strap hamstring stretch", prescription: HOLD },
      { name: "Pigeon stretch", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
    ],
    [
      { name: "Half-kneeling hip flexor stretch", prescription: HOLD },
      { name: "Elephant walk", prescription: "2 × 8 / side" },
      { name: "Figure-4 stretch", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
    ],
    [
      { name: "Couch stretch", prescription: HOLD },
      { name: "Wall hamstring stretch", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
      { name: "Figure-4 stretch", prescription: HOLD },
    ],
  ],
  2: [
    [
      { name: "Couch stretch", prescription: HOLD },
      { name: "Figure-4 stretch", prescription: HOLD },
      { name: "Strap hamstring stretch", prescription: HOLD },
      { name: "Child's pose — side reach", prescription: HOLD },
    ],
    [
      { name: "Half-kneeling hip flexor stretch", prescription: HOLD },
      { name: "Pigeon stretch", prescription: HOLD },
      { name: "Elephant walk", prescription: "2 × 8 / side" },
      { name: "Cross-body shoulder stretch", prescription: HOLD },
    ],
    [
      { name: "Couch stretch", prescription: HOLD },
      { name: "90/90 hold", prescription: HOLD },
      { name: "Wall hamstring stretch", prescription: HOLD },
      { name: "Thread the needle", prescription: "2 × 6 / side" },
    ],
  ],
  3: [
    [
      { name: "Half-kneeling hip flexor stretch", prescription: HOLD },
      { name: "Strap hamstring stretch", prescription: HOLD },
      { name: "Figure-4 stretch", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
    ],
    [
      { name: "Couch stretch", prescription: HOLD },
      { name: "Elephant walk", prescription: "2 × 8 / side" },
      { name: "Pigeon stretch", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
    ],
    [
      { name: "Half-kneeling hip flexor stretch", prescription: HOLD },
      { name: "Wall hamstring stretch", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
      { name: "Figure-4 stretch", prescription: HOLD },
    ],
  ],
  4: [
    [
      { name: "Strap hamstring stretch", prescription: HOLD },
      { name: "Figure-4 stretch", prescription: HOLD },
      { name: "Child's pose — side reach", prescription: HOLD },
      { name: "Cross-body shoulder stretch", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
    ],
    [
      { name: "Elephant walk", prescription: "2 × 8 / side" },
      { name: "Pigeon stretch", prescription: HOLD },
      { name: "Supine spinal twist", prescription: HOLD },
      { name: "Overhead triceps stretch", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
    ],
    [
      { name: "Wall hamstring stretch", prescription: HOLD },
      { name: "90/90 hold", prescription: HOLD },
      { name: "Seated spinal twist", prescription: HOLD },
      { name: "Child's pose — side reach", prescription: HOLD },
      { name: "Calf stretch — straight & bent knee", prescription: HOLD },
    ],
  ],
};

const STRETCH_ALTS: Record<string, Alternative[]> = {
  "Doorway chest stretch": [
    { name: "Cross-body shoulder stretch", prescription: HOLD },
    { name: "Thread the needle", prescription: "2 × 6 / side" },
  ],
  "Cross-body shoulder stretch": [
    { name: "Doorway chest stretch", prescription: HOLD },
    { name: "Overhead triceps stretch", prescription: HOLD },
  ],
  "Overhead triceps stretch": [
    { name: "Cross-body shoulder stretch", prescription: HOLD },
    { name: "Doorway chest stretch", prescription: HOLD },
  ],
  "Thread the needle": [
    { name: "Cat-cow", prescription: "2 × 8" },
    { name: "Book openers", prescription: "2 × 6 / side" },
  ],
  "Book openers": [
    { name: "Thread the needle", prescription: "2 × 6 / side" },
    { name: "Cat-cow", prescription: "2 × 8" },
  ],
  "Couch stretch": [{ name: "Half-kneeling hip flexor stretch", prescription: HOLD }],
  "Figure-4 stretch": [{ name: "Pigeon stretch", prescription: HOLD }],
  "Pigeon stretch": [{ name: "Figure-4 stretch", prescription: HOLD }],
  "Half-kneeling hip flexor stretch": [{ name: "Couch stretch", prescription: HOLD }],
  "90/90 hold": [
    { name: "Pigeon stretch", prescription: HOLD },
    { name: "Figure-4 stretch", prescription: HOLD },
  ],
  "Seated spinal twist": [
    { name: "Supine spinal twist", prescription: HOLD },
    { name: "Child's pose — side reach", prescription: HOLD },
  ],
  "Supine spinal twist": [
    { name: "Seated spinal twist", prescription: HOLD },
    { name: "Cat-cow", prescription: "2 × 8" },
  ],
  "Calf stretch — straight & bent knee": [
    { name: "Soleus stretch", prescription: HOLD },
    { name: "Standing calf stretch", prescription: HOLD },
  ],
};

function dayStretchItems(dayIndex: number, week: number): Slot[] {
  const pool = DAY_STRETCHES[dayIndex] ?? [];
  const idPrefix = dayIndex === 1 || dayIndex === 3 ? "postrun" : "stretch";
  return rot(pool, week).map((it, i) => {
    const alts = STRETCH_ALTS[it.name] ?? HAM_ALTS[it.name];
    return { id: `${idPrefix}-${i + 1}`, ...it, ...(alts ? { alternatives: alts } : {}) };
  });
}

function stretchBlock(prefix: string, dayIndex: number, week: number): ChecklistBlock {
  // One flat list, no group labels, no separate section: the day's
  // four targeted stretches, staple muscles first, closing the session.
  const items: Slot[] = dayStretchItems(dayIndex, week);
  const why =
    STRETCH_WHY[((week - 1) * 5 + dayIndex) % STRETCH_WHY.length] ?? STRETCH_WHY[0] ?? "";
  const lead = STRETCH_LEAD[dayIndex] ?? "";
  return {
    id: `${prefix}-stretches`,
    title: "Cool-Down Stretches",
    kind: "checklist",
    note: `About 5–6 minutes. ${lead} ${why} Comfortable pull only.`,
    items,
  };
}

// Optional weekend session: mobility and easy movement only — Sat/Sun stay
// rest days, but there's now a sheet to follow (and log) when the user
// wants to move.
export function getRestDayPlan(dayIndex: number): DayPlan {
  return {
    dayIndex,
    short: dayIndex === 5 ? "Sat" : dayIndex === 6 ? "Sun" : "Rest",
    title: "Mobility & Recovery",
    focus: "Optional. Easy movement only, not a training day",
    blocks: [
      {
        // One flat flow, no group labels: mobility, a trimmed set of
        // knee-strength moves, and the hamstring and back stretches all
        // live here as one list, same stored check IDs. The stretches
        // close the flow, last, the same way they close every training
        // day. Trimmed in the 2026-12-02 rework: Cat-cow appeared twice
        // and seven tendon holds made a rest day read as training. The
        // holds still rotate through the training days; the rest day
        // keeps four knee items, and one day a week should stay
        // genuinely easy.
        id: "rest-flow",
        title: "Mobility Flow",
        kind: "checklist",
        note: "About 15 minutes, all easy. Comfortable range only. Skipping it counts too: rest is training.",
        items: [
          { id: "rest-mob-1", name: "90/90 hip switches", prescription: "2 × 8 / side" },
          { id: "rest-mob-2", name: "Couch stretch", prescription: "2 × 45 sec / side" },
          { id: "rest-mob-3", name: "Deep squat hold", prescription: "2 × 45 sec" },
          { id: "rest-mob-4", name: "Book openers", prescription: "2 × 8 / side" },
          { id: "rest-mob-5", name: "Ankle rocks", prescription: "2 × 10 / side" },
          { id: "rest-mob-6", name: "Cat-cow", prescription: "2 × 8" },
          { id: "rest-knee-1", name: "Tibialis raises", prescription: "2 × 15" },
          { id: "rest-knee-2", name: "Slow calf raises", prescription: "2 × 12, 2-sec hold at top" },
          { id: "rest-knee-3", name: "Wall sit", prescription: "2 × 30 sec" },
          { id: "rest-knee-6", name: "Split squat hold (lunge hold)", prescription: "2 × 30 sec / side", note: "Bottom of the split squat, front leg loaded. Build the hold time first, then add load." },
          { id: "rest-ham-1", name: "Elephant walk", prescription: "2 × 8 / side" },
          { id: "rest-ham-2", name: "Strap hamstring stretch", prescription: "2 × 40 sec / side" },
          { id: "rest-ham-3", name: "Seated forward fold", prescription: "2 × 40 sec" },
          { id: "rest-ham-4", name: "Prone press-up", prescription: "2 × 8", note: "Gentle back extension, comfortable range only." },
          { id: "rest-ham-5", name: "Child's pose — side reach", prescription: "2 × 30 sec / side" },
        ],
      },
      {
        id: "rest-move",
        title: "Easy Movement",
        kind: "checklist",
        note: "Pick one, or none. Rest is the point of the day.",
        items: [
          { id: "rest-move-1", name: "Easy walk", prescription: "20–40 min, conversational" },
          { id: "rest-move-2", name: "Easy bike", prescription: "20–30 min, Zone 1–2" },
        ],
      },
    ],
  };
}

// One week of the ongoing program. `week` is the week inside the
// current goal block (1..blockLength), `cycle` counts blocks from the
// program start and never ends, and `blockLength` is 12, 16, or 20
// depending on the goal. Only the first block's Weeks 1-3 are Rebuild
// (the rebound after a break); later blocks open at Base volume.
function getWeekPlanV1(week: number, cycle = 1, blockLength: BlockLength = 12): DayPlan[] {
  const deload = isDeloadWeek(week, blockLength);
  const rebuild = cycle <= 1 && week <= 3;
  const peak = week >= blockLength - 3 && week <= blockLength - 2;
  const taper = week >= blockLength - 1;
  const build = !rebuild && !peak && !taper;
  // Deloads cut strength volume ~40–50% while loads stay (Bell 2023
  // Delphi consensus): Block A rounds 4→2, Block B 3→2, Block C 2→1.
  // Before this rework a deload only trimmed conditioning, so strength
  // volume fell ~10–14% while the copy claimed 40–60%. Peak keeps Build
  // volume through the Week 10 test instead of dropping back to the
  // Rebuild dose; the taper (Weeks 11–12) brings Block A back to 3.
  // Rebuild (Weeks 1–3) is a real ramp, coded in the rounds since the
  // 2026-12-02 scaling: strength superset sets go 40 → 48 → 56 across
  // the three weeks against Build's 72 (about 56% → 67% → 78%), stepping
  // one block up at a time instead of running Build rounds from day
  // one. Before the scaling, Weeks 1–3 ran the taper dose (64 sets,
  // ~89%) while the phase copy promised 50/70/80%.
  // Test week (week blockLength-2): the 10K test lands Tuesday, so the
  // week's legs run light — deload-style rounds, no conditioning
  // finisher — so the test measures fitness, not fatigue. A taper that
  // only cuts ~11% is not a taper (recreational 10K taper guidance is
  // ~20–40%): taper weeks drop Block B to 2 rounds and Block C to 1.
  // Deload weeks drop Block C and the conditioning finisher entirely:
  // a deload must not add work — Block C first appears in Week 4 and
  // the run-day finisher first appears in Week 4, so both used to make
  // deload weeks *bigger* than the weeks they were meant to recover
  // from. They are filtered out below, after the plans are built.
  const testWeek = week === blockLength - 2;
  const roundsA = deload || testWeek ? 2 : rebuild ? (week === 1 ? 2 : 3) : build || peak ? 4 : 3;
  const roundsB = deload ? 2 : taper ? 2 : rebuild ? (week === 3 ? 3 : 2) : 3;
  const roundsC = deload ? 0 : taper ? 1 : rebuild ? 1 : 2;
  // Anchor load rule: reps plus an RPE target, so the load is prescribed
  // rather than guessed (%1RM and RPE/RIR perform about equally, and
  // both beat reps-only). Deload keeps the Rebuild rep target and load;
  // only the rounds drop. Rebuild anchors run lighter than the rest of
  // the cycle: RPE 6–7, 2–3 reps left, per the return-to-training
  // consensus the phase guidance already stated.
  const anchorLoad = rebuild
    ? "Load at RPE 6–7: every set ends with 2–3 good reps left."
    : "Load at RPE 7–8: every set ends with 1–2 good reps left.";
  const anchorReps = deload ? "8 reps" : peak ? "5 reps" : build || taper ? "6 reps" : "8 reps";
  const deadliftReps = deload ? "6 reps" : peak ? "4 reps" : build || taper ? "5 reps" : "6 reps";
  const condNote = deload ? "Deload week: half the conditioning volume." : undefined;
  const tueMiles = tueMilesFor(week, cycle, blockLength);
  const thuRun = thuRunFor(week, blockLength);
  // Plyo sets, folded into Block A as head items (see SupersetBlock).
  // Monday's joins in Week 3; Friday has one every week.
  const friPlyo = plyoSet(week, blockLength, cycle);
  const monPlyo = cycle > 1 || week >= 3 ? monPlyoSet(week, blockLength, cycle) : null;

  const mon: DayPlan = {
    dayIndex: 0,
    short: "Mon",
    title: "Press Day",
    focus: "Bench press · upper chest · biceps · knee strength for descents & skiing · ~90 min total",
    blocks: [
      mobilityBlock(0, week),
      {
        id: "mon-a",
        title: "Block A: Superset",
        kind: "superset",
        rounds: roundsA,
        restNote: "Rest 90 sec after each full round",
        // Rebuild Weeks 1–2: plyo is Friday only. Monday's dose joins
        // in Week 3 (low volume) at the head of this block, and
        // twice-a-week plyo runs from there.
        ...(monPlyo ? { headItems: monPlyo.items, headNote: monPlyo.note } : {}),
        slots: [
          {
            id: "mon-press",
            name: "Barbell Bench Press",
            prescription: anchorReps,
            // The only bench variation today (user rule: no two bench
            // variations on one day) — kept as a comment, not user copy.
            // The note is the exercise cue plus the load rule only; the
            // anchor's place in the day is structure, not user copy.
            note: `Shoulder blades pinched back and down, feet planted. Lower under control to mid-chest, touch lightly, press up and slightly back. ${anchorLoad}`,
            locked: true,
          },
          {
            id: "mon-stepdown",
            name: "Slow Eccentric Step-Down",
            prescription: "8 / side, 3 sec down",
            note: "The descent-control drill for hiking and skiing.",
            alternatives: [
              { name: "Lateral Step-Down", prescription: "8 / side, 3 sec down" },
              { name: "Reverse Lunge — Slow Lower", prescription: "8 / side, 3 sec down" },
              { name: "Spanish Squat", prescription: "10 reps, 3 sec down" },
              { name: "Peterson Step-Up", prescription: "8 / side, slow" },
              { name: "Deficit Reverse Lunge", prescription: "8 / side, 3 sec down" },
              { name: "Heel-Elevated Split Squat", prescription: "8 / side, 3 sec down" },
              { name: "Decline Single-Leg Squat", prescription: "8 / side, slow lower. A knee-capacity check, not an everyday drill" },
            ],
          },
          {
            id: "mon-row",
            name: "Single-Arm Row",
            prescription: "10 / side",
            alternatives: [
              { name: "Chest-Supported Row", prescription: "10 reps" },
              { name: "Seated Cable Row", prescription: "10 reps" },
              { name: "Bent-Over DB Row", prescription: "10 / side" },
              { name: "Meadows Row", prescription: "10 / side" },
              { name: "T-Bar Row", prescription: "10 reps" },
            ],
          },
        ],
      },
      {
        id: "mon-b",
        title: "Block B: Superset",
        kind: "superset",
        rounds: roundsB,
        restNote: "Rest 60 sec after each full round",
        slots: [
          {
            id: "mon-lunge",
            name: "Lateral Lunge",
            prescription: "8 / side",
            alternatives: [
              { name: "Cossack Squat", prescription: "6 / side" },
              { name: "Lateral Step-Up", prescription: "8 / side" },
              { name: "Curtsy Lunge", prescription: "8 / side" },
              { name: "Skater Squat", prescription: "6 / side" },
              { name: "Sliding Lateral Lunge", prescription: "8 / side" },
            ],
          },
          {
            id: "mon-facepull",
            name: "Face Pull",
            prescription: "15 reps",
            alternatives: [
              { name: "Band Pull-Apart", prescription: "15 reps" },
              { name: "Rear-Delt Fly", prescription: "12 reps" },
              { name: "Cable External Rotation", prescription: "12 / side" },
              { name: "Y-Raise", prescription: "12 reps" },
              { name: "Prone Trap Raise", prescription: "12 reps" },
            ],
          },
        ],
      },
      {
        id: "mon-c",
        title: "Block C: Upper Chest Finisher",
        kind: "superset",
        rounds: roundsC,
        restNote: "Rest 60 sec after each full round",
        slots: [
          {
            id: "mon-cable-fly",
            name: "Low-to-High Cable Fly",
            prescription: "12 reps",
            // Placement rationale (not user copy): the incline press
            // lives on squat day, so this stays a fly, not a second
            // bench press on press day.
            note: "Cables low, sweep up to upper-chest height. Soft elbows, squeeze the upper chest at the top.",
            alternatives: [
              { name: "Incline DB Fly", prescription: "12 reps" },
              { name: "Single-Arm Cable Fly", prescription: "10 / side" },
              { name: "Cable Fly — Mid Height", prescription: "12 reps" },
            ],
          },
          {
            id: "mon-feetup",
            name: "Feet-Elevated Push-Up",
            prescription: "12 reps",
            note: "Feet up shifts the load to the upper chest. Bodyweight upper-pec work to finish press day.",
            alternatives: [
              { name: "Weighted Push-Up", prescription: "10 reps" },
              { name: "Close-Grip Push-Up", prescription: "12 reps" },
              { name: "Decline Push-Up Hold", prescription: "30 sec" },
            ],
          },
        ],
      },
      finishBlock("mon", [armItem(0, week, blockLength, cycle), ...coreItems("mon", MON_CORE, week)], FINISH_NOTE_STRENGTH),
      condBlock("mon", MON_COND, week, deload, condNote),
      stretchBlock("mon", 0, week),
    ],
  };
  mon.blocks = capSupersetBlocks(withKneeBlock(rebuild ? consolidateRebuild(mon.blocks, 0) : mon.blocks, 0, week, rebuild, blockLength));

  const tue: DayPlan = {
    dayIndex: 1,
    short: "Tue",
    title: "Cardio: Easy Long Run",
    focus: "Aerobic base · this becomes the long run · ~45 min total",
    blocks: [
      runMobilityBlock(week),
      {
        id: "tue-run-block",
        title: "The Run",
        kind: "superset",
        rounds: 1,
        restNote: "Conversational pace the whole way",
        slots: [
          {
            id: "tue-run",
            name: "Easy Long Run",
            prescription: `${tueMiles} miles, easy`,
            kind: "run",
            note:
              week === blockLength - 2
                ? "That's the 10K test. A checkpoint, not the end of the program."
                : "Flat route at first. Build the aerobic base before steep downhill repeats.",
            alternatives: RUN_ALTS,
          },
        ],
      },
      finishBlock("tue", coreItems("tue", TUE_CORE, week), FINISH_NOTE_RUN),
      // No conditioning finisher after a run, any week: the run is the
      // session. A finisher after a long or quality run adds fatigue
      // where the run already did the work, and in Build it made the
      // run days longer than the strength days for no training reason.
      stretchBlock("tue", 1, week),
    ],
  };

  const wed: DayPlan = {
    dayIndex: 2,
    short: "Wed",
    title: "Squat Day",
    focus: "Front squat · pull-ups + dips · forearms · climbing prep + single-leg · ~90 min total",
    blocks: [
      mobilityBlock(2, week),
      {
        id: "wed-a",
        title: "Block A: Superset",
        kind: "superset",
        rounds: roundsA,
        restNote: "Rest 90 sec after each full round",
        slots: [
          {
            id: "wed-squat",
            name: "Front Squat",
            prescription: anchorReps,
            // Front squat and Zercher are this one slot's two carries
            // (the swap list below); back squat is not offered. That is
            // structure, kept here as a comment — the note is the
            // exercise cue plus the load rule only.
            note: `Bar on your front shoulders, elbows high. Torso upright, knees tracking over your toes, drive up through the whole foot. ${anchorLoad}`,
            locked: true,
            alternatives: [{ name: "Zercher Squat", prescription: anchorReps }],
          },
          {
            id: "wed-pull",
            name: "Pull-Up",
            prescription: "8 reps",
            note: "Climbing prep. Full hang at the bottom, chest to the bar. Bodyweight first; cables, not machines, for assistance.",
            alternatives: [
              { name: "Band-Assisted Pull-Up", prescription: "8 reps" },
              { name: "Chin-Up", prescription: "8 reps" },
              { name: "Neutral-Grip Pull-Up", prescription: "8 reps" },
              { name: "Cable Lat Pulldown", prescription: "10 reps" },
              { name: "Single-Arm Cable Pulldown", prescription: "10 / side" },
              { name: "Inverted Row", prescription: "10 reps" },
              { name: "Chest-to-Bar Pull-Up", prescription: "6 reps, strict" },
            ],
          },
          {
            id: "wed-slrdl",
            name: "Single-Leg RDL",
            prescription: "8 / side",
            // Pairing rationale (not user copy): the hinge is paired
            // with the squat as the opposite pattern, so neither lift
            // steals reps from the other.
            note: "Hamstring strength through range — the eccentric braking behind descents and ski turns. Hips square, flat back, load the standing hamstring.",
            alternatives: [
              { name: "Cable Single-Leg RDL", prescription: "8 / side" },
              { name: "B-Stance RDL", prescription: "8 / side" },
              { name: "Slider Leg Curl", prescription: "8 / side" },
              { name: "Single-Leg Hip Thrust", prescription: "10 / side" },
              { name: "Nordic Curl (assisted)", prescription: "5 reps, slow lower" },
              { name: "Kettlebell Deadlift", prescription: "10 reps" },
            ],
          },
        ],
      },
      {
        id: "wed-b",
        title: "Block B: Superset",
        kind: "superset",
        rounds: roundsB,
        restNote: "Rest 60 sec after each full round",
        slots: [
          {
            id: "wed-bulgarian",
            name: "Bulgarian Split Squat",
            prescription: build && !deload && week >= 4 ? "6 / side" : "8 / side",
            // Placement rationale (not user copy): the Bulgarian sits in
            // Block B, not Block A — two quad-dominant squat patterns in
            // one circuit cost reps on both; antagonist pairings hold up
            // better than same-muscle supersets.
            note: "Single-leg strength for descents and ski turns. Torso tall, front knee tracking over the toes, drive through the whole front foot. Add dumbbells once every rep is clean.",
            alternatives: [
              { name: "Reverse Lunge", prescription: "8 / side" },
              { name: "Step-Up", prescription: "8 / side" },
              { name: "Split Squat", prescription: "8 / side" },
              { name: "Front-Foot-Elevated Split Squat", prescription: "8 / side" },
              { name: "Skater Squat", prescription: "6 / side" },
              { name: "Goblet Squat", prescription: "10 reps" },
            ],
          },
          {
            id: "wed-copenhagen",
            name: "Copenhagen Plank",
            prescription: "20–30 sec / side",
            note: "Groin strength. In a football trial it cut groin problems 41%. Too hard? Start short-lever, bench at the knee.",
            alternatives: [
              { name: "Side Plank with Leg Lift", prescription: "20–30 sec / side" },
              { name: "Cable Hip Adduction", prescription: "10 / side" },
              { name: "Side-Lying Hip Adduction", prescription: "12 / side" },
            ],
          },
          {
            id: "wed-tibialis",
            name: "Tibialis Raises",
            prescription: "15 reps",
            alternatives: [
              { name: "Wall Toe Raises", prescription: "15 reps" },
              { name: "Band Dorsiflexion", prescription: "15 / side" },
              { name: "Tib Bar Raises", prescription: "15 reps" },
            ],
          },
        ],
      },
      {
        id: "wed-c",
        title: "Block C: Dips, Incline + Grip",
        kind: "superset",
        rounds: roundsC,
        restNote: "Rest 60 sec after each full round",
        slots: [
          {
            id: "wed-dips",
            name: "Parallel-Bar Dip",
            prescription: "8 reps",
            note: "Lean forward slightly for chest, upright for triceps. Stop the set if shoulders complain.",
            alternatives: [
              { name: "Weighted Dip", prescription: "6 reps" },
              { name: "Ring Dip", prescription: "6 reps" },
              { name: "Bench Dip", prescription: "12 reps" },
            ],
          },
          {
            id: "wed-incline",
            name: "Incline DB Press",
            prescription: "10 reps",
            // Placement rationale (not user copy): the week's one
            // incline press sits on squat day so press day never stacks
            // two bench variations.
            note: "Upper-chest priority. Bench at 30°, press up and slightly together.",
            alternatives: [
              { name: "Incline Barbell Press", prescription: "8 reps" },
              { name: "Reverse-Grip DB Press", prescription: "10 reps" },
              { name: "Landmine Press", prescription: "10 / side" },
              { name: "Incline Squeeze Press", prescription: "10 reps" },
            ],
          },
          {
            id: "wed-grip",
            name: "Dead Hang",
            prescription: "20–30 sec",
            note: "Grip work for climbing. Active shoulders, no passive dangle. Fingers adapt slowly, so this stays easy. Stop for sharp finger pain.",
            alternatives: [
              { name: "Hangboard — Low-Intensity Holds", prescription: "7 sec on / 3 sec off × 6, large edge, open hand. Weeks 4+ only" },
              { name: "Scapular Pull-Up", prescription: "8 reps" },
              { name: "Finger Extensor Band", prescription: "15–20 reps" },
              { name: "Reverse Wrist Curl", prescription: "12–15 reps, slow" },
              { name: "Wrist Curl", prescription: "12–15 reps, slow" },
            ],
          },
        ],
      },
      finishBlock("wed", [armItem(2, week, blockLength, cycle), ...coreItems("wed", WED_CORE, week)], FINISH_NOTE_STRENGTH),
      condBlock("wed", WED_COND, week, deload, condNote),
      stretchBlock("wed", 2, week),
    ],
  };
  wed.blocks = capSupersetBlocks(withKneeBlock(rebuild ? consolidateRebuild(wed.blocks, 2) : wed.blocks, 2, week, rebuild, blockLength));

  const thuEasy = thuRun.name.startsWith("Easy");
  const thuTempo = thuRun.name.startsWith("Tempo");
  const thu: DayPlan = {
    dayIndex: 3,
    short: "Thu",
    title: thuEasy ? "Cardio: Easy Run" : thuTempo ? "Cardio: Tempo Run" : "Cardio: VO2 Run",
    focus: thuEasy
      ? week === blockLength - 2
        ? "Test week. Keep it easy · ~40 min total"
        : week <= 3
          ? "Base building + strides · ~40 min total"
          : "Deload / taper. Keep it easy · ~40 min total"
      : thuTempo
        ? "Threshold work, the other half of 10K speed · ~45 min total"
        : "VO2 max work · ~45 min total",
    blocks: [
      runMobilityBlock(week),
      {
        id: "thu-run-block",
        title: "The Run",
        kind: "superset",
        rounds: 1,
        restNote: "Warm up 5 min easy before the work",
        slots: [
          {
            id: "thu-run",
            name: thuRun.name,
            prescription: thuRun.prescription,
            kind: "run",
            ...(thuRun.note ? { note: thuRun.note } : {}),
            alternatives: THU_ALTS,
          },
        ],
      },
      finishBlock("thu", coreItems("thu", THU_CORE, week), FINISH_NOTE_RUN),
      // Same as Tuesday: no conditioning finisher after a run, any week.
      stretchBlock("thu", 3, week),
    ],
  };

  const fri: DayPlan = {
    dayIndex: 4,
    short: "Fri",
    title: "Deadlift Day",
    focus: "Deadlift · plyo · posterior chain · triceps · ~90 min total",
    blocks: [
      mobilityBlock(4, week),
      {
        id: "fri-a",
        title: "Block A: Superset",
        kind: "superset",
        rounds: roundsA,
        restNote: "Rest 90 sec after each full round",
        // No loaded power block on Friday. The hang clean pull that
        // used to sit here was removed 2026-12-02 at the user's call —
        // he did not want an Olympic-lift derivative without
        // supervision, and rejected the trap bar jump as a replacement
        // too: "Just keep plyo. No power Olympic exercise." The plyo
        // set at the head of this block is the day's only power work;
        // the deadlift anchor follows it directly. Any sets already
        // logged against the retired fri-power slot stay in the stored
        // sessions untouched; the slot simply no longer renders.
        headItems: friPlyo.items,
        headNote: friPlyo.note,
        slots: [
          {
            id: "fri-deadlift",
            name: "Conventional Deadlift",
            prescription: deadliftReps,
            // The note is the exercise cue plus the load rule only; the
            // anchor's place in the day is structure, not user copy.
            note: `Bar over midfoot, flat back, big breath. Push the floor away and drag the bar up your legs to a tall lockout. ${anchorLoad}`,
            locked: true,
          },
          {
            id: "fri-csrow",
            name: "Chest-Supported Row",
            prescription: "10 reps",
            alternatives: [
              { name: "Seated Cable Row", prescription: "10 reps" },
              { name: "Single-Arm DB Row", prescription: "10 / side" },
              { name: "Wide-Grip Cable Row", prescription: "10 reps" },
              { name: "Pendlay Row", prescription: "8 reps" },
              { name: "Inverted Row", prescription: "12 reps" },
            ],
          },
        ],
      },
      {
        id: "fri-b",
        title: "Block B: Superset",
        kind: "superset",
        rounds: roundsB,
        restNote: "Rest 60 sec after each full round",
        slots: [
          {
            id: "fri-rdl",
            name: "Hip Thrust",
            prescription: "8–12 reps",
            // Placement rationale (not user copy): glute work, not a
            // second hinge — deadlift + RDL + Nordic stacked three
            // hamstring lifts into one fatigued session. The week's
            // hinge volume lives on Wednesday (single-leg RDL) and in
            // this slot's swap list.
            note: "Glute power: hip extension drives the ski push-off and the finish of every stride. Upper back on a bench, ribs down, full lockout with a one-second squeeze at the top.",
            alternatives: [
              { name: "Romanian Deadlift", prescription: "8 reps" },
              { name: "B-Stance RDL", prescription: "8 / side" },
              { name: "Kettlebell Deadlift", prescription: "10 reps" },
              { name: "Trap Bar Deadlift", prescription: "6 reps" },
              { name: "Good Morning", prescription: "8 reps" },
            ],
          },
          {
            id: "fri-cossack",
            name: "Cossack Squat",
            prescription: "6 / side",
            note: "Mobility through strength. Depth is the point.",
            alternatives: [
              { name: "Lateral Lunge", prescription: "8 / side" },
              { name: "Deep Split Squat", prescription: "6 / side" },
              { name: "Lateral Step-Up", prescription: "8 / side" },
              { name: "ATG Split Squat", prescription: "6 / side" },
              { name: "Curtsy Lunge", prescription: "8 / side" },
            ],
          },
          {
            id: "fri-calf",
            name: "Slow Calf Raises",
            prescription: "12 reps, 2-sec hold at top",
            note: "Achilles work. Hold at the top, lower slow. Heavier before faster. Alternate weeks: swap in the bent-knee version for the soleus.",
            alternatives: [
              { name: "Single-Leg Calf Raise", prescription: "10 / side" },
              { name: "Standing DB Calf Raise", prescription: "12 reps" },
              { name: "Deficit Calf Raise", prescription: "12 reps" },
              { name: "Bent-Knee Calf Raise", prescription: "12 reps" },
            ],
          },
        ],
      },
      {
        id: "fri-c",
        title: "Block C: Press + Posterior Finisher",
        kind: "superset",
        rounds: roundsC,
        restNote: "Rest 60 sec after each full round",
        slots: [
          {
            id: "wed-ohp",
            name: "Overhead Press",
            prescription: "8 reps",
            // Placement rationale (not user copy): the overhead press
            // moved here from squat day in the rework — Wednesday
            // carried three presses (dip, incline, overhead) and the
            // third one's set quality suffered. Slot ID "wed-ohp" is
            // kept from its old home so stored logs still map.
            note: "Overhead strength for climbing and pressing power. Glutes tight, ribs down, bar straight up, finish with biceps by your ears.",
            alternatives: [
              { name: "DB Shoulder Press", prescription: "8 reps" },
              { name: "Landmine Press", prescription: "8 / side" },
              { name: "Half-Kneeling Press", prescription: "8 / side" },
              { name: "Pike Push-Up", prescription: "8 reps" },
              { name: "Z Press", prescription: "8 reps" },
              { name: "Push Press", prescription: "6 reps" },
            ],
          },
          {
            id: "fri-legcurl",
            name: "Nordic Curl (assisted)",
            prescription: "3–5 reps, slow lower",
            note: "Hamstring strength. Programmes built around Nordics cut hamstring injuries in football trials. Start assisted or partial range. Build to 3 × 3–6. Expect soreness if you rush it.",
            alternatives: [
              { name: "Slider Leg Curl", prescription: "8 reps, slow" },
              { name: "Single-Leg Hip Thrust", prescription: "10 / side" },
              { name: "Kettlebell Swing", prescription: "10 reps" },
            ],
          },
          {
            id: "fri-pullapart",
            name: "Band Pull-Apart",
            prescription: "15 reps",
            alternatives: [
              { name: "Face Pull", prescription: "15 reps" },
              { name: "Rear-Delt Fly", prescription: "12 reps" },
              { name: "Cable Y-Raise", prescription: "12 reps" },
              { name: "Prone Trap Raise", prescription: "12 reps" },
              { name: "Cable External Rotation", prescription: "12 / side" },
            ],
          },
        ],
      },
      finishBlock("fri", [armItem(4, week, blockLength, cycle), ...coreItems("fri", FRI_CORE, week)], FINISH_NOTE_STRENGTH),
      condBlock("fri", FRI_COND, week, deload, condNote),
      stretchBlock("fri", 4, week),
    ],
  };
  fri.blocks = capSupersetBlocks(withKneeBlock(rebuild ? consolidateRebuild(fri.blocks, 4) : fri.blocks, 4, week, rebuild, blockLength));

  // Deload / test-week / taper shaping, applied after the plans are
  // built so the same rule covers both versions (v2 reworks the
  // finisher blocks, not these). Deload and test week drop the
  // conditioning finisher everywhere (a deload must not add work;
  // test week must not tire the legs before Tuesday). Taper drops it
  // too. Block C is already 0 rounds in deload via roundsC; the
  // filter below also removes any Block C that survived (e.g. from
  // a personalised routine) in deload weeks.
  const plans = [mon, tue, wed, thu, fri];
  for (const plan of plans) {
    if (deload || testWeek || taper) {
      plan.blocks = plan.blocks.filter((b) => !b.id.endsWith("-cond"));
    }
    if (deload) {
      plan.blocks = plan.blocks.filter((b) => !b.id.endsWith("-c"));
    }
    plan.why = dayWhy(plan.dayIndex, week, cycle, blockLength);
  }
  return plans;
}

// One plain-language line per day: the phase this week, and what the
// day is for. Shown at the top of the day sheet. The phase sentence
// is shared so the week reads as one plan, not five unrelated days.
function dayWhy(dayIndex: number, week: number, cycle: number, blockLength: BlockLength): string {
  const deload = isDeloadWeek(week, blockLength);
  const testWeek = week === blockLength - 2;
  const taper = week >= blockLength - 1;
  const rebuild = cycle <= 1 && week <= 3;
  const phase = deload
    ? "Deload week: same moves, fewer rounds, so fatigue clears and the next block lands fresh."
    : testWeek
      ? "Test week: Tuesday is the 10K checkpoint, so the legs stay light and the test is honest."
      : taper
        ? "Taper: volume drops so you reach the end of the block fresh, not flat."
        : rebuild
          ? "Rebuild: coming back after a break, so the dose climbs a little each week instead of all at once."
          : "Build: the working weeks — the main lift progresses and the assistance fills the gaps.";
  const day =
    dayIndex === 0
      ? "Bench is the anchor; rows, face pulls and the arm finisher balance the pressing."
      : dayIndex === 1
        ? "The long run builds the aerobic base the 10K needs — slow, conversational, longer by half a mile at a time."
        : dayIndex === 2
          ? "Front squat is the anchor; single-leg work and grip carry over to descents, skiing and climbing."
          : dayIndex === 3
            ? "Quality running — tempo or VO2 — the speed half of a 10K, kept separate from the long run."
            : "Deadlift is the anchor; the hinge, Nordic and calf work build the braking strength for descents and ski turns.";
  return `${phase} ${day}`;
}

// ---------- Version 2: the research design ----------
// Applied 2026-12-06 from the comprehensive full-body research
// (published-plan comparison, arm-dose evidence, whole-body audit,
// ski-first in-season rules). Version 1 above is untouched and stays
// restorable from the Program tab. This layer only reworks the
// strength-day finisher and a few prescriptions; anchors, blocks,
// rounds, Rebuild scaling, run progression, warm-ups, stretches,
// and every existing slot/check ID keep their meaning. New slots get
// new IDs. Logged data maps in both versions.
//
// Finisher, per the research table (superset the pair, 60–90 sec
// rest, after the main work, 1–2 reps in reserve):
//   Press Day:    cable pushdown + EZ-bar curl
//   Squat Day:    incline DB curl + overhead triceps extension
//                 (+ standing calf raise in Build/Peak/deload)
//   Deadlift Day: hammer curl + reverse wrist curl for the wrist
//                 extensors (+ dead hang or farmer's carry in Build)
// Rebuild 2+2, Build 3+2 / 3+2 / 2+2 (7–8 direct sets per arm
// muscle a week with the dips), Peak 2+2, taper 1+1, deload 2+2.
// Side delts were the audit's no-direct-work gap: lateral raise
// joins the Press finisher in Build/Peak and the Deadlift finisher
// in Build. Core keeps its rotation, with anti-rotation guaranteed
// on Press and Deadlift Day. No new heavy leg volume is added:
// the Squat Day calf raise replaces that day's knee-block calf
// item, and the squat anchor gains a slow eccentric tempo instead
// of more sets, per the ski-first in-season rules.
function applyResearchV2(
  plans: DayPlan[],
  week: number,
  cycle: number,
  blockLength: BlockLength,
): DayPlan[] {
  const rebuild = cycle <= 1 && week <= 3;
  const deload = isDeloadWeek(week, blockLength);
  const peak = week >= blockLength - 3 && week <= blockLength - 2;
  const taper = week >= blockLength - 1;
  const build = !rebuild && !deload && !peak && !taper;

  const pressPushSets = build ? 3 : taper ? 1 : 2;
  const squatCurlSets = build ? 3 : taper ? 1 : 2;
  const pairSets = taper ? 1 : 2;
  const calfSets = build ? 3 : peak || deload ? 2 : 0;
  const lateralSets = build || peak ? 2 : 0;

  const lateralRaise = (id: string): Slot => ({
    id,
    name: "Lateral Raise",
    prescription: `${lateralSets} × 12–15`,
    note: "Side delts. Lead with the elbows, raise slightly in front of your body to shoulder height, lower slowly. Light and strict, no swinging.",
    alternatives: [
      { name: "Cable Lateral Raise", prescription: `${lateralSets} × 12–15 / side` },
    ],
  });

  // Core keeps rotating; anti-rotation is guaranteed twice a week
  // on the strength days instead of only when the rotation lands on
  // it. The core check IDs are unchanged.
  const withAntiRotation = (core: Slot[]): Slot[] => {
    if (core.some((c) => c.name === "Pallof press")) return core;
    const [first, second] = core;
    if (!first || !second) return core;
    return [first, { ...second, name: "Pallof press", prescription: "3 × 10 / side" }];
  };

  return plans.map((plan) => {
    if (plan.dayIndex !== 0 && plan.dayIndex !== 2 && plan.dayIndex !== 4)
      return plan;

    const focus =
      plan.dayIndex === 0
        ? "Bench press · upper chest · arms + side delts · knee strength for skiing · ~90 min total"
        : plan.dayIndex === 2
          ? "Tempo front squat · pull-ups + dips · arms + calves · ski single-leg strength · ~90 min total"
          : "Deadlift · plyo · posterior chain · arms, forearms + grip · ~90 min total";

    const blocks = plan.blocks.map((block): Block => {
      // Ski timing on the two heavy lower days, where it decides
      // whether the session moves.
      if (
        block.kind === "superset" &&
        (block.id === "wed-a" || block.id === "fri-a")
      ) {
        return {
          ...block,
          restNote: `${block.restNote} · Ski timing: no heavy legs within 48h before skiing`,
          slots: block.slots.map((slot) => {
            if (slot.id === "wed-squat") {
              const prescription = rebuild || deload
                ? "8 reps, 3 sec down"
                : build
                  ? "5 reps, 3–4 sec down"
                  : peak
                    ? "5 reps, 3 sec down"
                    : "6 reps, 3 sec down";
              return {
                ...slot,
                prescription,
                note: `${slot.note ?? ""} Slow lower: eccentric quad strength for carved turns and descents.`,
                alternatives: (slot.alternatives ?? []).map((a) => ({
                  ...a,
                  prescription,
                })),
              };
            }
            return slot;
          }),
        };
      }

      if (block.kind === "superset" && block.id === "wed-b") {
        return {
          ...block,
          slots: block.slots.map((slot) =>
            slot.id === "wed-bulgarian"
              ? { ...slot, prescription: `${slot.prescription}, 3 sec down` }
              : slot,
          ),
        };
      }

      if (block.kind === "superset" && block.id === "fri-c") {
        return {
          ...block,
          slots: block.slots.map((slot) =>
            slot.id === "fri-legcurl" && !rebuild
              ? {
                  ...slot,
                  prescription: "5–8 reps, slow lower",
                  note: `${slot.note ?? ""} Knee-flexion hamstring work: hinges alone miss it.`,
                }
              : slot,
          ),
        };
      }

      // The Squat Day standing calf raise replaces that day's
      // knee-block calf item in the weeks it runs, so calf work is
      // dosed once, not stacked twice in one session.
      if (block.kind === "checklist" && block.id === "wed-knee" && calfSets > 0) {
        return {
          ...block,
          items: block.items.filter((i) => i.id !== "knee-calf"),
        };
      }

      if (block.kind !== "checklist" || !block.id.endsWith("-finish"))
        return block;

      const core = block.items.filter((i) => i.id.includes("-core-"));
      if (plan.dayIndex === 0) {
        return {
          ...block,
          note: "Arms and core, supersetted. About 8 minutes.",
          items: [
            {
              id: "mon-triceps-pushdown",
              name: "Cable Triceps Pushdown",
              prescription: `${pressPushSets} × 12–15`,
              note: "Direct triceps work. Elbows pinned at your sides, push to full extension, control the return. Stop 1–2 reps short of failure.",
              alternatives: [
                { name: "Overhead Cable Triceps Extension", prescription: `${pressPushSets} × 12–15` },
                { name: "Close-Grip Push-Up", prescription: `${pressPushSets} × 12` },
              ],
            },
            {
              id: "mon-biceps-curl",
              name: "EZ-Bar Curl",
              prescription: `${pairSets} × 10–12`,
              note: "Direct biceps work. Elbows pinned at your sides, no swinging, lower slowly. Stop 1–2 reps short of failure.",
              alternatives: [
                { name: "Dumbbell Biceps Curl", prescription: `${pairSets} × 10–12` },
                { name: "Cable Curl", prescription: `${pairSets} × 10–12` },
              ],
            },
            ...(lateralSets > 0 ? [lateralRaise("mon-lateral-raise")] : []),
            ...withAntiRotation(core),
          ],
        };
      }
      if (plan.dayIndex === 2) {
        return {
          ...block,
          note: "Arms and core, supersetted. About 8 minutes.",
          items: [
            {
              id: "wed-incline-curl",
              name: "Incline DB Curl",
              prescription: `${squatCurlSets} × 10–12`,
              note: "Direct biceps work with the arms hanging behind you, so the biceps start stretched. Upper arms still, lower slowly to straight arms.",
              alternatives: [
                { name: "Dumbbell Biceps Curl", prescription: `${squatCurlSets} × 10–12` },
                { name: "Cable Curl", prescription: `${squatCurlSets} × 10–12` },
              ],
            },
            {
              id: "wed-overhead-triceps-extension",
              name: "Overhead Cable Triceps Extension",
              prescription: `${pairSets} × 12–15`,
              note: "Direct triceps work overhead, where the long head is stretched. Elbows close to your ears, ribs down, full lockout.",
              alternatives: [
                { name: "Cable Triceps Pushdown", prescription: `${pairSets} × 12–15` },
                { name: "Close-Grip Push-Up", prescription: `${pairSets} × 12` },
              ],
            },
            ...(calfSets > 0
              ? [
                  {
                    id: "wed-standing-calf-raise",
                    name: "Standing Calf Raise",
                    prescription: `${calfSets} × 10–15`,
                    note: "Straight-knee calf work for the gastrocnemius. Full stretch at the bottom, pause at the top, lower slowly. No bouncing.",
                    alternatives: [
                      { name: "Single-Leg Calf Raise", prescription: `${calfSets} × 10 / side` },
                      { name: "Bent-Knee Calf Raise", prescription: `${calfSets} × 12–15` },
                    ],
                  } satisfies Slot,
                ]
              : []),
            ...core,
          ],
        };
      }
      const gripHold: Slot =
        week % 2 === 0
          ? {
              id: "fri-grip-hold",
              name: "Dead Hang",
              prescription: "2 × 20–30 sec",
              note: "Grip hold, last in the finisher. Active shoulders, no passive dangle. Stop for sharp finger pain.",
              alternatives: [{ name: "Farmer Carry", prescription: "2 × 30–40 m" }],
            }
          : {
              id: "fri-grip-hold",
              name: "Farmer Carry",
              prescription: "2 × 30–40 m",
              note: "Grip hold, last in the finisher. Heavy dumbbells, walk tall, no leaning. No straps: the grip is the point.",
              alternatives: [{ name: "Dead Hang", prescription: "2 × 20–30 sec" }],
            };
      return {
        ...block,
        note: "Arms, forearms and core, supersetted. About 8 minutes.",
        items: [
          {
            id: "fri-hammer-curl",
            name: "Hammer Curl",
            prescription: `${pairSets} × 10–12`,
            note: "Direct biceps and forearm work. Neutral grip the whole rep, elbows pinned, lower slowly. Stop 1–2 reps short of failure.",
            alternatives: [
              { name: "Dumbbell Biceps Curl", prescription: `${pairSets} × 10–12` },
              { name: "Cable Curl", prescription: `${pairSets} × 10–12` },
            ],
          },
          {
            id: "fri-reverse-wrist-curl",
            name: "Reverse Wrist Curl",
            prescription: `${pairSets} × 15–20, slow`,
            note: "Wrist extensors, the side gripping neglects. Forearm supported, palm down, light and strict.",
            alternatives: [
              { name: "Finger Extensor Band", prescription: `${pairSets} × 15–20` },
              { name: "Wrist Curl", prescription: `${pairSets} × 15–20, slow` },
            ],
          },
          ...(build ? [gripHold] : []),
          ...(build ? [lateralRaise("fri-lateral-raise")] : []),
          ...withAntiRotation(core),
        ],
      };
    });

    return { ...plan, focus, blocks };
  });
}

export function getWeekPlan(
  week: number,
  cycle = 1,
  blockLength: BlockLength = 12,
  version: ProgramVersion = 2,
): DayPlan[] {
  const plans = getWeekPlanV1(week, cycle, blockLength);
  return version === 1 ? plans : applyResearchV2(plans, week, cycle, blockLength);
}

// ---------- session versions: Full / Short / Swap ----------
// Bounded autonomy (workout-psychology research): at the point of friction
// the user gets exactly three pre-approved choices, all of which count as
// the session. Short keeps the warm-up, the main block,
// the finisher, and the closing stretches — about 20 minutes. Swap is the
// low-impact version:
// plyo drops to the single gentlest drill and runs become a bike swap.

export function shortenPlan(plan: DayPlan): DayPlan {
  let keptSuperset = false;
  const blocks = plan.blocks.filter((b) => {
    if (b.kind === "superset") {
      if (b.id.includes("run")) return true;
      if (keptSuperset) return false;
      keptSuperset = true;
      return true;
    }
    // The knee block rides along: it sat inside Block A in the Short
    // version before it became its own block, and it still counts.
    return b.id === "mobility" || b.id.endsWith("-finish") || b.id.endsWith("-stretches") || b.id.endsWith("-knee");
  });
  // A personalised routine built by the agent may not use the
  // default block IDs. Its Short version is the first superset
  // plus every checklist block (mobility, finisher, stretches).
  const hasChecklist = blocks.some((b) => b.kind === "checklist");
  if (!hasChecklist && plan.blocks.some((b) => b.kind === "checklist")) {
    let kept = false;
    return {
      ...plan,
      blocks: plan.blocks.filter((b) => {
        if (b.kind === "checklist") return true;
        if (b.id.includes("run")) return true;
        if (kept) return false;
        kept = true;
        return true;
      }),
    };
  }
  return { ...plan, blocks };
}

export function kneeFriendlyPlan(plan: DayPlan): DayPlan {
  const lowPlyo = plyoSet(1);
  const blocks = plan.blocks.map((b) => {
    if (b.kind === "superset") {
      return {
        ...b,
        // The one plyo drill rides at the head of Block A; the
        // low-impact version swaps it for the gentlest drill (Week 1's).
        ...(b.headItems
          ? { headItems: lowPlyo.items, headNote: lowPlyo.note }
          : {}),
        slots: b.slots.map((s) =>
          s.kind === "run"
            ? {
                ...s,
                name: "Bike — Zone 2 Swap",
                prescription: "Same duration, conversational (low-impact swap)",
                note: "Low-impact version of today's run. Same aerobic work, no pounding. It counts in full.",
              }
            : s,
        ),
      };
    }
    return b;
  });
  return { ...plan, blocks };
}

// ---------- video tutorials ----------
// Every entry below is a real tutorial found and verified on YouTube (or,
// for a few, the publisher's own guide page with its embedded video).
// Coverage is every exercise in the program, swaps included: the first
// block was verified 2026-11-24, the rest on 2026-11-25/26 (deep-research
// sweep plus spot checks that opened the video pages). `embedUrl` is
// YouTube's official embed endpoint for the same video, so it plays
// inline; `sourceUrl` opens the original.

export interface VideoTutorial {
  title: string;
  embedUrl: string;
  sourceUrl: string;
  sourceLabel: string;
}

function yt(id: string, title: string): VideoTutorial {
  return {
    title,
    embedUrl: `https://www.youtube.com/embed/${id}`,
    sourceUrl: `https://www.youtube.com/watch?v=${id}`,
    sourceLabel: "Watch on YouTube",
  };
}

export const VIDEOS: Record<string, VideoTutorial> = {
  "Goblet / Back Squat": yt("gcNh17Ckjgg", "How to Properly Squat for Growth — Built With Science"),
  "Back Squat": yt("gcNh17Ckjgg", "How to Properly Squat for Growth — Built With Science"),
  "Goblet Squat": yt("oY5KgFGandc", "The Perfect Goblet Squat — Smart Muscle Lab"),
  "Front Squat": yt("tW2H0Ib_hQw", "Front Squat with Clean Grip — Exercise Guide"),
  "Barbell Bench Press": yt("lWFknlOTbyM", "How to Do the Barbell Bench Press — 2 Minute Tutorials"),
  "DB Bench Press": yt("IN4dEsvSaBA", "Dumbbell Bench Press — Technique & Common Mistakes"),
  "Push-Up / DB Bench": yt("IN4dEsvSaBA", "Dumbbell Bench Press — Technique & Common Mistakes"),
  "Incline DB Press": yt("IdSIo8NurYU", "Incline Dumbbell Press — Build a Bigger Upper Chest"),
  "Overhead Press": yt("nNMR9fRGRjQ", "How to Press — Overhead Press Tutorial (Barbell Logic)"),
  "Pull-Up": yt("Cv2hDedJLl0", "How to Get Your First Pull-Up — 3 Simple Methods"),
  "Pull-Up / Lat Pulldown": yt("Cv2hDedJLl0", "How to Get Your First Pull-Up — 3 Simple Methods"),
  "Parallel-Bar Dip": yt("t2hRyRKOoNw", "How to Do Chest Dips Without Shoulder Pain"),
  "Weighted Dip": yt("t2hRyRKOoNw", "How to Do Chest Dips Without Shoulder Pain"),
  "Romanian Deadlift": yt("Dd0uGhnBTSY", "The Perfect Romanian Deadlift — Smart Muscle Lab"),
  "Bulgarian Split Squat": yt("je7lk51Vl8c", "How to Do a Bulgarian Split Squat — Tutorial & Variations"),
  "Conventional Deadlift": yt("8luF-t9o1AM", "How to Deadlift — Best Setup in Five Easy Steps (Barbell Logic)"),
  "Single-Arm Row": yt("gfUg6qWohTk", "Stop Messing Up Dumbbell Rows — Proper Form (Athlean-X)"),
  "Single-Arm DB Row": yt("gfUg6qWohTk", "Stop Messing Up Dumbbell Rows — Proper Form (Athlean-X)"),
  "Face Pull": yt("ljgqer1ZpXg", "Stop Messing Up Face Pulls — Proper Form (Athlean-X)"),
  "Kettlebell Swing": yt("6A0yJetx7hg", "How to Do a Kettlebell Swing Correctly — PureGym"),
  "Kettlebell swing EMOM": yt("6A0yJetx7hg", "How to Do a Kettlebell Swing Correctly — PureGym"),
  "Low-to-High Cable Fly": {
    title: "Low to High Cable Fly — Upper Chest Tutorial",
    embedUrl: "https://www.youtube.com/embed/2Tu5s-pl1bo",
    sourceUrl: "https://www.youtube.com/shorts/2Tu5s-pl1bo",
    sourceLabel: "Watch on YouTube",
  },
  "Trap Bar Deadlift": {
    title: "Trap Bar Deadlift — Girls Gone Strong",
    embedUrl: "https://www.youtube.com/embed/jhqMjJnpbQk",
    sourceUrl: "https://www.girlsgonestrong.com/videos/strength-training/trap-bar-deadlift/",
    sourceLabel: "Open the Girls Gone Strong guide",
  },
  "Box Jump — Step Down": {
    title: "How to Box Jump — Gym Shorts (Barbell Logic)",
    embedUrl: "https://www.youtube.com/embed/HCIq4Yc4PXs",
    sourceUrl: "https://barbell-logic.com/how-to-box-jump-gym-shorts/",
    sourceLabel: "Open the Barbell Logic guide",
  },
  "Box jump — step down": {
    title: "How to Box Jump — Gym Shorts (Barbell Logic)",
    embedUrl: "https://www.youtube.com/embed/HCIq4Yc4PXs",
    sourceUrl: "https://barbell-logic.com/how-to-box-jump-gym-shorts/",
    sourceLabel: "Open the Barbell Logic guide",
  },
  "90/90 Hip Switches": yt("kvyYhCbOUaQ", "90/90 Hip Rotations (Exercise Library)"),
  "ATG Split Squat": yt("UakE7avTb-s", "HOW TO DO THE ATG SPLIT SQUAT \u2014 Tutorial and progressions from KneesOverToesGuy"),
  "Assault Bike": yt("TnerLPZbStc", "I Tried Dorian Yates Brutal Assault Bike Workout (10 Min Fat Loss)"),
  "B-Stance RDL": yt("au0IqiMQ5ak", "Dumbbell B Stance Romanian Deadlift"),
  "Band Dorsiflexion": yt("SBrHvR0BomM", "Resistance Band Dorsiflexion"),
  "Band Pull-Apart": yt("kZNeqj-wtE0", "How to Do A Band Pull Apart - Posture Exercises - Wellen"),
  "Band-Assisted Pull-Up": yt("N9d2pgjdHHU", "Band-Assisted Pull-Ups \u2013 Build Strength & Master the Movement"),
  "Battle Ropes": yt("7P211KiAUmg", "Battle Ropes for Beginners"),
  "Bear Crawl": yt("sdjX_Jdzgcg", "Bear Crawl - How To Bear Crawl Forward, Backward, Laterally"),
  "Bear Plank Drag": yt("rjc51_oXrqA", "Build a Stronger Runner's Core \u2014 Bear-Plank Cross-Body Drag"),
  "Bench Dip": yt("GM-2zbtkVXY", "How to Perform a Body Weight Bench Dip \u2014 Proper Form"),
  "Bent-Over DB Row": yt("6gvmcqr226U", "How To Do A Dumbbell Bent Over Row"),
  "Bike Intervals": yt("jQkULiZl-3o", "13 MIN Indoor Bike Workout \u2014 30/30 Seated & Standing Intervals for Cardio"),
  "Bird Dog": yt("ZdAHe9_HeEw", "How to do a Bird Dog \u2014 Proper Form & Technique \u2014 NASM"),
  "Book Openers": yt("XwYRaloCdr8", "Thoracic Open Book Stretch"),
  "Butt Kicks": yt("OQtrZe-6uns", "How to Do: BUTT KICKS"),
  "Cable Chop": yt("IsK4lYd1niI", "How to Do Cable Chops with Proper Form (Step-by-Step Tutorial)"),
  "Cable External Rotation": yt("t-KVtqmT2xc", "Abducted shoulder external rotation with cable pulley"),
  "Cable Fly \u2014 Mid Height": yt("tYxbYHT3EAc", "Cable Chest Fly: Perfect Form for All Chest Areas"),
  "Cable Hip Adduction": yt("SIQrpq6YnT8", "How To Do A STANDING CABLE HIP ADDUCTION \u2014 Exercise Demonstration Video and Guide"),
  "Cable Lat Pulldown": yt("SALxEARiMkw", "How to do Lat Pulldowns (AVOID MISTAKES!)"),
  "Cable Y-Raise": yt("oDSGrucETfw", "CABLE Y RAISE"),
  "Cat-Cow": yt("CE_5RWjFA3Q", "How To Do Cat Cow Stretch"),
  "Chest-Supported Row": yt("kNvy2_9Ji2w", "BWS Programs - Dumbbell Chest Supported Row"),
  "Chest-to-Bar Pull-Up": yt("tITm7RLfQUY", "Chest to Bar Pull Up Progression (5 Step)"),
  "Child's Pose \u2014 Side Reach": yt("yM4xJ-9y9B4", "Child's Pose QL Stretch \u2014 Quadratus Lumborum & Lower Back Stretch"),
  "Chin-Up": yt("qV7vOUcUfD4", "How To Do CHIN-UPS: Grip, Weighted Chin-Ups, Programming, & Fixing Common Errors"),
  "Close-Grip Push-Up": yt("SE9798EoUuc", "Close-Grip Push-Ups: Build Stronger Triceps & Chest \u2014 PUSH-UP FOR ALL @All-AgesFitness #PushUps"),
  "Copenhagen Plank": yt("5cTh21BfXzI", "Copenhagen Plank (Exercise Library)"),
  "Cossack Squat": yt("51slmzoEVt8", "How To Do A Cossack Squat"),
  "Couch Stretch": yt("sWquwUNscy0", "Hip Flexor Couch Stretch"),
  "Countermovement Jump": yt("nxPoLPSsqEo", "Countermovement Jump"),
  "Cross-Body Shoulder Stretch": yt("h_5_0zAzU5Y", "How to Do a Cross Body Shoulder Stretch"),
  "Curtsy Lunge": yt("DFP9D8wF5Xw", "Curtsy Lunge Form \u2014 Demo with Dumbbells"),
  "DB Shoulder Press": yt("bmy7tIopNt4", "Standing Dumbbell Shoulder Press (Tutorial + Tips) \u2014 Team Evolve"),
  "Dead Bug": yt("aL0c2eHtu4w", "Dead Bug Exercise"),
  "Dead Hang": yt("urXu-roYGPc", "How to Do a Dead Hang"),
  "Decline Push-Up": yt("QBlYp-EwHlo", "How To Do A Decline Push Up"),
  "Deep Split Squat": yt("3VHrNYFk3fM", "How to Do ATG Split Squats (Full Progression)"),
  "Deep Squat Hold": yt("0XF6oJR0yOc", "How To Do A Deep Squat Hold (Unlock Your Hips & Ankles)"),
  "Deficit Reverse Lunge": yt("BDtm4dYSY_s", "Deficit Reverse Lunge"),
  "Doorway Chest Stretch": yt("bZ-eaBPOGiM", "How to do Doorway Pec Stretch - Flexibility - Wellen"),
  "Downhill Repeats \u2014 Gentle Grade": yt("I77KRM5Q4nQ", "How To RUN DOWNHILL Like A Pro: 7 Form Tips"),
  "Easy Run": yt("vo8kocLRJ8M", "20 Minute Easy Beginner Treadmill Run + How to Run/Form Tips"),
  "Easy Run + Strides": yt("1i2ZPpXtuOk", "How To Run Strides And How They Make You Faster"),
  "Elephant Walk": yt("UiGe2XB9JDk", "30 Day Hamstring Stretch Progress \u2014 Elephant Walk"),
  "Elliptical": yt("aGuNdweKHh0", "How to use the Elliptical Machine"),
  "Farmer Carry": yt("8OtwXwrJizk", "How To Do A Farmer's Walk (Farmer's Carry)"),
  "Figure-4 Stretch": yt("UKt7-27rMKA", "Supine Figure 4 Stretch"),
  "Finger Extensor Band": yt("am23KGEHtUA", "How to Restore Your Hand After an Injury: Finger Extensor Exercises"),
  "Foam-Roll Thoracic Extensions": yt("8sHoYZnfAEw", "Thoracic Spine Extension on Foam Roller"),
  "Front Plank": yt("fqzUlmyTpJk", "How To: Plank \u2014 3 GOLDEN RULES! (MADE BETTER!)"),
  "Front-Foot-Elevated Split Squat": yt("FIqHLG9uZtE", "Bodyweight Front Foot Elevated Split Squat"),
  "Gate Openers / Closers": yt("Ug3rFDzIX6w", "Gate Opener Hip Warm Up"),
  "Goblet Squat Pry": yt("Li6kBsWZKFc", "Goblet Squat \u2014 the Pry Variation"),
  "Good Morning": yt("nWyx81AfTos", "How To Do A Barbell Good Morning"),
  "Half-Kneeling Hamstring Stretch": yt("XFk9fDiNKRA", "How To Do The Kneeling Hamstring Stretch (Proper Hip Hinge)"),
  "Half-Kneeling Hip Flexor Stretch": yt("Bfb-9dIWEr4", "How To: Half Kneeling Hip Flexor Stretch"),
  "Half-Kneeling Press": yt("d3CRIDSCOhw", "Half Kneeling Single Arm DB Shoulder Press (Exercise Library)"),
  "Half-Kneeling Windmill": yt("NhekxAjUyfM", "Full Breakdown: 1/2 Kneeling Windmill: Shoulder/Scapular Stability, Hip & Spine Mobility #windmill"),
  "Hangboard \u2014 Low-Intensity Holds": yt("0OcOaA7nBIk", "6-Minute Protective Finger Training Protocol"),
  "Heel-Elevated Split Squat": yt("3IsrsbbkZPM", "Dumbbell Front Foot Elevated Heel Elevated Split Squat"),
  "High Knees (Easy)": yt("ihc6jBLNQ90", "Running Drills: High Knees"),
  "Hill Sprints": yt("t62tRpLCBaA", "8 Second Hill Sprints \u2014 The Missing Link in Your Training"),
  "Hip Airplane (Supported)": yt("WUQUqSMINXE", "Hip Airplanes (Foam Roll + Wall Assist) Breakdown \u2014 Hip Stability & Rotational Control"),
  "Hip Thrust": yt("29OfN4ztW_g", "Dumbbell Hip Thrust (FULL TUTORIAL) - Glute Exercises for Beginners"),
  "Hollow Hold": yt("EsnM8eBtazU", "Hollow Body Hold - OPEX Exercise Library"),
  "Inchworm to Plank": yt("aFkv2m9FTGs", "How To Do Inch Worm Exercise"),
  "Incline Barbell Press": yt("2jFFCy8JBU8", "How To Do A Barbell Incline Bench Press"),
  "Incline DB Fly": yt("o4J6um6EQEM", "Incline Dumbbell Chest Fly Exercise Demonstration \u2014 Form Tips for Pain Free Movement!"),
  "Incline Squeeze Press": yt("1iQt5BwSWYg", "How To Do A Dumbbell Squeeze Press (incline demo in description)"),
  "Incline Treadmill Walk": yt("NAsObfFJXvE", "How To: Incline Treadmill Walk (12-3-30 Workout)"),
  "Inverted Row": yt("ytFnYaoIkSg", "Inverted Row Exercise Guide \u2014 Proper Form for Back & Upper Body Strength"),
  "Jefferson Curl \u2014 Light": yt("xPApUaKMdhs", "Best Variations of Jefferson Curl (and Why You Should Do Them)"),
  "Jump Rope": yt("uP7SJaCGnK0", "How to Jump Rope for Beginners (Step-by-Step Tutorial to Learn Fast)"),
  "Kettlebell Deadlift": yt("9eVB3V3YFcg", "How to Do a Kettlebell Deadlift (Perfect Form for Beginners)"),
  "Knee-to-Wall Ankle Mobility": yt("CRgmHELYh3A", "Knee to Wall Ankle Mobilization \u2014 Improve Ankle Mobility & Dorsiflexion"),
  "Landmine Press": yt("iZp_3GJtjLE", "Landmine Press: Stop Leaning Into the Bar"),
  "Lateral Bound": yt("AmbP3BvYWwY", "How to Do Lateral Bounds (BKA) \u2014 Medbridge"),
  "Lateral Lunge": yt("b4g3_2p9ygc", "How To Do Lateral Lunges - Strength Exercise - Wellen"),
  "Lateral Step-Down": yt("B3B-c329rUY", "Lateral Step Down"),
  "Lateral Step-Up": yt("R3kqGi8y43s", "Lateral Step Ups"),
  "Leg Swings Front-to-Back": yt("gY6TczGpe4c", "Leg Swings"),
  "McGill Curl-Up": yt("6IMsgZLM-jw", "McGill Curl Up (with & without hands in low back)"),
  "Meadows Row": yt("EsmIWi_0lio", "Exercise Index - Meadows Row"),
  "Med-Ball Chest Pass": yt("GXeuhzDd0po", "Med Ball Chest Pass: Quick Throws with a Rebound Wall"),
  "Med-Ball Slam": yt("LLIRGi1LRRQ", "Why Everyone Should Do Medicine Ball Slams! (Reverse Vertical Jump??)"),
  "Neutral-Grip Pull-Up": yt("A3kl7Do0a3g", "How to Do Neutral Grip Pullups \u2014 Perfect Form in 30 Seconds"),
  "Nordic Curl (Assisted)": yt("bbABdNcyRXA", "Nordic Curl Tutorial"),
  "Overhead Triceps Stretch": yt("yc0YtAluQxA", "Overhead Triceps Stretch"),
  "Pallof Press": yt("YI4Yewxn_sg", "Pallof Press Step\u2011By\u2011Step (Band Core Exercise for Stability + Back Support)"),
  "Pendlay Row": yt("cYVkgmPqRMw", "Pendlay Row \u2014 Olympic Weightlifting Exercise Library"),
  "Peterson Step-Up": yt("iWsDHpxLMRs", "Peterson Step-up progressions"),
  "Pigeon Stretch": yt("ZYhboZLKwes", "Pigeon Stretch- Los Altos, CA"),
  "Pike Push-Up": yt("XckEEwa1BPI", "How to do a Pike Push-Up"),
  "Plank Shoulder Taps": yt("JO9ao7HTLmI", "How to Do Shoulder Taps in a Plank"),
  "Pogo Hops": yt("c2LBofIzUqs", "How To Do Pogo Hops \u2014 Exercise Demonstration Video and Guide"),
  "Prone Press-Up": yt("Z1IM_NDRWn4", "Prone Press Up"),
  "Prone Trap Raise": yt("_7ToR-9HVgk", "Prone Lower Trap Raise"),
  "Push Press": yt("HKx22sWywxc", "How To Do A Barbell Push Press"),
  "Push-Up": yt("MO10KOoQx5E", "The Perfect Push-Up To Build Muscle (AVOID THESE MISTAKES!)"),
  "Quadruped Thoracic Rotations": yt("AzCghjjWt5k", "Quadruped Thoracic Rotation for Spine Mobility"),
  "Rear-Delt Fly": yt("zA-vK74AgEc", "Dumbbell Bent Over Rear Delt Fly"),
  "Reverse Lunge": yt("t88jlMKKvrU", "Reverse Lunges: How to Do Them Correctly for Stronger Legs \u2014 Mobile Physiotherapy"),
  "Reverse Wrist Curl": yt("fs1B9M5yZj4", "Strengthen your forearm extensors with the Reverse Wrist Curl (Dumbbell/EZ Bar) [Trainer Itoi]"),
  "Reverse-Grip DB Press": yt("sx3DPHEV9cc", "Reverse Grip Incline Press (Dumbbell)"),
  "Ring Dip": yt("EyA7h8zCmkQ", "Ring Dip Tutorial \u2014 With Progressions"),
  "Rower Intervals": yt("mhKhXjIPxr0", "Perfect Rowing Technique \u2014 6 Movements Every Rower Needs to Know"),
  "Scap Push-Ups": yt("iQP1BBmwAgg", "Scapula Push Up"),
  "Scapular Pull-Up": yt("V0hzdT1CZnk", "Dead Hang Scapula Pulls Tutorial"),
  "Seated Cable Row": yt("CsROhQ1onAg", "Seated Cable Row \u2013 Full Video Tutorial & Exercise Guide"),
  "Seated Calf Raise": yt("3ZRe_QpvRPg", "How To Do A Seated Calf Raise"),
  "Seated Forward Fold": yt("EL0A8h92J9s", "Seated Forward Fold"),
  "Seated Spinal Twist": yt("4SpZmP38Kok", "Seated Spinal Twist The third move to free the upper back."),
  "Shoulder CARs": yt("CLWFwun1BfQ", "Controlled Articular Rotations (CARs) - Shoulder"),
  "Side Plank": yt("kSjoym54o94", "Side Plank Tutorial \u2013 Fix Your Form & Activate Your Glute Med"),
  "Side Plank with Leg Lift": yt("DyEBBcz0EYI", "Side Plank with Leg Raise"),
  "Side-Lying Hip Abduction": yt("1HBiQCuhzrE", "How To Do A Side-Lying Hip Abduction - Strength Exercises - Wellen"),
  "Side-Lying Hip Adduction": yt("lhwT35sshrI", "Side Lying Hip Adduction"),
  "Single-Arm Cable Fly": yt("PM9c6QwW2lY", "Single-Arm Cable Chest Fly (Right) - Proper Form & Technique \u2014 ATLETICA"),
  "Single-Arm Cable Pulldown": yt("Z8rRXj90ewE", "4 Single-Arm Lat Pulldown Mistakes (And How to Fix Them!)"),
  "Single-Leg Balance Reach": {
    title: "Single-Leg Balance Reach | Build Stability, Control & Injury Resilience",
    embedUrl: "https://www.youtube.com/embed/tswdPkUgXOM",
    sourceUrl: "https://www.youtube.com/shorts/tswdPkUgXOM",
    sourceLabel: "Watch on YouTube",
  },
  "Single-Leg Calf Raise": yt("8HJkY1RotR0", "Single Leg Calf Raise \u2014 Build Balanced Calf Strength"),
  "Single-Leg Hip Thrust": yt("s52pE4DvdAc", "Single Leg Barbell Hip Thrust \u2013 Glute Strength & Unilateral Power"),
  "Single-Leg Hop to Stick": yt("I9FuUUPT0vE", "Exercises with an Athletic Trainer: Single Leg Hop Diagonal Hop and Stick"),
  "Single-Leg Long-Lever Bridge Hold": yt("ZWex4C3j_4w", "Bench Single-Leg Long Lever Hip Press"),
  "Single-Leg RDL": yt("9mrk4K_wflY", "How to do a Barbell Single-Leg Romanian Deadlift (RDL)"),
  "Skater Squat": yt("OqOE_YW6QcA", "Skater Squat - Proper Form & Technique \u2014 ATLETICA"),
  "Ski Hops": yt("9_jLW6VkU8A", "Speed Skaters Exercise (Skater Hops): Proper Form"),
  "Ski-Erg Intervals": yt("P7qpoJmX91I", "SkiErg Technique (4 Steps)"),
  "Sled Push": yt("YJbKlXj4WhI", "Sled Push \u2014 Proper Form Tutorial for Power & Conditioning"),
  "Slider Leg Curl": yt("jSBhCqWRCe0", "Single Leg Floor Slider Leg Curl (Exercise Library)"),
  "Sliding Lateral Lunge": yt("aLPZOWWrFwo", "Floor slider lateral lunge"),
  "Slow Eccentric Step-Down": yt("d93bbZvxe_w", "Step Down Tutorial - Proper Form and Technique"),
  "Spanish Squat": yt("3igyh6eqGvc", "Spanish Squat Tutorial"),
  "Split Squat": yt("xXjYCHPosEI", "Body Weight Split Squat"),
  "Squat-to-Stand": yt("UBn54JasK2U", "How to do: Squat to stand"),
  "Standing Calf Raise": yt("MAMzF7iZNkc", "Standing Calf Raises - Calves Exercise - Bodybuilding.com"),
  "Standing Forward Fold": yt("goN4rWbQUn4", "Standing Forward Fold - Stretch Hamstrings and Lower Back"),
  "Step-Up": yt("d4p6Jy6KUO4", "How To PROPERLY Perform Step Ups \u2014 3 Muscle Gain Variations Included"),
  "Strap Hamstring Stretch": yt("LY_VQkm2yrk", "How to do a Hamstring Stretch with Strap - Flexibility - Wellen"),
  "Suitcase Carry": yt("Zg6OfPPbhIM", "How To: Suitcase Carry"),
  "Supine Spinal Twist": yt("mNdJti7ZwKI", "Supine Spinal Twist for Spine Mobility"),
  "T-Bar Row": yt("TZfFY_5VyWQ", "T-Bar Row Form \u2014 Science-Based Back Workout"),
  "Tempo Run": yt("LJQrbHPPSYo", "Tempo Run: What it is and how to perform this fundamental workout for every runner."),
  "Terminal Knee Extensions (Band)": yt("F1uLWqROsaE", "TKE (Terminal Knee Extension) \u2014 Olympic Weightlifting Exercise Library"),
  "Thoracic Windmill": yt("HMwSlUVmF3M", "World's Greatest Stretch with Thoracic Rotation"),
  "Thread the Needle": yt("fXmOltMedzE", "Thread the Needle"),
  "Tib Bar Raises": yt("U2jY8l-6VOA", "Tib Bar Toe Raises"),
  "Tibialis Raises": yt("VzIcGAgBiaM", "Tibialis Wall Raises (Exercise Demo)"),
  "Turkish Get-Up": yt("lpltjWHd0ek", "The Turkish Get-Up: The Ultimate Tutorial"),
  "VO2 Intervals": yt("6vphcW5W1Yo", "How to Become a FASTER Runner? Interval Training!"),
  "Walking Lunge with Rotation": yt("CCK1oPby0Bg", "Lunge with Rotation"),
  "Wall Sit": yt("XULOKw4E4P4", "How to Do a Wall Sit \u2014 Thighs Workout"),
  "Wall Slides": yt("GLty-L_JxXk", "Wall Slides"),
  "Weighted Push-Up": yt("weA_r9RT0ds", "How to Progress with Weighted Push-Ups \u2014 Weighted Calisthenics"),
  "Wide-Grip Cable Row": yt("y7h823PdWIY", "How To: Wide Grip Seated Cable Row"),
  "World's Greatest Stretch": yt("w4n6iZeYS9w", "World's Greatest Stretch"),
  "Wrist Curl": yt("3VLTzIrnb5g", "Wrist Curls"),
  "Wrist Rocks & Circles": yt("T9iDur3uxso", "10 Minute Wrist Flexibility Routine! (FOLLOW ALONG)"),
  "Y-Raise": yt("QjrusBoBEZA", "Dumbbell Y Raise"),
  "Z Press": yt("V9qaD0dj5LU", "Barbell Z-Press \u2014 Core Stability & Overhead Strength"),
  "Decline Single-Leg Squat": yt("OMPgl9cVzTw", "Single Leg Squat on Slant Board"),
  "Ski Tuck Hold": {
    title: "Hippity Hop to Tuck Hold Intervals \u2014 Mountain Athletics",
    embedUrl: "https://www.youtube.com/embed/tmzdXTf3I_k",
    sourceUrl: "https://www.backcountryplanet.com/ski-training-workouts-from-mountain-athletics",
    sourceLabel: "Open the Mountain Athletics guide",
  },
  "Lateral Shuffles": {
    title: "Lateral Shuffles \u2014 Warm-Up for Hip Activation & Lateral Movement Control",
    embedUrl: "https://www.youtube.com/embed/nEQ-rOkdjg8",
    sourceUrl: "https://www.youtube.com/shorts/nEQ-rOkdjg8",
    sourceLabel: "Watch on YouTube",
  },
  "Dumbbell Biceps Curl": yt("d_TfENBv38s", "How To: Standing Dumbbell Bicep Curl"),
  "Hammer Curl": yt("zC3nLlEvin4", "Hammer Curls: Proper Form"),
  "Cable Curl": yt("NFzTWp2qpiE", "How To Do Cable Bicep Curls - Full Video Tutorial and Step-by-Step Guide"),
  "Cable Triceps Pushdown": yt("x-VNfcKPyxQ", "Cable Tricep Pushdown: Straight Bar Form & Techniques/ Gym Exercise Library"),
  "Overhead Cable Triceps Extension": yt("1657VVZi0Ms", "Overhead Triceps Extension: Cable Form"),
  "EZ-Bar Curl": yt("4SoIiWsaDCw", "EZ Bar Curl"),
  "Incline DB Curl": yt("DCe8f6vMe9A", "Stop Screwing Up Incline Dumbbell Curls (PROPER FORM!)"),
  "Lateral Raise": yt("hcZqDScBbVY", "Lateral Raises: Form, Muscles Worked and How to Progress"),
};
// ---------- video lookup ----------
// Plans name the same move several ways: case variants, tempo or
// implement variants, combos, and session names (run days, conditioning
// choices). VIDEO_ALIASES maps those display names to the canonical
// VIDEOS entry for the same movement, so every exercise and every swap
// resolves to a tutorial. An alias always points at the same movement
// with a different tempo, implement, stance, or setting \u2014 never at a
// different exercise.
const VIDEO_ALIASES: Record<string, string> = {
  "Cable Lateral Raise": "Lateral Raise",
  "Feet-Elevated Push-Up": "Decline Push-Up",
  "Decline Push-Up Hold": "Push-Up",
  "Reverse Lunge \u2014 Slow Lower": "Reverse Lunge",
  "Split Squat \u2014 Slow Lower": "Split Squat",
  "Split Squat Hold (Lunge Hold)": "Split Squat",
  "Spanish Squat Hold": "Spanish Squat",
  "Arm Swings": "Shoulder CARs",
  "Lying Y Stretch": "Wall Slides",
  "Calf Stretch — Straight & Bent Knee": "Knee-to-Wall Ankle Mobility",
  "Soleus Stretch": "Knee-to-Wall Ankle Mobility",
  "Standing Calf Stretch": "Knee-to-Wall Ankle Mobility",
  "90/90 Hold": "90/90 Hip Switches",
  "90/90 Lift-Offs": "90/90 Hip Switches",
  "Copenhagen Plank / Side Plank Leg Lift": "Copenhagen Plank",
  "Cable Chop / Med-Ball Slam": "Med-Ball Slam",
  "Cable Single-Leg RDL": "Single-Leg RDL",
  "Single-Leg RDL Reach (Bodyweight)": "Single-Leg RDL",
  "Slow Eccentric Step-Downs": "Slow Eccentric Step-Down",
  "Lateral Step-Downs": "Lateral Step-Down",
  "Slow Calf Raises": "Standing Calf Raise",
  "Standing DB Calf Raise": "Standing Calf Raise",
  "Deficit Calf Raise": "Standing Calf Raise",
  "Single-Leg Calf Raise Hold": "Single-Leg Calf Raise",
  "Bent-Knee Calf Raise": "Seated Calf Raise",
  "Wall Toe Raises": "Tibialis Raises",
  "Kettlebell Carry Medley": "Farmer Carry",
  "Bodyweight Good Morning": "Good Morning",
  "Ankle Rocks": "Knee-to-Wall Ankle Mobility",
  "Knee-Over-Toe Ankle Rocks": "Knee-to-Wall Ankle Mobility",
  "Wall Ankle Mobilization": "Knee-to-Wall Ankle Mobility",
  "Ski-Stance Ankle Rocks": "Knee-to-Wall Ankle Mobility",
  "Leg Swings Side-to-Side": "Leg Swings Front-to-Back",
  "Cossack Squat Rocks": "Cossack Squat",
  "Bike Sprints": "Bike Intervals",
  "Bike or Rower": "Bike Intervals",
  "Easy Bike": "Bike Intervals",
  "Bike \u2014 Zone 2 Swap": "Bike Intervals",
  "Sled Push (Light) or Bike Intervals": "Sled Push",
  "Sled Push + Carry Medley": "Sled Push",
  "Elliptical \u2014 Zone 2": "Elliptical",
  "Easy Walk": "Incline Treadmill Walk",
  "Easy Long Run": "Easy Run",
  "Easy Shakeout Run": "Easy Run",
  "Flat Trail Run": "Easy Run",
  "Treadmill Run": "Easy Run",
  "Treadmill Session": "Easy Run",
  "Track Session": "VO2 Intervals",
  "Easy Row": "Rower Intervals",
  "Easy Row \u2014 Zone 2": "Rower Intervals",
  "Rower or Ski-Erg": "Rower Intervals",
  "Easy Run + Strides + Hill Sprints": "Hill Sprints",
  "Landing Sticks": "Single-Leg Hop to Stick",
  "Low Box Step-Off & Stick": "Single-Leg Hop to Stick",
  "Wall Hamstring Stretch": "Strap Hamstring Stretch",
  "Single-Leg Balance": "Single-Leg Balance Reach",
  "Light Pogo Hops": "Pogo Hops",
};

function normVideoName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

const VIDEO_BY_NORM = new Map(
  Object.entries(VIDEOS).map(([k, v]) => [normVideoName(k), v] as const),
);
const VIDEO_ALIAS_BY_NORM = new Map(
  Object.entries(VIDEO_ALIASES).map(
    ([k, v]) => [normVideoName(k), normVideoName(v)] as const,
  ),
);

export function videoFor(name: string): VideoTutorial | undefined {
  const direct = VIDEOS[name];
  if (direct) return direct;
  const n = normVideoName(name);
  const byNorm = VIDEO_BY_NORM.get(n);
  if (byNorm) return byNorm;
  const target = VIDEO_ALIAS_BY_NORM.get(n);
  return target ? VIDEO_BY_NORM.get(target) : undefined;
}

// ---------- how-to cues ----------
// Short form instructions for every exercise in the program, keyed by the
// exact exercise name (swaps included). Shown in the UI under "How to".

export const HOW_TO: Record<string, string> = {
  "Barbell Bench Press": "Eyes under the bar, shoulder blades pinched back and down into the bench, feet planted. Unrack over your shoulders, lower the bar under control to mid-chest with elbows about 45–75° from your torso, touch lightly without bouncing, then press up and slightly back to lockout. Use a spotter or safety arms for heavy sets.",
  "Pull-Up": "Overhand grip just outside shoulder width. Start from a dead hang, pull your shoulder blades down first, then drive your elbows toward your ribs until your chin clears the bar. Lower slowly to a full hang — no swinging or kicking.",
  "Chin-Up": "Underhand grip, shoulder width. Dead hang, shoulder blades down, pull until your chin clears the bar, lower slowly. More biceps help than a pull-up, same full range.",
  "Neutral-Grip Pull-Up": "Palms facing each other. Dead hang, pull your chest toward the handles, elbows driving down close to your body. Lower to a full hang every rep — often the most shoulder-friendly grip.",
  "Band-Assisted Pull-Up": "Loop a band over the bar and put one knee or foot in it — just enough help to get full-range reps. Dead hang at the bottom, chin over the bar at the top, slow lower. Use a thinner band as you get stronger.",
  "Cable Lat Pulldown": "Cable station, grip just outside shoulder width. Sit tall, pull the bar to your upper chest driving elbows down, then return slowly to a full stretch. No swinging or leaning way back — cables, full control.",
  "Single-Arm Cable Pulldown": "One handle on a high cable, kneel or sit tall. Pull the elbow down to your ribs with a slight lean toward the working side, full stretch at the top. Keep the free shoulder down.",
  "Weighted Dip": "Same dip, with a belt, vest, or a dumbbell between your feet. Forward lean for chest, strict control, upper arms to parallel. Only add load when bodyweight sets of 8 are clean and pain-free.",
  "Ring Dip": "Rings turned slightly out, wrists over the rings. Lower with control, rings close to your body, until your shoulders are just below elbow height, then press up and turn the rings out at the top. Much less stable than bars — earn it with bar dips first.",
  "Bench Dip": "Hands on a bench behind you, feet on the floor (or elevated to make it harder). Lower until your upper arms are near parallel, elbows tracking back, then press up. Keep your back close to the bench and stop if the front of your shoulder pinches.",
  "Incline Barbell Press": "Bench at 30–45°. Grip just wider than shoulders, shoulder blades set. Lower the bar to your upper chest just below the collarbone, press up and slightly back. If the bench feels too steep, the front delts take over — 30° is the sweet spot for upper chest.",
  "Reverse-Grip DB Press": "Dumbbells with an underhand (palms-up) grip on a flat or slight-incline bench. The grip shifts work toward the upper chest. Lower with control — the weights feel less stable this way, so start light.",
  "Incline DB Fly": "Bench at 30°, dumbbells over your upper chest, palms facing each other. Open your arms wide in an arc with a soft, fixed elbow bend until you feel a chest stretch, then hug them back together over your upper chest.",
  "Single-Arm Cable Fly": "One low or mid cable handle. Stand in a split stance, sweep the handle up and across toward your upper chest with a soft elbow bend, squeeze, then return slowly. One side at a time exposes left-right imbalances.",
  "Cable Fly — Mid Height": "Cables at shoulder height. Split stance, soft elbow bend, sweep the handles together in front of your chest in a wide arc, squeeze, return slowly to a stretch.",
  "Incline Squeeze Press": "On an incline bench, press two dumbbells together hard the whole set — lower them as one unit to your upper chest and press up, never letting the squeeze go. Constant tension on the inner and upper chest.",
  "Low-to-High Cable Fly": "Pulleys at the lowest setting. Split stance, chest up, soft fixed elbow bend. Sweep the handles up and in until they meet at upper-chest height, squeeze hard, then lower slowly to a comfortable stretch. Light weight, strict path — swinging means it's too heavy.",
  "Low-to-High Cable Press": "Pulleys low, press the handles up and together at a 45° angle like an incline press with cables. Constant tension through the whole rep — the cable version of an incline press for the upper chest.",
  "Wide-Grip Cable Row": "Wide bar or two handles on a seated cable. Sit tall, pull to your upper stomach with elbows flaring about 45°, shoulder blades together, return slowly to a full stretch.",
  "Standing DB Calf Raise": "Dumbbells at your sides, balls of your feet on a step edge if you have one. Rise slowly onto your toes, pause, lower over 3 seconds into a full stretch. Full range beats heavy weight.",
  "Kettlebell Deadlift": "Kettlebell between your feet, hinge back with a flat, braced back and grip the handle with both hands, lats tight. Push the floor away and stand tall, squeezing glutes — hamstrings and glutes lift, the back just stays stiff and neutral. The hinge pattern with a friendlier load than a barbell — perfect for volume and carries days.",
  "Goblet Squat": "Hold a dumbbell or kettlebell vertically at your chest, elbows tucked. Feet just outside shoulder width. Brace and squat down between your heels, knees tracking over toes, chest tall. Drive through the whole foot to stand.",
  "Turkish Get-Up": "Lie on your back, kettlebell pressed up in one hand, same-side knee bent. Roll to your elbow, then hand, bridge your hips, sweep the free leg back to a kneel, stand up — eyes on the bell the whole way. Reverse every step to come down. Slow, light, perfect reps.",
  "Kettlebell Swing": "Hinge, don't squat. Hike the bell back between your legs like a football snap, then snap your hips forward to float it to chest height — arms are just ropes. Let it fall, hinge late, and repeat. Back stays flat and neutral throughout — if your lower back does the lifting or starts to ache, the hinge timing is off or the bell is too heavy; reset with kettlebell deadlifts. Lats tight, power from the hips and hamstrings.",
  "Kettlebell Carry Medley": "Suitcase carry: one kettlebell at your side, walk tall and level without leaning away. Then kettlebell deadlifts: hinge, grip, stand tall. Grip, trunk, and hinge endurance in one block.",
  "Med-Ball Chest Pass": "Stand a few feet from a sturdy wall, ball at your chest. Step in and throw it hard into the wall with both hands, catch the rebound, reset, repeat. Every rep maximal intent, full recovery between reps.",
  "Box Jump — Step Down": "Stand close to a low box in your deadlift stance. Dip quickly, swing your arms, and jump up, landing full-footed and soft in your squat stance on top. Stand tall, then step down one foot at a time — never jump down.",
  "Decline Push-Up Hold": "Feet elevated, hands on the floor, body in one straight line. Hold the top, or hover an inch off the floor, breathing steadily. Upper-chest and shoulder stability under tension.",
  "Conventional Deadlift": "Bar over midfoot, shins an inch away. Grip just outside your legs, bring shins to the bar, squeeze your chest up to set a flat back, take a big breath, then push the floor away and drag the bar up your legs to a tall lockout. Lower by pushing hips back first.",
  "Goblet / Back Squat": "Feet shoulder-width, toes slightly out. Brace, sit down between your heels keeping your chest up and knees tracking over toes. Drive through the whole foot to stand.",
  "Back Squat": "Bar on your upper back (not your neck), hands pulling it down tight, big brace. Feet shoulder-width, toes slightly out. Sit down between your heels, chest up, knees tracking over toes, to at least parallel. Drive through the whole foot to stand. Rack in a power rack with safety arms set just below your lowest position.",
  "Good Morning": "Bar on your upper back like a squat, feet hip-width, soft knees. Hinge by pushing your hips straight back with a flat, braced back until the hamstrings load hard, then stand tall by driving the hips through. Light weight, strict hinge — this is an RDL pattern standing up, not a back bend.",
  "Slow Eccentric Step-Down": "Stand on a low step, one foot near the edge. Lower over 3 seconds by bending the standing knee, tap the free heel lightly on the floor, then step back up with the other leg. Keep the knee tracking over the toes, hips level.",
  "Lateral Step-Down": "Stand sideways on a step. Lower sideways over 3 seconds, tapping the free heel to the floor while the standing knee tracks over the toes. Hips stay level — don't let the pelvis drop.",
  "Reverse Lunge — Slow Lower": "Step back into a lunge, taking 3 seconds to lower until the back knee hovers. Front shin stays fairly vertical, knee tracking over toes. Drive through the front foot to stand.",
  "Spanish Squat": "Loop a band behind your knees, anchored in front. Sit back into a squat keeping shins vertical and torso upright, 3 seconds down. The band lets the quads do the work with less knee stress.",
  "Peterson Step-Up": "Stand on a low step with the other foot's heel raised behind you. Press through the ball of the standing foot to straighten the knee fully, then lower slowly. Small range, all quad control.",
  "Deficit Reverse Lunge": "Stand on a small plate or step. Step back off it into a deep reverse lunge, 3 seconds down, front knee tracking over toes. Drive through the front foot to return.",
  "Heel-Elevated Split Squat": "Heels on a small plate, feet staggered. Lower straight down over 3 seconds, front knee travelling forward over the toes, torso tall. Press through the front foot to stand.",
  "Single-Arm Row": "Free hand and knee on a bench, back flat. Pull the dumbbell to your hip, elbow close to your body, pause, lower slowly. No twisting through the torso.",
  "Chest-Supported Row": "Lie face-down on an incline bench, dumbbells hanging. Row them to your ribs, squeezing shoulder blades together, lower slowly. The bench keeps your lower back out of it.",
  "Seated Cable Row": "Sit tall, slight bend in the knees. Pull the handle to your stomach, chest up, shoulder blades together. Reach forward under control on the way back without rounding.",
  "Bent-Over DB Row": "Hinge to about 45°, back flat, dumbbells hanging. Row one to your hip at a time, elbow close, torso still. Lower fully between reps.",
  "Meadows Row": "Stand beside a landmine bar, hinge over it. Grip the thick end and row to your hip, elbow flaring slightly out. Big stretch at the bottom, hard squeeze at the top.",
  "T-Bar Row": "Chest up, hinged over the T-bar. Pull the handles to your stomach, shoulder blades together, lower under control. Keep your back flat throughout.",
  "Push-Up / DB Bench": "Push-up: straight line head to heels, lower chest to a fist's height, press up. Or DB bench: dumbbells over your chest, lower to chest level with control, press up and slightly in.",
  "DB Bench Press": "Lie on a bench, dumbbells over your chest. Lower them to chest level, elbows about 45° from your body, then press up and slightly together.",
  "Incline DB Press": "Bench at 30–45°. Press dumbbells up over your upper chest, lower with control to chest level. Elbows about 45° from your torso.",
  "Weighted Push-Up": "Plate or vest on your upper back. Body in one straight line, lower chest to a fist's height, press up hard. If your hips sag, the weight is too much.",
  "Floor Press": "Lie on the floor, dumbbells or bar in hand. Lower until your upper arms touch the floor, pause briefly, press up. Great for controlled, shoulder-friendly pressing.",
  "Parallel-Bar Dip": "Grip the bars, lean slightly forward. Lower until shoulders are just below elbow height, then press up. Keep it pain-free — stop the depth if shoulders complain.",
  "Romanian Deadlift": "Soft knees, hinge by pushing your hips back, bar sliding down your thighs. Keep your back flat and neutral the whole rep — brace your trunk, chest proud, chin tucked slightly. You should feel a strong stretch load in the hamstrings, not a pull in your lower back. Stop the descent when your hips stop moving back (that's your current hamstring range — it grows over time), then stand tall by driving the hips through. If your back starts to round or ache, the bar has gone too low or too heavy: shorten the range and lighten the load.",
  "Lateral Lunge": "Step wide to the side, sit into that hip with the knee tracking over the toes, other leg straight. Push through the bent leg to return. Depth improves over time — don't force it.",
  "Cossack Squat": "Wide stance. Shift all your weight to one leg and squat deep, the other leg straight with toes pointing up. Sit into the heel, chest up. Alternate sides.",
  "Lateral Step-Up": "Stand beside a step. Place the near foot on it and step up sideways, driving through that leg without pushing off the floor leg. Lower slowly.",
  "Curtsy Lunge": "Step one leg back and across behind the other, like a curtsy. Lower with control, front knee tracking over toes, then drive through the front leg to stand.",
  "Skater Squat": "Stand on one leg, other leg bent behind you. Squat down on the standing leg, reaching the back knee toward a pad behind you, arms counterbalancing forward. Drive up through the standing leg.",
  "Sliding Lateral Lunge": "One foot on a slider or towel. Slide that foot out to the side while the standing leg bends, then pull yourself back in with the standing leg's inner thigh and glute.",
  "Face Pull": "Cable at face height with a rope. Pull toward your forehead, hands ending beside your ears, elbows high, thumbs toward you. Squeeze the rear shoulders, return slowly.",
  "Band Pull-Apart": "Band at chest height, arms straight in front. Pull the band apart to your chest by squeezing your shoulder blades together. Keep ribs down, no shrugging.",
  "Rear-Delt Fly": "Hinged over or on an incline bench, light dumbbells. Open your arms out to the sides like wings, slight elbow bend, pause, lower slowly.",
  "Cable External Rotation": "Elbow pinned to your side at 90°, towel between elbow and ribs. Rotate your forearm outward against the cable, slowly, without the elbow drifting.",
  "Y-Raise": "On an incline bench face-down, or hinged. Raise light dumbbells up and out into a Y overhead, thumbs up. Slow and controlled — this is a small-muscle drill.",
  "Prone Trap Raise": "Face-down on an incline bench. Raise light weights out to the sides at about 45° (a T/Y mix), squeezing between the shoulder blades. Lower slowly.",
  "Trap Bar Deadlift": "Stand inside the trap bar, grip the handles. Brace hard — ribs down, lats tight, back flat and neutral — push the floor away, stand tall squeezing glutes. Hinge back down with control, hips travelling back so the hamstrings and glutes do the work. Keep the bar path straight; if your lower back rounds or takes over, lighten the load.",
  "Pull-Up / Lat Pulldown": "Pull-up: full hang, pull your chest to the bar, lower slowly. Pulldown: grip wide, pull the bar to your upper chest, leaning back only slightly. Full stretch at the top every rep.",
  "Lat Pulldown": "Grip just outside shoulder width. Pull the bar to your upper chest, driving elbows down, then return slowly to a full stretch. No swinging.",
  "Assisted Pull-Up": "Use a band or machine to offset just enough weight. Full hang at the bottom, chest to the bar at the top, slow lower. Reduce assistance as you get stronger.",
  "Neutral-Grip Pulldown": "Palms facing each other on a V-handle. Pull to your upper chest, elbows driving down close to your body, full stretch at the top.",
  "Inverted Row": "Under a bar at waist height, body straight, heels on the floor. Pull your chest to the bar, squeeze shoulder blades, lower slowly. Walk feet forward to make it harder.",
  "Single-Arm Lat Pulldown": "One handle, sit tall. Pull the elbow down to your ribs, slight lean toward the working side, full stretch at the top. Keep the other shoulder down.",
  "Chest-to-Bar Pull-Up": "Strict pull-up, no kip: pull until your upper chest touches the bar, pause, lower to a dead hang. Fewer, perfect reps beat sloppy volume.",
  "Bulgarian Split Squat": "Rear foot elevated on a bench, front foot well forward. Lower straight down, front knee tracking over toes, torso tall. Drive through the front foot. Most of your weight stays on the front leg.",
  "Reverse Lunge": "Step back into a lunge, both knees near 90°, torso tall. Drive through the front foot to stand. Easier on the knee than stepping forward.",
  "Step-Up": "Full foot on a box. Drive through that leg to stand tall on the box without pushing off the floor leg. Lower slowly — the down is half the exercise.",
  "Split Squat": "Long staggered stance, torso tall. Lower straight down until the back knee hovers, then drive up through the front foot. All reps on one side, then switch.",
  "Front-Foot-Elevated Split Squat": "Front foot on a small plate. Lower straight down — the elevation lets the front knee travel further forward for a deeper quad and ankle stretch. Torso tall.",
  "Overhead Press": "Bar or dumbbells at shoulder height. Brace glutes and ribs down, press overhead until arms are straight, head through at the top. Lower to the shoulders with control.",
  "DB Shoulder Press": "Dumbbells at shoulder height, palms in or forward. Press up until arms are straight, keeping ribs down. Lower slowly to ear level.",
  "Landmine Press": "Barbell anchored in a corner, held at shoulder height. Press up and forward at an angle, one arm at a time. Shoulder-friendly pressing that also challenges your core.",
  "Half-Kneeling Press": "One knee down, press with the opposite arm. Brace hard — your core stops you leaning. Great for shoulder strength plus stability.",
  "Pike Push-Up": "Down-dog position, hips high. Bend the elbows to lower the top of your head toward the floor, then press up. Bodyweight overhead pressing.",
  "Z Press": "Sit on the floor, legs straight and wide, dumbbells or bar at shoulders. Press overhead without leaning back — no leg drive, all shoulders and trunk.",
  "Push Press": "Dip slightly through the knees, then drive the bar overhead using leg power, locking out with straight arms. Lower to the shoulders under control. Heavier overhead work.",
  "Single-Leg RDL": "Stand on one leg, hinge at the hip, other leg reaching back in line with your torso. Keep hips square, slight knee bend, back flat and neutral — the movement comes from the hip, not from rounding the spine. Feel the standing hamstring load and stretch; go only as far as you can keep a flat back. Use support or light weight until balance is solid.",
  "Cable Single-Leg RDL": "Cable low, held in the hand opposite the standing leg. Hinge on one leg, letting the cable guide the path. Hips square, slow return.",
  "B-Stance RDL": "One foot forward taking most of the weight, the other toe down behind as a kickstand. Hinge with a flat, braced back and load the front leg's hamstring — stop when the hips stop moving back rather than rounding down for more range. Nearly single-leg work with training wheels.",
  "Slider Leg Curl": "Lie on your back, heels on sliders, hips lifted. Slide your heels out slowly, then curl them back in by digging the heels down. Keep hips up the whole set.",
  "Single-Leg Hip Thrust": "Upper back on a bench, one foot planted, other leg lifted. Drive through the planted heel to lift your hips level, squeeze the glute, lower slowly.",
  "Nordic Curl (assisted)": "Kneel on a pad, heels anchored, band or hands ready to assist. Lower your straight body toward the floor as slowly as you can, catch yourself, push back up. Even a few inches of control counts.",
  "Copenhagen Plank": "Side plank with your top leg resting on a bench at the knee or foot, bottom leg hanging or tucked. Hold hips up and level — the inner thigh of the top leg does the work.",
  "Copenhagen plank": "Side plank with your top leg resting on a bench at the knee or foot, bottom leg hanging or tucked. Hold hips up and level — the inner thigh of the top leg does the work.",
  "Side Plank with Leg Lift": "Side plank on your forearm, body in one line. Lift the top leg up and hold, or pulse it slowly. Keep hips stacked and still.",
  "Cable Hip Adduction": "Cable low, attached to the ankle nearest the machine. Sweep that leg across in front of your body against the resistance, standing tall on the other leg.",
  "Side-Lying Hip Adduction": "Lie on your side, top leg bent with foot on the floor in front. Lift the straight bottom leg up toward the ceiling in small, controlled reps.",
  "Tibialis Raises": "Back against a wall, feet a step out. Lift your toes and forefeet up toward your shins as high as you can, lower slowly. Burns the front of the shin — that's the point.",
  "Wall Toe Raises": "Back against a wall, feet a step out. Lift your toes and forefeet up toward your shins as high as you can, lower slowly.",
  "Band Dorsiflexion": "Band anchored low behind you, looped over the top of your foot. Pull your toes up toward your shin against the band, slowly, full range.",
  "Tib Bar Raises": "Tib bar loaded light on your feet, heels on a step edge. Raise the bar by pulling your toes up toward your shins, lower slowly.",
  "Front Squat": "Bar resting on your front shoulders, elbows high. Squat down keeping your torso as upright as you can, knees tracking over toes. Drive up through the whole foot.",
  "Zercher Squat": "Bar resting in the crooks of your elbows, hands clasped at your chest. Brace hard, feet shoulder-width, toes slightly out. Squat down between your heels and keep your torso tall: the bar position punishes rounding, so if your upper back folds over, the weight is too heavy. Drive through the whole foot to stand. A towel or pad in the elbow crooks helps while you get used to it.",
  "Feet-Elevated Push-Up": "Feet on a low step, hands on the floor. Straight body line, lower chest toward the floor, press up. Shifts work toward the upper chest and shoulders.",
  "Neutral-Grip DB Press": "Dumbbells with palms facing each other. Lower them close to your torso, press up. Easier on the shoulders, big triceps help.",
  "Close-Grip Push-Up": "Hands under your sternum. Keep elbows close to your ribs as you lower and press. Triceps and inner chest do more of the work.",
  "Single-Arm DB Row": "Free hand and knee on a bench, back flat. Pull the dumbbell to your hip, elbow close, pause, lower slowly.",
  "Pendlay Row": "Bar on the floor, hinge to a flat back parallel to the ground. Row explosively to your stomach, set the bar down each rep. Strict, heavy back work.",
  "Deep Split Squat": "Long staggered stance. Lower deep, letting the front knee travel well forward over the toes, back knee down. Mobility through strength — go only as deep as you control.",
  "ATG Split Squat": "Front foot flat, staggered stance. Lower until the hamstring covers the calf, front knee fully forward over the toes, heel down. Use support and light load while you build the range.",
  "Slow Calf Raises": "Full foot on a step edge. Rise up on the balls of your feet over 2 seconds, pause at the top, lower over 3 seconds into a deep stretch. Slow beats heavy here.",
  "Seated Calf Raise": "Knees bent under the pads. Rise onto the balls of your feet, pause, lower slowly into the stretch. Bent knees target the deeper soleus.",
  "Single-Leg Calf Raise": "One foot on a step edge, other leg tucked. Rise slowly, pause at the top, lower over 3 seconds into a full stretch. Hold a rail for balance.",
  "Leg-Press Calf Raise": "Balls of your feet on the leg-press plate, legs nearly straight with a soft knee. Press through the toes, pause, lower slowly. Keep a slight knee bend for safety.",
  "Deficit Calf Raise": "Heels dropped below step level at the bottom. Rise fully onto the toes, pause, lower slowly back into the deep stretch.",
  "Bent-Knee Calf Raise": "Like a calf raise but with knees bent about 45°, on a step or seated. Targets the soleus — the deep calf that matters for descent endurance.",
  "Cable Y-Raise": "Cables crossed low. Raise your arms up and out into a Y, thumbs up, squeezing the shoulder blades down and together. Light weight, slow.",
  "Ankle knee-over-toe mobility": "Half-kneeling facing a wall, foot a few inches away. Drive your knee forward over your toes trying to touch the wall, heel glued down. Move the foot back as it gets easy.",
  "Slow eccentric step-downs": "Stand on a low step, one foot near the edge. Lower over 3 seconds by bending the standing knee, tap the free heel lightly on the floor, then step back up with the other leg. Knee tracks over toes, hips level.",
  "Split squat — slow lower": "Long staggered stance, torso tall. Take 3 seconds to lower until the back knee hovers, then stand. Front knee tracks over toes.",
  "Lateral step-downs": "Stand sideways on a step. Lower sideways over 3 seconds, tapping the free heel to the floor while the standing knee tracks over the toes. Hips stay level.",
  "Copenhagen plank / side plank leg lift": "Side plank with your top leg on a bench (Copenhagen) or in the air with slow lifts. Hips stacked and level, body in one line.",
  "Tibialis raises": "Back against a wall, feet a step out. Lift your toes and forefeet toward your shins as high as you can, lower slowly.",
  "Slow calf raises": "Rise onto the balls of your feet over 2 seconds, pause, lower over 3 seconds into a stretch. Slow and full range.",
  "Wall sit": "Back flat against a wall, slide down until thighs are near parallel, knees over ankles. Hold, breathing steadily. Build the time before you add depth.",
  "Ski tuck hold": "Feet hip-width, sink into a quarter squat with your shins angled forward like they are in ski boots, back flat, arms reaching forward as if holding poles. Hold still and breathe. Quads loaded in the stance you ski in.",
  "Ski hops": "Stand beside a line or low object, feet together. Hop side to side over it, landing on both feet with soft knees, and spring straight back. Stay low and quick, like linking turns. Stop if the landings get loud.",
  "Edging rocks": "Stand with feet hip-width, knees soft. Rock your weight onto the inside edges of both feet, then the outside edges, knees tracking the same way. Slow and controlled. This is the ankle and knee mobility edging a ski uses.",
  "Ski-stance ankle rocks": "Sink into a quarter squat, feet hip-width. Drive both knees forward over your toes, heels down, then shift them side to side. Small, controlled rocks through the ankle range a ski boot asks for.",
  "Terminal knee extensions (band)": "Band behind your knee, anchored in front, knee slightly bent. Straighten the knee fully against the band, squeezing the quad, then bend slowly. Small move, big quad finish.",
  "Single-leg balance": "Stand on one leg, soft knee, eyes forward. Keep your pelvis level and the standing knee tracking over the toes. Progress by closing your eyes or adding head turns.",
  "Spanish squat hold": "Band behind your knees anchored in front, sit into a squat with vertical shins and hold. Quads loaded, knees calm.",
  "Split squat hold": "Long staggered stance, lower into the bottom of a split squat — front thigh near parallel, back knee hovering — and hold there. Front knee tracks over the toes, torso tall, breathing steady. Isometric quad and patellar tendon work: build the hold time before you add load.",
  "Split squat hold (lunge hold)": "Long staggered stance, lower into the bottom of a split squat — front thigh near parallel, back knee hovering — and hold there. Front knee tracks over the toes, torso tall, breathing steady. Isometric quad and patellar tendon work: build the hold time before you add load. To progress it, add load in your hands or use a deeper front-knee angle on some weeks.",
  "Single-leg calf raise hold": "One foot on a step edge, other leg tucked. Rise all the way onto the ball of your foot and hold at the top — heel high, knee straight, no bouncing or sinking. Hold a rail for balance. Steady isometric loading for the Achilles tendon; stillness is the point.",
  "Single-leg long-lever bridge hold": "Lie on your back, one heel far away from you on a low step or box, knee nearly straight — only 15–30° of bend — other leg lifted or bent out of the way. Dig the working heel in and lift your hips until your body is a straight line from heel to shoulders, pelvis neutral (ribs down, no arching your lower back, no hip drop on the free side), then hold. Hard effort in the working hamstring and glute — if your back arches or your hamstring cramps hard, bend the knee a little or shorten the lever. Add a plate on your pelvis when 30 seconds is easy.",
  "Hamstring bridge hold": "Use the long-lever form in this program: one heel far away on a low step, knee nearly straight (15–30°), other leg out of the way. Dig the heel in and lift the hips to a straight line from heel to shoulders, pelvis neutral, and hold. See 'Single-leg long-lever bridge hold' for the full cues.",
  "Lunge hold": "Hold the bottom of a split squat — long staggered stance, front thigh near parallel, back knee hovering, front knee tracking over the toes, torso tall, breathing steady. In this program it appears as 'Split squat hold (lunge hold)' in the knee block after Block A.",
  "Pogo hops": "Small, springy hops on the balls of your feet, knees soft, minimal ground contact. Quiet landings — ankle stiffness, not height.",
  "Landing sticks": "Hop or step off a low height and land in a quarter squat, sticking the landing dead still for 2 seconds. Knees over toes, hips back, silent.",
  "Low box step-off & stick": "Step off a low box (don't jump), land on both feet in an athletic stance and freeze for 2 seconds. Quiet, balanced, knees tracking out.",
  "Countermovement jump": "Dip quickly into a quarter squat and jump as high as you can, swinging your arms. Land soft in the same quarter squat, absorbing through hips and knees.",
  "Lateral bound": "Push off one leg sideways, land on the other leg and stick for a second before bounding back. Land quiet, knee tracking over toes.",
  "Single-leg hop to stick": "Small hop forward on one leg, land on the same leg and freeze for 2 seconds. Short distances — control is the whole point.",
  "Box jump — step down": "Jump onto a low box, landing soft in a quarter squat. Always step back down — never jump down, which is where knees take the hit.",
  "Dead bug": "On your back, arms up, knees over hips. Lower one arm and the opposite leg toward the floor, low back pressed down, exhale. Alternate slowly.",
  "Side plank": "Forearm down, body in one straight line, hips stacked. Hold without letting the hips drop or roll. Breathe steadily.",
  "Pallof press": "Cable at chest height, stand sideways. Hold the handle at your sternum, press straight out and resist the rotation, bring it back. Ribs down, hips square.",
  "Farmer carry": "Heavy dumbbells at your sides. Walk tall — ribs down, shoulders back, no leaning. Short, deliberate steps.",
  "Bird dog": "On all fours. Slide one arm forward and the opposite leg back until both are in line with your torso, hips perfectly level. Pause, return, switch.",
  "Plank shoulder taps": "High plank, feet a bit wide. Tap one hand to the opposite shoulder without your hips rocking. Slow beats fast.",
  "McGill curl-up": "On your back, one knee bent, hands under your lower back. Lift head and shoulders just off the floor, bracing hard, hold briefly, lower. Neck stays neutral.",
  "Suitcase carry": "One heavy dumbbell at your side. Walk tall and level — the challenge is not leaning away from the weight.",
  "Cable chop": "Cable high, stand sideways. Pull the handle down and across your body in a diagonal, rotating through the trunk, then reverse slowly. Arms mostly straight.",
  "Cable chop / med-ball slam": "Chop: cable high, pull diagonally down across your body under control. Or slam: lift a med ball overhead and slam it into the floor hard, catching the bounce or picking it up each rep.",
  "Hollow hold": "On your back, low back pressed into the floor, arms overhead, legs extended, shoulders and feet just off the ground. If your back arches, bend the knees or raise the legs.",
  "Front plank": "Forearms down, body in one line, glutes squeezed, ribs down. Hold and breathe — no sagging hips.",
  "Bear plank drag": "Bear plank — knees hovering an inch off the floor under your hips. Drag a weight across under your body with one hand without your hips swaying.",
  "Bike or rower": "Settle into an easy rhythm you could hold while talking, then push the harder intervals and back right off. Smooth, no grinding.",
  "Assault bike": "Easy spin to recover; on the hard seconds, drive arms and legs together all-out. Back completely off between efforts.",
  "Sled push + carry medley": "Push the sled with tall posture and short steps, then pick up dumbbells and carry them back. Light enough to keep moving the whole time.",
  "Incline treadmill walk": "Set the grade and walk briskly without holding the rails. Upright posture, full foot on the belt — a low-impact way to build work capacity.",
  "Sled push (light) or bike intervals": "Sled: tall posture, short driving steps, light load. Or bike: hard-ish effort for the on seconds, easy spin to recover.",
  "Rower intervals": "Drive with the legs, swing the hips, then arms. Recover by reversing the order slowly. Power from the legs, not a yank with the back.",
  "Kettlebell swing EMOM": "Hinge, hike the bell back, and snap your hips to float it to chest height. It's a hip snap, not a squat or a shoulder lift. Park it safely when the minute's reps are done.",
  "Bike sprints": "Spin easy, then attack the sprint seconds with high cadence. Recover fully between reps — quality over suffering.",
  "Ski-erg intervals": "Reach tall, then pull down by hinging and driving the handles to your thighs. Recover on the way up. Rhythm over force.",
  "Bike intervals": "Moderate minutes you can sustain with effort, easy minutes to recover. Smooth cadence throughout.",
  "Battle ropes": "Athletic stance, hinge slightly, and make fast alternating waves from the shoulders. Stay low and keep the waves travelling to the anchor.",
  "Rower or ski-erg": "Rower: legs, hips, arms — smooth and rhythmic. Ski-erg: reach tall, hinge and pull down. Easy minutes conversational, moderate minutes purposeful.",
  "Easy bike": "Zone 2: you could talk in full sentences. Smooth spin, no intervals — recovery work.",
  "Elliptical": "Smooth, tall posture, easy resistance. Zone 2 — full sentences stay easy.",
  "Easy row": "Long, smooth strokes at an easy pace. Legs drive, back stays tall, no rushing the slide.",
  "Easy Long Run": "Conversational pace the whole way — you should be able to speak in full sentences. Walk a minute if your breathing spikes. Flat route while you build the base.",
  "Easy Run + Strides": "Easy conversational running, then strides: 20 seconds of smooth acceleration to fast-but-relaxed, walk back to recover. Strides are form work, not sprints.",
  "VO2 Intervals": "Warm up well. Run the work reps hard — breathing heavy, only a few words at a time — then jog truly easy on the recoveries so the next rep counts.",
  "Tempo Run": "After an easy warm-up, settle into a comfortably hard pace — the fastest pace you could hold for about an hour, where speaking takes effort and comes out in short phrases. Steady the whole way: no surging at the start, no kicking at the end. Cool down easy.",
  "Treadmill Session": "The same session on the treadmill, flat or 0.5–1% grade. Match the effort, not the exact outdoor pace.",
  "Track Session": "The same session on the track — use the straights and curves to measure reps if you're doing 800s, and jog the recoveries truly easy.",
  "Bike Intervals": "Same hard / easy structure on the bike: hard enough that talking is a few words at a time, easy spinning between. Low-impact quality work — the swap to reach for when your legs need a break from running impact.",
  "Easy Shakeout Run": "Very easy, short, and relaxed. The goal is loose legs, not fitness. Strides at the end should feel snappy, never forced.",
  "Treadmill Run": "Same effort as outside: flat or 0.5–1% grade to mimic outdoor running. Conversational pace unless the plan says otherwise.",
  "Flat Trail Run": "Same duration or distance on flat, smooth trail. Skip steep descents early on — downhill load is what the leg strength work is building toward.",
  "Bike — Zone 2 Swap": "Swap the run for the bike at the same duration, conversational effort. The aerobic work counts; the legs get a day off impact.",
  "Elliptical — Zone 2": "Same duration as the run, conversational effort, smooth stride.",
  "Incline Treadmill Walk": "Walk at 10–12% grade at a brisk pace for the run's duration. Serious aerobic work with no impact.",
  "Easy Row — Zone 2": "Same duration as the run, conversational effort, long smooth strokes.",
  "Treadmill Intervals": "Same work and rest intervals as the outdoor session, flat. Use the belt's speed changes as your transitions.",
  "Track Intervals": "Same work and rest intervals on the track — use the straights and curves to measure reps if you're doing 800s.",
  "Bike VO2 Intervals": "Same work and rest intervals on the bike: hard enough that talking is a few words at a time, easy spinning between. Low-impact VO2 work.",
  "Rower Intervals": "Same work and rest intervals on the rower. Hard reps are leg-driven and powerful; recoveries are slow, full strokes.",
  "Ski-Erg Intervals": "Same work and rest intervals on the ski-erg: tall reach, hard hinge-and-pull on the work reps, easy between.",
  "Knee-over-toe ankle rocks": "Half-kneeling facing a wall, foot a few inches away. Drive your knee forward over your toes toward the wall, heel glued down.",
  "90/90 hip switches": "Sit with both knees bent at 90°, feet wide. Rotate both knees to one side like windshield wipers, chest tall, then switch. Slow, controlled range.",
  "90/90 lift-offs": "From a 90/90 sit, lift the back foot off the floor using only hip rotation, then the front. Tiny range, deep hip work.",
  "90/90 hold": "Sit in 90/90 — front shin and back shin both at right angles. Sit tall and breathe into the stretch on each side.",
  "Deep squat hold": "Squat as deep as you comfortably can, heels down (elevate them if needed), elbows pressing knees out. Hold and breathe — accumulate time.",
  "World's greatest stretch": "Lunge forward, same-side elbow down toward your front foot, then rotate and reach the other arm to the ceiling. A few slow reps per side.",
  "Wall ankle mobilization": "Face a wall, foot a few inches away. Drive the knee forward to touch the wall, heel down. Move the foot back as range improves.",
  "Hip airplane (supported)": "Hold a rack for balance, stand on one leg. Hinge slightly and rotate your pelvis open then closed over the standing hip, like an airplane wing tipping.",
  "Cossack squat rocks": "Wide stance, sit into one side into a deep Cossack squat, then rock across to the other side without standing. Stay low, heels down where you can.",
  "Half-kneeling hip flexor stretch": "Half-kneel, tuck your pelvis slightly and squeeze the back glute. Shift forward gently until you feel the front of the back hip stretch.",
  "Single-leg balance reach": "Stand on one leg. Reach the free foot forward, sideways, and back like clock hands, keeping the standing knee soft and tracking over the toes.",
  "Goblet squat pry": "Hold a light kettlebell at your chest, squat deep, and gently pry your knees out with your elbows while rocking side to side.",
  "Leg swings — front & side": "Hold a wall. Swing one leg forward and back like a pendulum, then across the body side to side. Loose hips, tall torso, growing range.",
  "Leg swings front-to-back": "Hold a wall and swing one leg forward and back like a pendulum. Loose hip, tall torso, range grows as you warm up.",
  "Leg swings side-to-side": "Face the wall, swing one leg across your body and out to the side. Keep hips facing forward.",
  "Book openers": "Lie on your side, knees bent and stacked, arms out in front. Open the top arm across to the floor behind you, following it with your eyes, knees staying down.",
  "Wall slides": "Back against a wall, arms in a W. Slide your hands up into a Y, keeping ribs down and forearms on the wall. Slow, no shrugging.",
  "Arm swings": "Stand tall, arms out to the sides. Swing them across your chest, alternating which arm crosses on top, then open wide and squeeze the shoulder blades together. Smooth and growing in range — a dynamic chest and shoulder opener, never forced.",
  "Lying Y stretch": "Lie on your back with your arms overhead in a wide Y, thumbs up. Reach long through the fingertips and let the chest and front of the shoulders open, breathing out as you sink a little deeper each reach. Gentle stretch only — keep the ribs down and do not force the lower back to arch.",
  "Cat-cow": "On all fours. Round your back up toward the ceiling, then let it sag gently into an arch, moving segment by segment with your breath.",
  "Quadruped thoracic rotations": "On all fours, one hand behind your head. Rotate that elbow down toward the other arm, then open it up to the ceiling. Hips stay still.",
  "Scap push-ups": "High plank or on forearms. Without bending the elbows, let your shoulder blades pinch together so your chest sinks, then push the floor away to spread them apart.",
  "Pigeon stretch": "Front shin angled across in front of you, back leg long behind. Fold forward over the front leg to the depth you feel in the glute, not the knee.",
  "Wrist rocks & circles": "On all fours, fingers forward, rock gently forward and back over the wrists. Then make slow circles both ways. Easy pressure — warm-up, not a stretch contest.",
  "Foam-roll thoracic extensions": "Foam roller under your upper back, hands behind your head. Extend gently over the roller, then move it a segment up or down and repeat.",
  "Dead hang": "Hang from a bar with straight arms, shoulders engaged slightly (not shrugged to your ears). Breathe and let the spine decompress.",
  "Couch stretch": "Back shin up against a wall or couch, front foot in a lunge. Tuck the pelvis, squeeze the back glute, and sit tall — deep quad and hip-flexor stretch.",
  "Shoulder CARs": "Stand tall, brace your core. Make the biggest, slowest circle you can with one straight arm — forward, up, behind, and back — without your torso moving.",
  "Squat-to-stand": "Bend over and grab your toes, squat down pulling yourself into a deep squat with chest up, then straighten the legs back to the toe-hold. Repeat slowly.",
  "Thoracic windmill": "In a deep lunge or split stance, rotate your trunk and reach one arm to the floor and the other to the ceiling, following the top hand with your eyes.",
  "Ankle rocks": "Half-kneeling or standing at a wall. Rock your knee forward over your toes, heel glued down, in small controlled reps.",
  "Inchworm to plank": "Hinge down, walk your hands out to a plank, pause with a tight brace, then walk the feet or hands back and stand. Slow and deliberate.",
  "Half-kneeling windmill": "Half-kneel holding a light weight overhead in the hand on the knee-down side. Hinge sideways, free hand reaching to the floor, eyes on the weight.",
  "Calf stretch — straight & bent knee": "Wall stretch: straight back leg stretches the upper calf; bend the back knee to move it into the deep soleus. 30 seconds each.",
  "Bear crawl": "Hands and feet on the floor, knees hovering. Crawl forward moving opposite hand and foot together, hips low and level, back flat.",
  "Walking lunge with rotation": "Step into a lunge and rotate your trunk over the front leg, arms out. Stand and repeat on the other side. Controlled, not rushed.",
  "Gate openers / closers": "Marching in place or walking: lift the knee and rotate it out to the side (opener), or lift it out and rotate it in (closer). Tall posture throughout.",
  "High knees (easy)": "Light, quick steps lifting knees toward hip height, landing on the balls of your feet. Easy effort — a warm-up drill, not conditioning.",
  "Butt kicks": "Jog lightly, flicking your heels up toward your glutes. Quick feet, tall posture, easy effort.",
  "Lateral shuffles": "Athletic stance, shuffle sideways without crossing your feet or standing up. Low hips, quick feet, both directions.",
  "Light pogo hops": "Small springy hops on the balls of your feet, minimal ground contact. Warm-up height only — quiet and bouncy.",
  "Standing calf stretch": "Front foot forward, back leg straight, heel down, lean into the wall until the back calf stretches.",
  "Figure-4 stretch": "On your back, cross one ankle over the opposite thigh and pull the thigh toward you until the crossed leg's glute stretches.",
  "Soleus stretch": "Wall stretch with the back knee bent and heel down — the stretch drops deeper into the lower calf and Achilles.",
  "Strap hamstring stretch": "On your back, strap or towel around one foot, leg up. Straighten the knee gently until you feel a comfortable pull in the hamstring — not a pull in your lower back. Keep the other leg down and your back flat and relaxed on the floor. Breathe and let the range ease open over the hold; never yank the strap to force it.",
  "Elephant walk": "Stand with feet hip-width, soft bend in both knees, and hinge forward from the hips with a flat back until you feel the hamstrings load. Keeping your fingertips toward the floor (or on a block), straighten one knee at a time — like a slow marching hinge. The stretch should live in the hamstrings; if your lower back rounds hard or aches, raise your hands onto a block or bench and shorten the hinge.",
  "Jefferson curl — light": "Stand tall holding nothing or a very light weight. Tuck your chin and slowly roll down one vertebra at a time, letting the weight hang, then roll back up just as slowly, restacking your spine. Bodyweight or very light only, small and controlled — this is gentle spinal mobility, not strength work. Skip it entirely if it aggravates your back, and swap in cat-cow instead.",
  "Standing forward fold": "Stand with feet hip-width and knees soft. Hinge from the hips — not by rounding your back — and let your torso and arms hang toward the floor. Keep a slight knee bend so the pull sits in the hamstrings, breathe, and let gravity ease the range over the hold. Roll up slowly to stand.",
  "Half-kneeling hamstring stretch": "Half-kneel, then extend the front leg straight with the heel down and toes up. Hinge forward from the hips over the front leg with a flat back until the front hamstring stretches comfortably. Keep the hinge small — range comes from the hips, not from rounding down.",
  "Bodyweight good morning": "Feet hip-width, fingertips behind your ears, soft knees. Hinge by pushing your hips back with a flat, neutral back until the hamstrings load, then stand tall. This grooves the exact hinge pattern the deadlifts use — the back stays stiff, the hips and hamstrings move.",
  "Child's pose — side reach": "Kneel and sit your hips back toward your heels, arms long in front. Walk both hands to one side until you feel a gentle stretch through the side of your back and lats, breathe into it, then switch sides. Easy range only — no forcing.",
  "Wall hamstring stretch": "Lie on your back in a doorway or beside a wall, one heel resting up the wall, the other leg flat through the doorway. Scoot closer or further away to set a comfortable hamstring pull on the raised leg, back flat on the floor. Relax and breathe through the hold.",
  "Doorway chest stretch": "Stand in a doorway with one forearm flat against the frame, elbow at shoulder height. Step the near foot through and turn gently away until the front of the chest and shoulder stretch. Keep the ribs down — the stretch lives in the chest, not the lower back.",
  "Cross-body shoulder stretch": "Pull one arm straight across your chest with the other hand, just above the elbow. Keep the shoulder down and the torso facing forward — the stretch sits in the back of the shoulder.",
  "Overhead triceps stretch": "Reach one hand down your back, elbow pointing up, and ease the elbow back gently with the other hand until the triceps stretch. Keep the ribs down and the neck relaxed.",
  "Thread the needle": "On all fours, reach one arm under your body and across, letting that shoulder and the side of your head ease toward the floor. Breathe into the rotation through the upper back, then switch sides. Slow and gentle — never force the twist.",
  "Seated spinal twist": "Sit tall with one leg extended and the other foot planted outside its knee. Hug the bent knee and rotate gently toward it, lengthening up before you turn. Easy range only — the twist comes from the upper back, not from cranking the lower back.",
  "Supine spinal twist": "On your back, draw one knee across your body toward the floor, opposite arm out wide. Let the knee hang at a comfortable height — it doesn't need to touch down — and keep both shoulders heavy on the floor.",
  "Single-leg RDL reach (bodyweight)": "No weight. Stand on one leg and hinge slowly, reaching both hands toward the standing foot while the free leg extends behind you. Hips square, back flat — go only as far as the flat back allows, feeling the standing hamstring stretch and load. Mobility through strength, at bodyweight.",
  "Seated forward fold": "Sit on the floor, legs straight in front, knees soft. Hinge forward from the hips with a long, flat back, reaching toward your toes until the hamstrings pull comfortably. If your back rounds immediately, sit on a folded towel and keep the hinge smaller — never haul yourself down with a rounded back.",
  "Prone press-up": "Lie face down, hands under your shoulders. Press your upper body up slowly, keeping your hips on the floor, only to a comfortable extension — a gentle arch, not a crank. Lower slowly and repeat. Stop if it pinches or sharpens any back pain; cat-cow is the fallback.",
  "Easy walk": "Comfortable pace, full sentences easy. This is circulation and recovery, not training.",
  "Dead Hang": "Hang from a bar with straight arms and active shoulders — shoulder blades pulled down and slightly back, not a passive dangle with shoulders at your ears. Grip hard, breathe steadily. This is the entry-level finger and grip dose for climbing; build time before you add any hangboard work.",
  "Hangboard — Low-Intensity Holds": "Weeks 4+ only, and only alongside regular climbing. Use a large edge (20 mm or bigger), open-hand grip — never a full crimp. Warm the fingers up first with easy hangs. Hang 7 seconds at a load you could hold far longer, rest 3 seconds, repeat 6 times per set. Fingers adapt more slowly than muscle: if anything in a finger feels sharp or localised, stop — that's an assessment, not a training day.",
  "Scapular Pull-Up": "Hang from a bar with straight arms. Without bending your elbows, pull your shoulder blades down and together so your body rises a few inches, pause, then lower back to a full hang under control. Small range, all shoulder-blade control — the first link of every pull-up and every climbing pull.",
  "Finger Extensor Band": "Loop a band (or a plain rubber band) around the outside of your fingers and thumb. Open your hand against the resistance, spreading the fingers fully, then close slowly. High reps, light resistance — this balances the finger flexors that climbing and gripping hammer.",
  "Reverse Wrist Curl": "Forearm supported on a bench or your thigh, palm facing down, light dumbbell in hand hanging past the edge. Curl the back of your hand up toward you, then lower slowly over 3 seconds. Light and strict — this is climber's-elbow insurance, not a strength max.",
  "Wrist Curl": "Forearm supported, palm facing up, light dumbbell past the edge. Curl the weight up by flexing the wrist, then lower slowly. Full pain-free range, no swinging — forearm endurance for climbing and carries.",
  "Dumbbell Biceps Curl": "Stand tall, dumbbells at your sides, palms facing forward. Elbows pinned to your ribs, curl the weights to shoulder height without swinging or leaning back, squeeze, then lower slowly to straight arms. If your shoulders or lower back help, the weight is too heavy.",
  "Hammer Curl": "Dumbbells at your sides with palms facing each other, and keep that neutral grip the whole rep. Elbows pinned, curl to shoulder height, squeeze, lower slowly. The neutral grip shifts work to the brachialis and forearm alongside the biceps.",
  "Cable Curl": "Low pulley, straight or EZ bar, underhand grip, step back so the cable stays taut at the bottom. Elbows pinned to your sides, curl the bar to shoulder height, squeeze, then lower slowly without letting the stack rest. Constant tension is the point.",
  "Cable Triceps Pushdown": "High pulley with a bar or rope, elbows bent about 90° and pinned to your sides, slight forward lean. Push down to full extension by straightening the elbows only, pause and squeeze the triceps, then control the return to about parallel. Upper arms stay still; if they drift, the weight is too heavy.",
  "Overhead Cable Triceps Extension": "Rope on a low pulley, face away in a split stance, hands behind your head with elbows pointing up and close to your ears. Extend to a full lockout overhead, then lower slowly into the stretch. Ribs down, no lower-back arch, elbows in.",
  "EZ-Bar Curl": "Stand tall with an underhand grip on the angled parts of the EZ bar, elbows pinned to your ribs. Curl to shoulder height without swinging or leaning back, squeeze, then lower slowly to straight arms. The angled grip is easier on the wrists than a straight bar.",
  "Incline DB Curl": "Bench at 45–60°, sit back and let the dumbbells hang straight down beside you, arms slightly behind your body. Keep the upper arms fixed there and curl to shoulder height, then lower slowly to straight arms. The stretched start is the point, so use less weight than a standing curl.",
  "Lateral Raise": "Dumbbells at your sides, slight bend in the elbows. Lead with the elbows and raise the arms out and slightly in front of your body to shoulder height, then lower slowly. No swinging, no shrugging: if your torso rocks, the weight is too heavy.",
  "Cable Lateral Raise": "Low pulley, handle in the far hand across your body. Lead with the elbow and raise the arm out to shoulder height against the cable, then lower slowly. One side at a time, torso still.",
  "Standing Calf Raise": "Balls of your feet on a step edge, knees straight but not locked, fingertips on a wall for balance. Rise as high as you can over 2 seconds, pause at the top, lower over 3 seconds into a deep stretch. Full range beats heavy weight.",
  "Decline Single-Leg Squat": "Stand on one leg on a decline board or a wedge (heel raised roughly 25°), free leg out front. Lower slowly over 3 seconds into a single-leg squat, knee tracking over the second toe, pelvis level, then stand. Small, controlled range — this is the patellar-tendon capacity drill from the tendon literature, dosed here as an occasional check (a couple of times a week at most), not a daily grind.",
  "Side-Lying Hip Abduction": "Lie on your side, hips and shoulders stacked, bottom arm under your head. Keep the top leg straight and slightly behind your body line, toes pointing forward or slightly down. Lift it slowly to about 30–40°, pause, lower over 3 seconds. No rolling back at the pelvis — if your trunk rocks, the range is too big. You should feel the side of the hip (glute med), not the front of the thigh.",
  "Hip Thrust": "Upper back against a bench, barbell or dumbbell across your hip crease (pad it), feet flat about shin-vertical at the top. Drive through your heels, ribs down, and lift until your thighs are parallel and your glutes are fully squeezed — don't arch your lower back to fake the last inches. Lower slowly. The highest glute-max activation of the common hip exercises.",
  "Jump rope": "Small, quick bounces on the balls of your feet, heels barely leaving the floor, rope turning from the wrists. Quiet, springy landings — this is calf and Achilles fast-twitch work, so keep the volume low in the return weeks and stop if landings get loud or sloppy.",
  "Downhill Repeats — Gentle Grade": "Weeks 5+ only. Find a gentle downhill grade — runnable, not steep. Run down at a controlled, comfortable effort for 30–60 seconds, focusing on quick, quiet steps and letting the quads brake you, then walk back up. A few repeats only: this builds eccentric tolerance for hiking and ski descents, so build it gradually and progress only while form stays controlled.",
  "Easy Run + Strides + Hill Sprints": "Easy conversational running, then strides (20 seconds of smooth acceleration to fast-but-relaxed, walk back), then hill sprints: find a steep-ish hill, sprint up hard for 8 seconds, and walk all the way back down before the next one. Full recovery every rep — the moment a rep slows, you're done. Power work, not conditioning.",
};

// Case-insensitive form-cue lookup, like videoFor: some checklist
// items spell a move in sentence case ("Bulgarian split squat")
// while HOW_TO keys it in title case, and an exact lookup silently
// dropped the Form button for those exercises and their swaps.
const HOW_TO_BY_NORM = new Map(
  Object.entries(HOW_TO).map(([k, v]) => [normVideoName(k), v] as const),
);
export function howToFor(name: string): string | undefined {
  return HOW_TO[name] ?? HOW_TO_BY_NORM.get(normVideoName(name));
}

// ---------- the science behind the structure ----------
// Each principle below is stated the way the cited source states it,
// hedges included, and mapped to where it shows up in this program.
// Researched 2026-11-25 from ACSM, NSCA, peer-reviewed summaries, and
// Eastside Athletics' own published session flow.

export interface ScienceSource {
  label: string;
  url: string;
}

export interface SciencePrinciple {
  title: string;
  body: string;
  sources: ScienceSource[];
}

export const SCIENCE_BASIS: SciencePrinciple[] = [
  {
    title: "Frequency beats the perfect split",
    body: "ACSM's 2026 stand (137 reviews, 30,000+ people): train each muscle group at least twice a week. That matters more than the perfect split. Full-body and split routines tie when weekly volume matches. So: 3 full-body days, each muscle 2–3 times a week, about 10 hard sets per muscle.",
    sources: [
      { label: "ACSM — Resistance Training Guidelines Update 2026", url: "https://acsm.org/resistance-training-guidelines-update-2026/" },
      { label: "Brick Gym — 3-day full-body templates & volume targets", url: "https://brickgym.app/en/blog/full-body-workout-plan/" },
    ],
  },
  {
    title: "One primary lift per day",
    body: "One primary barbell lift per session, plus one or two supporting lifts. Two heavy presses in one day train the same muscles. The second mostly adds fatigue. So the anchor rotates: press, squat, deadlift. Upper chest comes from lighter work, never a second heavy press. Caveat: no trial has tested this directly. It rests on coaching consensus and diminishing returns.",
    sources: [
      { label: "How many compound exercises per muscle group?", url: "https://herbsfitness.com/exercise-corner-ideas/exercise-exercises-ideas/how-many-compound-exercises-per-muscle-group/" },
      { label: "Compound movements per workout — one primary lift", url: "https://fitnessenger.com/?p=63971" },
    ],
  },
  {
    title: "Session order: power before strength, stretches close the session",
    body: "NSCA order: power, main lift, assistance. Skill work goes before fatigue. Core is assistance, so it goes late. A tired trunk braces badly under squats and deadlifts. Conditioning after strength, same reason. Stretches close the session: holds of 60+ seconds before lifting cut power, and warm tissue is where range work pays. Eastside Athletics publishes the same flow.",
    sources: [
      { label: "NSCA exercise order — program architecture", url: "https://open-exam-prep.com/study-guides/nsca-cpt/program-architecture/exercise-order" },
      { label: "Eastside Athletics — evidence-based training strategies (session flow)", url: "https://www.eastside-athletics.com/2026/02/21/how-to-improve-your-vertical-jump-evidence-based-training-strategies-from-eastside-athletics/" },
    ],
  },
  {
    title: "Coming back from a break: the 50/30/20/10 ramp",
    body: "After 4–6 weeks off, volume ramps: 50% of pre-break in week 1, 70% in week 2, 80% in week 3 (NSCA/CSCCa consensus). Coordination goes first, not muscle. Tendons come back slower than strength. So Rebuild keeps loads at RPE 6–7. Feeling strong in week 2 is not a green light. No max testing early.",
    sources: [
      { label: "NSCA/CSCCa Joint Consensus Guidelines for Transition Periods (2019)", url: "https://www.nsca.com/contentassets/202023e9d6c440dab582d9d87c0f3729/cscca_and_nsca_joint_consensus_guidelines_for.1.pdf" },
      { label: "Rowing Stronger — Returning to Strength Training After Time Away", url: "https://rowingstronger.com/2026/06/26/returning-to-strength-training-after-time-away/" },
    ],
  },
  {
    title: "Progression and deloads",
    body: "Top the rep range on every set, with 1–2 reps to spare. Then add weight next week: 2.5 kg upper body, 5 kg lower. Most sets stop 1–3 reps short of failure. Failure is not required. The anchors also carry an RPE target (7–8; 6–7 in Rebuild): %1RM and RPE/RIR perform about equally in the research, and both beat reps-only, which prescribes nothing about load. Deloads every 4–8 weeks (Weeks 4 and 8): volume down 40–60%, loads stay. A deload is not a week off.",
    sources: [
      { label: "ACSM — Resistance Training Guidelines Update 2026", url: "https://acsm.org/resistance-training-guidelines-update-2026/" },
      { label: "A Practical Approach to Deloading (NSCA Strength & Conditioning Journal)", url: "https://doras.dcu.ie/31501/1/a_practical_approach_to_deloading__recommendations.203(2).pdf" },
    ],
  },
  {
    title: "Running and lifting together",
    body: "Across 43 studies, cardio cost almost nothing in strength or muscle. Power took a small hit, mostly when cardio and lifting shared a session. Separate them by 6–24 hours where you can. Running interferes more than cycling. So runs get their own days. About 80% of running is easy. One run a week is hard, alternating VO2 intervals and tempo. A 10K is raced near 90% of VO2max, so both matter. Thursday's hard run sits between squat and deadlift day. Legs flat on Friday? Move Thursday to the bike or rower.",
    sources: [
      { label: "Concurrent training & the interference effect — evidence summary", url: "https://getfitcraft.com/science/concurrent-training-interference" },
      { label: "Strength–endurance interference: separation & modality", url: "https://marrohstudio.com/blog/en/concurrent-training-strength-endurance-interference-effect.html" },
      { label: "10K training plan — polarized build & taper", url: "https://www.vo2max.health/blog/10k-training-plan" },
    ],
  },
  {
    title: "Knee prehab for skiing is strength, not stretching",
    body: "Ski turns and downhill steps are eccentric braking: muscles lengthening under load. Tired quads late in the day mean a less stable knee. Most non-contact ski ACL tears happen in the final hour. So the knee work is slow eccentrics, single-leg work, lateral work, and calf raises, 2–3 times a week. The holds double as tendon work. Tendons adapt to long holds and heavy slow loading, slower than muscle. Holds need hard effort, around 70% of max, so they progress by load and angle. The goal is delaying fatigue and building capacity.",
    sources: [
      { label: "Boulder Sports Physio — Ski Season Prep: Knees & Hips", url: "https://www.bouldersportsphysio.com/blog/ski-season-prep-knees-hips" },
      { label: "Preseason alpine conditioning & injury prevention", url: "https://ski-sports.com/strategies-for-preseason-alpine-conditioning-and-injury-prevention-in-seasonal-winter-sports/" },
      { label: "Oranchuk 2019 — isometric training, muscle length & tendon intensity", url: "https://pubmed.ncbi.nlm.nih.gov/30580468/" },
    ],
  },
  {
    title: "Hamstrings: strength at long length beats stretching alone",
    body: "Stretching raises range, mostly by raising your tolerance to the stretch. 30-second holds work as well as 60. Strength through full range improved flexibility just as much, and does more: RDLs and Nordics each grew hamstrings about 10% in six weeks. Programmes with Nordics roughly halved hamstring injury rates (van Dyk 2019). Stretching alone did not prevent injuries across 25 trials. So: hinges and Nordics for strength, short stretches to close.",
    sources: [
      { label: "Hamstring flexibility — the science", url: "https://getbesthealthinfo.com/mobility/hamstring-flexibility-science/" },
      { label: "How to strengthen your hamstrings (RDLs, Nordics, curls)", url: "https://www.ahumanweb.com/training/how-to-strengthen-your-hamstrings" },
    ],
  },  {
    title: "Direct arm work: the finisher dose",
    body: "Strength-first full-body plans leave arms optional: StrongLifts, Starting Strength, GZCLP, Dan John, and 5/3/1 all make curls and extensions an add-on, while hypertrophy-first templates programme about 6 direct sets per arm muscle a week from the start. The research dose here is 6–8 direct sets per muscle a week, split across the three strength days as a supersetted finisher after the main lift: pushdown + EZ-bar curl on Press Day, incline curl + overhead extension on Squat Day, hammer curl + reverse wrist curl on Deadlift Day. Counting caveat: ACSM's ~10 sets is a total (direct plus indirect), while Renaissance Periodization landmarks count direct sets only, so the two systems are not interchangeable. Small short trials found compounds alone grew arms about as much in untrained lifters; for an intermediate who climbs, direct work is the reliable way to dose biceps, triceps, and wrist extensors without adding more heavy pressing and pulling.",
    sources: [
      { label: "StrongLifts — Madcow assistance work", url: "https://stronglifts.com/madcow-5x5/assistance-work/" },
      { label: "Renaissance Periodization — Male Physique Full Body", url: "https://www.boostcamp.app/users/EfFroe-rp-male-physique-template-full-body" },
      { label: "ACSM — Resistance Training Guidelines Update 2026", url: "https://acsm.org/resistance-training-guidelines-update-2026/" },
      { label: "Nordic Lifting — forearm workouts", url: "https://nordiclifting.com/blogs/fitness/forearm-workouts" },
    ],
  },
  {
    title: "Ski-first in season: hold leg strength, protect ski days",
    body: "In ski season the ski days are the leg load and the gym moves to maintenance: leg volume about half of Build, intensity held, no heavy leg work within 48 hours before a ski day and 72 hours after a multi-day trip. What stays is tempo and eccentric quad work, single-leg strength, Nordic and hinge work for the hamstrings, lateral hip work for carving, calves, and core anti-rotation. Arms and forearms can still progress, because they do not fatigue the legs. Ankle, hip-flexor, adductor, and thoracic mobility run 2–3 times a week on rest and cardio days. Caveat: the exact maintenance dose depends on how many days a week you actually ski, which the research did not know; the timing rules are the fixed part.",
    sources: [
      { label: "Forma — strength training for skiers", url: "https://forma.coach/strength-training-for-skiers" },
      { label: "Performance EDU — strength & conditioning for skiers", url: "https://www.performanceedufitness.com/strength-conditioning-for-skiers-performanceedu" },
      { label: "Strathlon — guide to training for skiing", url: "https://strathlon.com/guide-training-skiing" },
      { label: "Reach Mobility — skiing mobility stretches", url: "https://www.reachmobility.co/library/skiing-mobility-stretches" },
    ],
  },
];

// ---------- what helps: the full sourced list ----------
// Every workout type the November 2026 research sweep found that could
// help this athlete's goals — overall athleticism and full-body strength,
// a 10K and VO2max, skiing, climbing, hiking — each with its evidence
// tier, its dose, and where it lives in the blocks above. Tiers:
// A = meta-analysis / RCT in a relevant population; B = smaller RCT /
// systematic review with caveats, or strong mechanistic + cohort
// evidence; C = coaching / EMG / expert consensus. Hedges from the
// research are kept in the item text and in HELP_CAVEATS — nothing here
// is stated stronger than its source states it.

export interface HelpItem {
  name: string;
  tier: string;
  helps: string;
  dose: string;
  where: string;
}

export interface HelpGroup {
  title: string;
  intro: string;
  items: HelpItem[];
  sources: ScienceSource[];
}

export const HELP_LIST: HelpGroup[] = [
  {
    title: "Strength: the full-body base",
    intro:
      "The best-supported work in the sweep. Trials: running economy up 2–8%, sports-injury risk down to about a third. It does not raise VO2max. The running still has to happen.",
    items: [
      { name: "Front squat / Zercher squat", tier: "A", helps: "Strength, running economy, ski legs", dose: "3–4 × 4–6 heavy, or 3 × 6–8 in the return weeks", where: "Wednesday anchor. One slot, two carries: front rack or Zercher, swappable anytime" },
      { name: "Conventional / trap-bar deadlift", tier: "A", helps: "Full-body strength, posterior chain", dose: "3 × 4–6 heavy, weekly; trap-bar is the lower-back-friendlier return option", where: "Friday anchor (trap-bar is in the Friday RDL swap list)" },
      { name: "Romanian deadlift, incl. single-leg", tier: "A/B", helps: "Hamstring strength at length, hinge, ACL support", dose: "3 × 6–8 with a 3-sec lower; single-leg 3 × 8 / side", where: "Wednesday Block A (single-leg) and the Friday Block B swap list" },
      { name: "Bench / chest press", tier: "A", helps: "Pressing strength, climbing antagonist balance", dose: "3–4 × 5–8 heavy plus lighter volume; keep at least 1 pull : 1 push across the week", where: "Monday anchor" },
      { name: "Incline press at 15–30°", tier: "B", helps: "Upper chest", dose: "3–4 × 6–12; 30° is peak clavicular activation, past 45° it becomes a shoulder press. In an 8-week trial, only the incline group thickened the upper pec", where: "Wednesday Block C with dips. The week's one incline press" },
      { name: "Low-to-high cable fly", tier: "B/C", helps: "Upper chest", dose: "3 × 12–15, stretch-focused finisher", where: "Monday Block C" },
      { name: "Pull-up / chin-up, weighted at 8+ clean reps", tier: "A/B", helps: "Climbing pulling, general pulling strength", dose: "3–5 × 3–6 weighted, or 3 × 6–10 bodyweight, 3-sec negatives", where: "Wednesday Block A, every strength week's pulling anchor" },
      { name: "Rows: one-arm DB, chest-supported, cable", tier: "B", helps: "Scapular health, climbing pulling chain, press balance", dose: "3 × 8–12 / side", where: "Monday Block A, Friday Block A, and swap lists" },
      { name: "Dips (chest-lean)", tier: "B/C", helps: "Pressing, climbing antagonist push", dose: "3 × 6–10 (assisted in return weeks); stop the set if the front of the shoulder complains", where: "Wednesday Block C" },
      { name: "Overhead / landmine press", tier: "B", helps: "Shoulder strength, climbing press balance", dose: "3 × 6–10; landmine if overhead mobility is limited; never behind-neck", where: "Friday Block C, paired with rear-delt work" },
      { name: "Hip thrust / glute bridge", tier: "B", helps: "Glute strength. Weak glutes offload work onto the low back", dose: "Barbell 3 × 8–12 (highest glute-max activation in EMG work); single-leg bridge 3 × 12 / side", where: "Friday Block B, and the Wednesday single-leg RDL swap list" },
      { name: "Step-up (knee-height box)", tier: "B", helps: "Single-leg knee control, hiking, skiing", dose: "3 × 8 / side; highest glute-max activity in a 16-study EMG review", where: "Wednesday Bulgarian split squat swap list" },
      { name: "Split squat / Bulgarian split squat", tier: "A/B", helps: "Ski and knee strength, single-leg control", dose: "3 × 8 / side, 2–3-sec lower", where: "Wednesday Block A and the knee block" },
      { name: "Kettlebell swing", tier: "C", helps: "Hip power-endurance, hinge snap", dose: "3–5 × 10–15 or EMOM sets. A hinge, not a squat. Park it if the back starts doing the lifting", where: "Conditioning finishers and Friday swap lists" },
      { name: "Direct arm work: curl, pushdown, wrist curl", tier: "C", helps: "Biceps, triceps, and forearm extensors trained directly, not only secondarily through pressing, pulling, and grip", dose: "Supersetted finisher pairs, 1–2 reps short of failure. Rebuild 2 + 2 each day, Build 3 + 2 on Press and Squat Day and 2 + 2 on Deadlift Day, Peak 2 + 2, taper 1 + 1", where: "Press Day pushdown + EZ-bar curl, Squat Day incline curl + overhead extension, Deadlift Day hammer curl + reverse wrist curl" },
    ],
    sources: [
      { label: "Strength training for runners — economy & injury evidence", url: "https://running.wiki/techniques/strength-training-for-runners" },
      { label: "Total-body gym workout — strength base", url: "https://marathonhandbook.com/total-body-gym-workout/" },
      { label: "Upper-chest training — incline angle evidence", url: "https://www.boxrox.com/3-best-exercises-for-a-strong-and-attractive-upper-chest/" },
    ],
  },
  {
    title: "Running & VO2max: the 10K engine",
    intro:
      "The 10K comes from running volume, not gym work. About 80/20 easy to hard. One VO2 session and one threshold session a week. Long run grows about half a mile at a time, with cutback weeks. The template assumes a 5K you can run without stopping. Below that? Add 2–4 weeks of easy base first.",
    items: [
      { name: "Easy / Zone 2 runs", tier: "A/B", helps: "Aerobic base. Most of the mileage, and what makes the hard sessions repeatable", dose: "25–40 min conversational, 2× / week", where: "Tuesday long run and Thursday easy weeks" },
      { name: "VO2max intervals: 5 × 1,000 m at 5K pace", tier: "A", helps: "VO2max, 10K speed", dose: "1× / week from Week 3, 3-min jog recoveries; alternatives 6 × 600 m at 3K pace or 4 × 1,600 m at 10K pace", where: "Thursday quality weeks, alternating with tempo" },
      { name: "Norwegian 4 × 4", tier: "A", helps: "VO2max", dose: "4 × 4 min at 90–95% HRmax with 3-min easy recoveries, ~38 min total; +7.2% VO2max in 8 weeks in the Helgerud trial. On the run, not the rower, when the 10K is the goal", where: "Thursday quality weeks. Same slot as the intervals, alternating" },
      { name: "Tempo / threshold run", tier: "A/B", helps: "10K race pace. A 10K is raced at or above threshold", dose: "20 min continuous, or 2 × 10–15 min with 90 sec–2 min rest, 1× / week", where: "Thursday, alternating with VO2 weeks (Weeks 5 and 9)" },
      { name: "Long run", tier: "B", helps: "10K endurance", dose: "Build about half a mile at a time, cut back every fourth week. The 10% rule itself has no evidence behind it (Damsted 2018 review; the GRONORUN trial found 10% and 24% weekly builds injured runners at the same rate, 20.8% vs 20.3%). What holds up: no big jumps. In a 5,205-runner study, a single run more than 10% longer than the longest of the prior 30 days raised overuse-injury rate", where: "Tuesday, building toward 6.2 miles across the block, with cutbacks every fourth week and a taper after the 10K test" },
      { name: "Strides", tier: "B", helps: "Neuromuscular speed without fatigue", dose: "4–6 × 20 sec fast, walk-back recovery, after an easy run 1–2× / week", where: "Thursday easy weeks" },
      { name: "Hill sprints", tier: "B", helps: "Running power and economy", dose: "4–6 × 8–10 sec uphill, full walk-back, 1× / week, Weeks 3+", where: "Thursday Week 3, after the strides" },
      { name: "Downhill running practice", tier: "C", helps: "Eccentric tolerance for hiking and ski descents", dose: "Short controlled repeats on a gentle grade, Weeks 5+ only. Never long steep descents in the return weeks", where: "Tuesday run swap list" },
    ],
    sources: [
      { label: "How to improve VO2max — interval evidence", url: "https://www.runningfront.com/how-to-improve-vo2max/" },
      { label: "HIIT or Zone 2 — the comparison", url: "https://www.umane.com/journal/hiit-or-zone-2" },
      { label: "10K training plan — long-run build", url: "https://heyving.com/training-plans/10k/" },
      { label: "5K to 10K plan — intermediate template", url: "https://www.pacenotes.run/blog/2026-09-21-5k-to-10k-training-plan-intermediate.html" },
    ],
  },
  {
    title: "Plyometrics & power",
    intro:
      "Plyo builds jump power, running economy, and tendon stiffness. One drill a day, first in Block A, rotating by week so the drills spread across days instead of stacking into one session. Twice a week, 48–72 hours apart. Rebuild Weeks 1–2 are Friday only, while the base comes back. Always fresh, never as a finisher. Stop when landings get loud.",
    items: [
      { name: "Pogo hops / ankle hops", tier: "B", helps: "Achilles tendon stiffness, fast stretch-shortening cycle", dose: "3 × 10, low height, quiet landings. The entry drill for Weeks 1–2", where: "Block A on Monday and Friday (plyo first) and run warm-ups" },
      { name: "Countermovement / squat jump", tier: "B", helps: "Vertical power", dose: "4 × 5, full intent, full rest", where: "Block A on Monday and Friday (plyo first)" },
      { name: "Box jump: land soft, step down", tier: "B", helps: "Power with a safe landing", dose: "5 × 5, 2–3 min rest; never jump down off the box", where: "Friday Block A (plyo first)" },
      { name: "Lateral bound-and-stick", tier: "A/B", helps: "Ski ACL protection, lateral control", dose: "3 × 6 / side, 2-sec stick, knee over second toe", where: "Block A on Monday and Friday (lateral bound) and Monday's lateral step-downs" },
      { name: "Skater hop", tier: "B", helps: "Frontal-plane power for ski turns", dose: "3 × 20 sec or 3 × 8 / side", where: "Friday plyo rotation and Monday Block B swaps" },
      { name: "Drop landing / step-off & stick", tier: "B", helps: "Landing mechanics. Quiet, knees tracking over toes", dose: "3 × 6; raise the box only when landings stay quiet", where: "Friday Block A (plyo first), Rebuild phase" },
      { name: "Single-leg hop to stick", tier: "B", helps: "Single-leg landing control", dose: "3 × 5–8 / side, Weeks 4+", where: "Friday Block A (plyo first), in the weekly rotation" },
      { name: "Medicine-ball chest pass / throw", tier: "B/C", helps: "Upper-body power, climbing antagonist", dose: "3 × 6–8, maximal intent", where: "Friday Block A (plyo first), in the weekly rotation" },
    ],
    sources: [
      { label: "Plyometric programming guide — contacts & progression", url: "https://research.poin-t-go.com/en/guides/plyometric-programming-guide" },
      { label: "Why smart jump training belongs in your program", url: "https://www.strathconaphysicaltherapy.com/blog/you-cant-skip-plyos-why-smart-jump-training-belongs-in-your-program" },
    ],
  },
  {
    title: "Knee, hip & tendon prehab: ski and descent protection",
    intro:
      "The strongest prehab evidence in the sweep. Ski knees need eccentric, single-leg, and lateral work, not just squats. Plus both calf muscles and downhill braking endurance.",
    items: [
      { name: "Nordic hamstring curl", tier: "A/B", helps: "Hamstring injury prevention, ACL support (hamstrings resist tibial slide)", dose: "Start band-assisted / partial-range 1–2 × 3–5, build to 2–3 × 3–6, 2× / week. Petersen's trial: 3.8 vs 13.1 injuries per 100 player-seasons (RR 0.29); meta-analysis RR ≈ 0.49. See the caveat below", where: "Friday Block C as the primary finisher; second dose pickable as a Wednesday swap" },
      { name: "Copenhagen plank", tier: "A", helps: "Groin / adductor strength, ski edge control", dose: "Harøy ladder: Weeks 1–2, 2 × 3–5 / side → Weeks 5–6, 3 × 12–15 → then 1× / week maintenance. 41% fewer groin problems and +35.7% eccentric adductor strength in 8 weeks", where: "Wednesday Block B and the knee block (Mon / Fri)" },
      { name: "Slow step-down", tier: "B", helps: "Downhill braking capacity for hiking and ski descents", dose: "4 sec down / 1 sec up. 4-inch step 3 × 8 / side → 6-inch 3 × 10 → 8-inch 3 × 8 with 10–20 lb", where: "Monday Block A and the knee block" },
      { name: "Wall sit", tier: "B", helps: "Isometric quad endurance in ski stance, patellar tendon loading", dose: "Build 3 × 45 sec toward 90 sec. Also usable before a run or ski day as a primer", where: "Rotates through the knee block and the rest-day sheet" },
      { name: "Calf raises: straight knee AND bent knee", tier: "B", helps: "Gastrocnemius + soleus. The soleus does most of running's stance work", dose: "3 × 10–15 each version, 2-sec up / 3-sec down, heel below the step. Bent knee shifts load to the soleus only modestly, so do both. Standing work grew the gastroc 9–12% in 12 weeks vs under 2% seated", where: "Friday Block B (bent-knee in the swap list) and the knee block" },
      { name: "Isometric holds: Spanish squat, split squat, calf", tier: "B/C", helps: "Quad and Achilles tendon capacity at low joint load", dose: "3 × 30–45 sec / side. Isometrics also gave short-term pain relief in tendon studies, but that evidence is one small study (n = 6). A tool, not the programme", where: "Rotates through the knee block after Block A" },
      { name: "Heavy-slow tempo squat", tier: "A in tendinopathy", helps: "Patellar tendon capacity", dose: "3 sec up / 3 sec down, 3 × 8 at ~10RM, on one squat session in a while. All the heavy-slow trials were in people with tendinopathy. Borrow the tempo, not the diagnosis", where: "An option on Wednesday squat day. Same anchor, slower tempo" },
      { name: "Decline single-leg squat", tier: "A in tendinopathy", helps: "Patellar tendon capacity check", dose: "Rehab dose is 3 × 15 twice a day, far too much for prehab. Here: 2 × 8 / side, twice a week at most", where: "Monday step-down swap list" },
      { name: "Side-lying hip abduction", tier: "B", helps: "Glute-med endurance, knee tracking", dose: "3 × 15–20 / side, slow. About twice the glute-med activity of a clamshell, so it replaces clamshells and band walks rather than stacking with them", where: "Rotates through the knee block" },
      { name: "Lateral lunge / Cossack squat", tier: "B", helps: "Frontal-plane strength for carved ski turns", dose: "3 × 8–10 / side", where: "Monday Block B and Friday Block B" },
      { name: "Tibialis raises", tier: "C", helps: "Shin strength, dorsiflexion. Cheap shin-splint insurance (low evidence, harmless)", dose: "3 × 15–20", where: "Wednesday Block B and the rest-day top-up" },
    ],
    sources: [
      { label: "Nordic hamstring curl — in-season dose & trial results", url: "https://fractall.fit/blog/posts/nordic-hamstring-curl-in-season-dose" },
      { label: "Copenhagen adductor — Harøy trial summary", url: "https://bolzn.app/knowledge/adduktoren-leistenschmerzen.en.html" },
      { label: "Ski season prep — protecting your knees (BYLT)", url: "https://www.byltpt.com/blog/ski-season-prep-how-to-protect-your-knees-before-bluewood-opens" },
      { label: "Hiking downhill — step-down training plan", url: "https://www.victoryperformancept.com/blog/2026/9/4/hiking-downhill-knee-pain-training-plan" },
      { label: "Exercise prescription for tendinopathy — heavy-slow & isometrics", url: "https://pocketphysio.app/guides/exercise-prescription-for-tendinopathy/" },
      { label: "How to do calf raises — gastroc vs soleus evidence", url: "https://www.ahumanweb.com/training/how-to-do-calf-raises" },
    ],
  },
  {
    title: "Climbing: grip, fingers & antagonist balance",
    intro:
      "Order for climbing: fingers, pulling, then push. Fingers adapt slowest, so this starts easy and builds over weeks. The hangboard trial (finger force up ~17%) used experienced climbers. That is why max hangs are out this block.",
    items: [
      { name: "Dead hang (active shoulders)", tier: "B/C", helps: "Grip, shoulder health. The entry-level finger dose", dose: "2–3 × 20–30 sec, shoulders set down and back, never a passive dangle", where: "Wednesday Block C grip slot, and the Wednesday mobility rotation" },
      { name: "Hangboard low-intensity holds / repeaters", tier: "B", helps: "Forearm endurance, pump resistance", dose: "7 sec on / 3 sec off × 6 per set, large edge (20 mm+), open hand. Weeks 4+ only, and only alongside regular climbing. If you climb that week, climbing replaces this, never adds to it", where: "Wednesday grip slot swap list" },
      { name: "Weighted pull-up", tier: "B", helps: "The best gym proxy for climbing pulling", dose: "3–5 × 3–6 once bodyweight sets of 8+ are clean", where: "Wednesday Block A (pull-up slot)" },
      { name: "Scapular pull-up", tier: "C", helps: "Shoulder-blade control. The first link of every pull", dose: "3 × 8, depress and retract without bending the elbows", where: "Wednesday grip slot swap list" },
      { name: "Finger extensor band work", tier: "C", helps: "Antagonist balance for the finger flexors", dose: "3 × 15–20, light", where: "Wednesday grip slot swap list" },
      { name: "Wrist curls, reverse curls, pronation", tier: "C", helps: "Climber's-elbow prehab, forearm endurance", dose: "3 × 12–15, slow eccentrics", where: "Deadlift Day finisher (reverse wrist curl) and the Wednesday grip slot swap list" },
      { name: "Face pull + band / cable external rotation", tier: "B/C", helps: "Rear delt, rotator cuff, scapular balance. The work pressing and climbing both neglect", dose: "Face pull 3 × 15–25 light; external rotation 3 × 15–20 / side", where: "Monday Block B, Friday finisher swap list, warm-ups" },
    ],
    sources: [
      { label: "Climbing training guide — hangboard & finger evidence", url: "https://strathlon.com/guide-training-climbing" },
      { label: "Resistance training in climbers — meta-analysis (PMC)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9092147/" },
    ],
  },
  {
    title: "Core, carries, balance & mobility",
    intro:
      "Core here means anti-movement: resist extension, rotation, and side-bending. That is what skiing, climbing, and running need. Flexibility is strength at length plus short stretches after training. Stretching alone never prevented injuries in the trials.",
    items: [
      { name: "McGill Big 3: curl-up, bird dog, side plank", tier: "B", helps: "Spine-sparing core endurance", dose: "Curl-up in short pyramids with 8–10-sec holds; bird dog 3 × 8 / side with 6–8-sec holds; side plank 3 × 15–30 sec / side. Endurance, not max holds, neutral spine", where: "Spread across the Mon / Tue / Wed / Fri core rotations" },
      { name: "Pallof press", tier: "B", helps: "Anti-rotation. The core quality generic plans miss", dose: "3 × 10 / side, 2-sec hold pressed out", where: "Core rotations on all five days" },
      { name: "Dead bug", tier: "B", helps: "Anti-extension, the safer default when hanging leg raises would aggravate the back", dose: "3 × 8 / side, low back pressed to the floor", where: "Core rotations and warm-ups" },
      { name: "Farmer & suitcase carries", tier: "C", helps: "Grip, trunk under gait, traps, conditioning", dose: "3 × 30–40 m at roughly half bodyweight per hand (the Dan John standard); suitcase 3 × 20–30 m / side", where: "Wed / Thu / Fri core rotations and conditioning medleys" },
      { name: "Single-leg balance & 3-direction reaches", tier: "B", helps: "Proprioception for trails and ski landings", dose: "3 × 30 sec / side, progressing eyes-open → eyes-closed → foam → dynamic. Balance training cut ankle re-sprains 45–60%, and real change takes 6–8 weeks", where: "Mobility rotations (single-leg balance reach) and the knee block" },
      { name: "Hamstring strength at length + short stretches", tier: "A/B", helps: "Hamstring strength and range. Loaded length changes more durably than passive stretching alone", dose: "RDLs / Nordics / slider curls in the strength days, plus 2 × 30–60 sec stretches after training, flat back, never bouncing", where: "Strength days and the closing stretch block on every day" },
      { name: "Thoracic rotation & ankle dorsiflexion work", tier: "C", helps: "Squat depth, overhead and climbing positions", dose: "Open books / quadruped rotations 2 × 8–10 / side; knee-to-wall 3 × 10 / side", where: "Warm-up mobility rotations on every day" },
      { name: "Sled push / drag", tier: "C", helps: "Conditioning with almost no eccentric load. Fitness without DOMS in a 5-day week", dose: "4–6 × 20–30 m, heavy but moving", where: "Monday and Wednesday conditioning rotations" },
      { name: "Turkish get-up (light)", tier: "C", helps: "Whole-body control, shoulder stability", dose: "2–3 × 3 / side, slow. Skill work, kept light, Weeks 3+", where: "Wednesday core rotation" },
    ],
    sources: [
      { label: "McGill Big 3 dosing", url: "https://www.priorityme.com/blog/training-around-back-pain" },
      { label: "Proprioception exercises — balance progression & re-sprain data", url: "https://www.michiganfootdoctors.com/proprioception-exercises-ankle/" },
      { label: "The essential guide to farmer's walks & loaded carries", url: "https://www.rdellatraining.com/the-essential-guide-to-farmers-walks-and-loaded-carries/" },
      { label: "Stretching routine evidence — timing & dose", url: "https://www.coachcmfit.com/blog/best-stretching-routine-for-flexibility" },
    ],
  },
];

export const HELP_NOT_NOW: { name: string; why: string }[] = [
  { name: "Depth jumps", why: "Highest-intensity plyo there is. Not after a break. Reintroduce Week 7+ at the earliest, and only if landings are quiet with no knee or Achilles soreness the next day." },
  { name: "Campus board", why: "The highest finger-pulley load in climbing training. Deferred until there's a 6+ week hangboard base and zero finger pain. Not this block." },
  { name: "Max hangboard hangs & full crimps", why: "The finger-force trial behind hangboarding used climbers with an established base. Fingers adapt slowest; this block uses dead hangs and low-intensity repeaters only." },
  { name: "Tabata / 20-sec sprint HIIT as the VO2max tool", why: "It feels brutal but spends under 4–5 minutes above 90% HRmax. It under-doses the exact thing it claims to train. The 4×4 and 3–5-minute intervals do the job instead." },
  { name: "Sit-ups / crunches as a core staple", why: "Repeated loaded lumbar flexion is the disc-loading mechanism in McGill's lab work. Anti-movement core (Big 3, Pallof, carries) covers the need without it." },
  { name: "Hand grippers", why: "Crushing grip is the least relevant grip for climbing holds, and hangs + carries already train grip. Redundant, so it's out." },
  { name: "Long static stretching before lifting", why: "Holds over 60 seconds right before lifting cut strength 4–8% and power ~3% acutely. Dynamic work goes before; static stretching goes after training." },
  { name: "Starting Nordics at 3 × 10, or the full 4×4 in Week 1", why: "The return ramp comes first: Weeks 1–2 at 50–60% of pre-break load and volume, +10–15% a week, 2–4 reps short of failure. VO2max falls ~7% in two weeks off and ~14% by four. The fitness comes back; tendon tolerance is what lags." },
  { name: "Bro split, Olympic lifting, or CrossFit-style training as the whole programme", why: "Each misses something this program needs: weekly frequency per muscle, a 10K build, or a fixed squat / deadlift / press progression. Pieces of each are already in. As the whole programme, none fit." },
];

export const HELP_CAVEATS: string[] = [
  "Nordic-only injury prevention is inconclusive on reappraisal: pooled RR 0.56 with a confidence interval (0.20–1.52) that crosses 1. Nordics earn their place as part of a programme (RDLs, hinges, and total load management alongside), not as a talisman.",
  "The Copenhagen, Nordic, and heavy-slow-resistance trials were run mostly in footballers and in people with tendinopathy, not in healthy ski / climb / run athletes. The transfer here is by mechanism, not by direct trial on this athlete.",
  "A runner-specific meta-analysis (Wu 2024, 9 RCTs, 1,904 runners) found no overall injury reduction from exercise programmes, except in supervised settings. The list alone isn't the intervention; form checks and coaching (the Eastside model) are part of why it works.",
  "Isometric pain relief for tendons rests on one small study (n = 6, pain 7.0 → 0.0/10) that hasn't replicated reliably. The holds are in for tendon loading and capacity, not as a promised analgesic.",
  "Eastside Athletics publishes its philosophy and session flow (strength, mobility, and rehab fundamentals; mastery and tempo before intensity), but no exercise list, sets and reps, or week-by-week programme. The 'Eastside style' fit here is inferred from that philosophy, not copied from a programme document.",
  "Sex, age, bodyweight, current lifts, climbing grade, and ski level weren't part of the research brief, so every load above is given as % of max, RPE, or bodyweight-relative, never as kilograms to hit.",
  "Step-down and wall-sit work targets eccentric quad capacity for descents. The doses are starting points, not prescriptions.",
];

export const REST_DAY_NOTE =
  "Rest day. Or hike, ski, or bike as easy activity. Not a training day.";

export const PROGRAM_RULES: string[] = [
  "Hard work first, while you're fresh. Warm-up, heavy lifts and plyo, accessories, core, conditioning. Stretches close every session, done while warm.",
  "About 90 minutes, stretches included. Running long? Cut conditioning first, then a Block C round. Never rush the heavy lifts.",
  "One barbell anchor per day. Press Monday, squat Wednesday, deadlift Friday. Never two bench variations on one day. Never a second anchor on top.",
  "Anchors run at RPE 7–8: every set ends with 1–2 good reps left. In Rebuild (the first block, Weeks 1–3) they run at RPE 6–7, with 2–3 reps left. Top the rep range on all sets, then add weight next week (2.5 kg upper, 5 kg lower).",
  "No machines by default. Barbells, dumbbells, kettlebells, cables, bodyweight. Dips and pull-ups included.",
  "Upper chest twice a week, split across days. Cable flys and feet-elevated push-ups on Monday. Incline dumbbell press with dips on Wednesday. Incline at about 30°. Steeper is shoulder work.",
  "Arms get direct work every strength day, as a supersetted finisher pair after the main work: pushdown + EZ-bar curl on Press Day, incline curl + overhead extension on Squat Day, hammer curl + reverse wrist curl on Deadlift Day. Rebuild 2 + 2, Build 3 + 2 / 3 + 2 / 2 + 2, Peak 2 + 2, taper 1 + 1. Stop 1–2 reps short of failure.",
  "Athletic style, after Eastside Athletics in Bellevue. Train hard, move well, move often. Sled pushes, carries, swings, med-ball throws, box jumps (always step down).",
  "The small stuff rotates weekly: mobility, core, conditioning, the knee bonus drill. Everything except the barbell anchors has a swap. The anchors and the run progression stay fixed, so progress is measurable.",
  "Long run grows about half a mile at a time, never a big jump. Deload weeks cut it back on purpose. A run feels hard twice in a row? Repeat the week.",
  "Thursday alternates VO2 intervals and tempo. It sits between squat and deadlift day, the tight spot in the week. Legs flat on Friday? Move Thursday to the bike or rower.",
  "Deload every fourth week. Volume drops 40–60%. Loads stay. A deload is less work, not a week off.",
  "The program has no end date. Training runs in goal blocks of 12, 16, or 20 weeks. Ski readiness comes first in this block, because it is already ski season. The 10K test and climbing strength are longer-term goals. After the taper, the next block starts at Base volume with heavier loads.",
  "Pain over 3/10, or anything sharp: stop that move and swap it. Squat to split squat, jump to landing drill, run to bike.",
  "Ski-first in season: ski days are the leg load. Heavy ski weeks run leg volume about half of Build with intensity held, 2 strength days, runs easy. No heavy legs within 48 hours before skiing, or 72 hours after a multi-day trip. Swap the day, do not stack it. Arms can still progress.",
  "Tendon work rides inside the normal work: holds rotate through the knee block, calf raises hold 2 seconds at the top, slow eccentrics load tendons heavy and slow. Tendons adapt slower than muscle. Add time first, then load. Never bounce a hold.",
  "The knee work builds strength for skiing and descents. It is not rehab. Swelling, locking, giving way, or soreness past a day or two: see a physio.",
  "Hinges and Nordics build hamstring strength through range, back flat. Short stretches close every session.",
  "Back pain with pain below the knee, numbness, leg weakness, bladder or bowel changes, a fall, fever, or unexplained weight loss is not a training problem. Get checked promptly.",
  "Prehab pain rule: 3/10 or under during the work, and no worse the next morning. Worse next day? Less load or less range next time.",
  "Finger work progresses slowest. Dead hangs and easy holds first. Hangboard from Week 4, easy repeaters only, and only if you climb regularly. No max hangs, no full crimps, no campus board this block. A climbing session replaces the Wednesday grip slot.",
];

// The rules above describe Version 2. Version 1 keeps its own arm
// and ski rules, so restoring it restores its instructions too.
export function programRulesFor(version: ProgramVersion): string[] {
  if (version === 2) return PROGRAM_RULES;
  return PROGRAM_RULES.map((rule) => {
    if (rule.startsWith("Arms get direct work"))
      return "Arms get direct work every strength day, in the finisher: biceps curl on Press Day, reverse wrist curl for the forearms on Squat Day, triceps pushdown on Deadlift Day. Two sets in Rebuild, deload, and taper weeks, three otherwise. Pressing, pulling, and grip train arms secondarily; this is the direct dose.";
    if (rule.startsWith("Ski-first in season"))
      return "Heavy ski weeks: 2 strength days, runs easy.";
    return rule;
  });
}
