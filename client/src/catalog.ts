// The comprehensive exercise list: every exercise in the program,
// across all days, blocks, warm-ups, cool-downs, rest days, swaps and
// alternatives, tagged with the muscle groups it trains.
//
// The program template lives in program.ts. This module walks the
// full template (a 20-week block covers the longest goal block, plus
// the first block's Rebuild weeks and a later block's Base weeks),
// tags every distinct exercise, and builds the payload that the
// server stores in the local database (exercise_catalog +
// exercise_occurrences). The stored list is a template, not a dated
// plan: occurrences carry the week inside a goal block, so the same
// list serves 12, 16, and 20-week blocks and every block after,
// unbounded. When the program changes, the hash changes and the app
// re-syncs the stored list on next open.

import { getRestDayPlan, getWeekPlan, type Block, type ProgramVersion, type Slot } from "./program";

export const MUSCLES = [
  "Chest",
  "Front delts",
  "Side delts",
  "Rear delts",
  "Rotator cuff",
  "Serratus",
  "Lats",
  "Upper back",
  "Upper traps",
  "Lower back",
  "Biceps",
  "Triceps",
  "Forearms & grip",
  "Neck",
  "Abs",
  "Obliques",
  "Hip flexors",
  "Glutes",
  "Glute med",
  "Adductors",
  "Quads",
  "Hamstrings",
  "Calves",
  "Tibialis",
  "Cardio",
] as const;

export type Muscle = (typeof MUSCLES)[number];

export interface ExerciseTag {
  primary: Muscle[];
  secondary: Muscle[];
  pattern: string;
}

const TAGS = new Map<string, ExerciseTag>();

function tag(
  names: string[],
  primary: Muscle[],
  secondary: Muscle[],
  pattern: string,
) {
  for (const name of names) {
    TAGS.set(normalizeName(name), { primary, secondary, pattern });
  }
}

export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/step-downs$/, "step-down");
}

// ---- pressing: chest, shoulders, triceps ----
tag(["Barbell Bench Press"], ["Chest"], ["Front delts", "Triceps"], "Horizontal push");
tag(
  ["Incline DB Press", "Incline Barbell Press", "Reverse-Grip DB Press", "Incline Squeeze Press"],
  ["Chest", "Front delts"],
  ["Triceps"],
  "Incline push",
);
tag(
  ["Low-to-High Cable Fly", "Incline DB Fly", "Single-Arm Cable Fly", "Cable Fly — Mid Height"],
  ["Chest"],
  ["Front delts", "Biceps"],
  "Chest isolation",
);
tag(
  ["Feet-Elevated Push-Up", "Weighted Push-Up", "Decline Push-Up Hold"],
  ["Chest"],
  ["Front delts", "Triceps", "Abs"],
  "Horizontal push",
);
tag(["Close-Grip Push-Up"], ["Triceps", "Chest"], ["Front delts"], "Horizontal push");
tag(
  ["Parallel-Bar Dip", "Weighted Dip", "Ring Dip", "Bench Dip"],
  ["Chest", "Triceps"],
  ["Front delts"],
  "Vertical push",
);
tag(
  ["Overhead Press", "DB Shoulder Press", "Half-Kneeling Press", "Z Press", "Push Press", "Pike Push-Up"],
  ["Front delts"],
  ["Side delts", "Triceps", "Upper traps", "Abs"],
  "Vertical push",
);
tag(["Landmine Press"], ["Front delts", "Chest"], ["Triceps", "Serratus", "Obliques"], "Vertical push");
tag(["Scap push-ups"], ["Serratus"], ["Chest", "Abs"], "Scapular control");

// ---- pulling: lats, upper back, biceps ----
tag(
  ["Pull-Up", "Band-Assisted Pull-Up", "Neutral-Grip Pull-Up", "Chest-to-Bar Pull-Up", "Cable Lat Pulldown", "Single-Arm Cable Pulldown"],
  ["Lats"],
  ["Biceps", "Upper back", "Forearms & grip", "Rear delts"],
  "Vertical pull",
);
tag(["Chin-Up"], ["Lats", "Biceps"], ["Upper back", "Forearms & grip"], "Vertical pull");
tag(
  ["Single-Arm Row", "Single-Arm DB Row", "Bent-Over DB Row", "Meadows Row"],
  ["Lats", "Upper back"],
  ["Biceps", "Rear delts", "Forearms & grip", "Obliques"],
  "Horizontal pull",
);
tag(
  ["Chest-Supported Row", "Seated Cable Row", "Wide-Grip Cable Row", "T-Bar Row", "Pendlay Row", "Inverted Row"],
  ["Upper back", "Lats"],
  ["Biceps", "Rear delts", "Forearms & grip"],
  "Horizontal pull",
);
tag(
  ["Face Pull", "Band Pull-Apart", "Rear-Delt Fly"],
  ["Rear delts", "Upper back"],
  ["Rotator cuff", "Upper traps"],
  "Shoulder health",
);
tag(["Cable External Rotation"], ["Rotator cuff"], ["Rear delts"], "Shoulder health");
tag(["Y-Raise", "Cable Y-Raise", "Prone Trap Raise"], ["Upper back", "Rear delts"], ["Upper traps", "Rotator cuff"], "Shoulder health");
tag(["Scapular Pull-Up"], ["Lats", "Upper back"], ["Forearms & grip"], "Vertical pull");

// ---- direct arms and grip ----
tag(["Dumbbell Biceps Curl", "Cable Curl", "EZ-Bar Curl", "Incline DB Curl"], ["Biceps"], ["Forearms & grip"], "Arm isolation");
tag(["Lateral Raise", "Cable Lateral Raise"], ["Side delts"], ["Upper traps"], "Shoulder isolation");
tag(["Hammer Curl"], ["Biceps", "Forearms & grip"], [], "Arm isolation");
tag(
  ["Cable Triceps Pushdown", "Overhead Cable Triceps Extension"],
  ["Triceps"],
  [],
  "Arm isolation",
);
tag(["Reverse Wrist Curl"], ["Forearms & grip"], [], "Forearm isolation");
tag(["Wrist Curl", "Finger Extensor Band"], ["Forearms & grip"], [], "Forearm isolation");
tag(
  ["Dead Hang", "Hangboard — Low-Intensity Holds"],
  ["Forearms & grip"],
  ["Lats", "Upper back"],
  "Grip",
);

// ---- squat and single-leg: quads, glutes ----
tag(
  ["Front Squat", "Zercher Squat", "Goblet Squat"],
  ["Quads", "Glutes"],
  ["Hamstrings", "Lower back", "Abs", "Upper back"],
  "Squat",
);
tag(
  [
    "Bulgarian Split Squat",
    "Split Squat",
    "Front-Foot-Elevated Split Squat",
    "Heel-Elevated Split Squat",
    "ATG Split Squat",
    "Deep Split Squat",
    "Split squat — slow lower",
  ],
  ["Quads", "Glutes"],
  ["Hamstrings", "Glute med", "Calves"],
  "Single-leg",
);
tag(
  ["Reverse Lunge", "Reverse Lunge — Slow Lower", "Deficit Reverse Lunge"],
  ["Quads", "Glutes"],
  ["Hamstrings", "Glute med", "Calves"],
  "Single-leg",
);
tag(
  ["Slow Eccentric Step-Down", "Lateral Step-Down", "Decline Single-Leg Squat", "Skater Squat"],
  ["Quads", "Glute med"],
  ["Glutes", "Calves"],
  "Single-leg descent",
);
tag(
  ["Step-Up", "Lateral Step-Up", "Peterson Step-Up"],
  ["Quads", "Glutes"],
  ["Glute med", "Calves", "Hip flexors"],
  "Single-leg",
);
tag(
  ["Lateral Lunge", "Sliding Lateral Lunge", "Curtsy Lunge"],
  ["Glutes", "Adductors", "Quads"],
  ["Glute med", "Hamstrings"],
  "Lateral / frontal plane",
);
tag(["Cossack Squat"], ["Adductors", "Glutes", "Quads"], ["Hamstrings", "Glute med"], "Lateral / frontal plane");
tag(["Spanish Squat"], ["Quads"], ["Glutes", "Calves"], "Squat");
tag(
  ["Wall sit", "Spanish squat hold", "Split squat hold (lunge hold)", "Ski tuck hold"],
  ["Quads"],
  ["Glutes", "Calves"],
  "Isometric tendon hold",
);
tag(["Terminal knee extensions (band)"], ["Quads"], [], "Knee isolation");

// ---- hinge and posterior chain ----
tag(
  ["Conventional Deadlift", "Trap Bar Deadlift", "Kettlebell Deadlift"],
  ["Glutes", "Hamstrings", "Lower back"],
  ["Quads", "Upper traps", "Forearms & grip", "Lats"],
  "Hinge",
);
tag(
  ["Romanian Deadlift", "B-Stance RDL", "Single-Leg RDL", "Cable Single-Leg RDL"],
  ["Hamstrings", "Glutes"],
  ["Lower back", "Glute med", "Forearms & grip"],
  "Hinge",
);
tag(["Good Morning"], ["Hamstrings", "Glutes", "Lower back"], ["Upper back"], "Hinge");
tag(
  ["Hip Thrust", "Single-Leg Hip Thrust"],
  ["Glutes"],
  ["Hamstrings", "Quads"],
  "Hip extension",
);
tag(
  ["Nordic Curl (assisted)", "Slider Leg Curl"],
  ["Hamstrings"],
  ["Glutes", "Calves"],
  "Knee flexion",
);
tag(["Single-leg long-lever bridge hold"], ["Hamstrings", "Glutes"], ["Lower back"], "Isometric hold");
tag(["Kettlebell Swing", "Kettlebell swing EMOM"], ["Glutes", "Hamstrings"], ["Lower back", "Lats", "Forearms & grip", "Cardio"], "Hinge power");

// ---- hips: abductors, adductors ----
tag(
  ["Copenhagen Plank", "Copenhagen plank / side plank leg lift"],
  ["Adductors", "Obliques"],
  ["Glute med", "Abs"],
  "Groin strength",
);
tag(["Cable Hip Adduction", "Side-Lying Hip Adduction"], ["Adductors"], ["Glutes"], "Groin strength");
tag(["Side-lying hip abduction"], ["Glute med"], ["Glutes"], "Hip abduction");
tag(["Side Plank with Leg Lift"], ["Glute med", "Obliques"], ["Abs", "Adductors"], "Hip abduction");

// ---- calves, shins, ankles, balance ----
tag(
  ["Slow Calf Raises", "Single-Leg Calf Raise", "Standing DB Calf Raise", "Deficit Calf Raise", "Standing Calf Raise"],
  ["Calves"],
  ["Tibialis"],
  "Calf isolation",
);
tag(["Bent-Knee Calf Raise"], ["Calves"], [], "Calf isolation (soleus)");
tag(["Single-leg calf raise hold"], ["Calves"], ["Tibialis"], "Isometric tendon hold");
tag(
  ["Tibialis Raises", "Wall Toe Raises", "Band Dorsiflexion", "Tib Bar Raises"],
  ["Tibialis"],
  [],
  "Shin isolation",
);
tag(
  ["Single-leg balance", "Single-leg balance reach"],
  ["Glute med", "Calves"],
  ["Quads", "Tibialis"],
  "Balance",
);

// ---- core, carries, rotation ----
tag(["Dead bug", "Hollow hold", "Front plank", "Plank shoulder taps"], ["Abs"], ["Hip flexors", "Obliques"], "Core anti-extension");
tag(["McGill curl-up"], ["Abs"], ["Hip flexors"], "Core");
tag(["Bird dog"], ["Lower back", "Glutes"], ["Abs", "Upper back"], "Core stability");
tag(["Side plank"], ["Obliques"], ["Abs", "Glute med"], "Core anti-lateral-flexion");
tag(["Pallof press"], ["Obliques", "Abs"], ["Glutes"], "Core anti-rotation");
tag(["Cable chop", "Cable chop / med-ball slam"], ["Obliques", "Abs"], ["Glutes", "Lats"], "Rotation power");
tag(["Bear plank drag"], ["Abs", "Obliques"], ["Chest", "Front delts"], "Core stability");
tag(["Turkish Get-Up"], ["Abs", "Obliques", "Glutes"], ["Front delts", "Upper back", "Quads"], "Whole-body control");
tag(
  ["Farmer carry", "Suitcase carry", "Kettlebell Carry Medley"],
  ["Forearms & grip", "Upper traps", "Obliques"],
  ["Glutes", "Calves", "Abs"],
  "Loaded carry",
);
tag(["Sled push + carry medley"], ["Quads", "Glutes", "Calves"], ["Forearms & grip", "Cardio"], "Conditioning");

// ---- plyo and power ----
tag(["Pogo hops", "Light pogo hops"], ["Calves"], ["Quads", "Tibialis"], "Plyo / tendon stiffness");
tag(
  ["Landing sticks", "Low box step-off & stick", "Single-leg hop to stick"],
  ["Quads", "Glutes", "Calves"],
  ["Glute med", "Hamstrings"],
  "Plyo landing",
);
tag(
  ["Box Jump — Step Down", "Countermovement jump"],
  ["Quads", "Glutes", "Calves"],
  ["Hamstrings"],
  "Plyo / power",
);
tag(["Lateral bound", "Ski hops"], ["Glute med", "Glutes", "Calves"], ["Quads", "Adductors"], "Lateral plyo");
tag(["Med-Ball Chest Pass"], ["Chest", "Triceps"], ["Front delts", "Abs"], "Upper-body power");
tag(["Battle ropes"], ["Front delts", "Abs"], ["Lats", "Cardio"], "Conditioning");

// ---- running and cardio ----
tag(
  [
    "Easy Long Run",
    "Easy Run + Strides",
    "Easy Run + Strides + Hill Sprints",
    "Easy Shakeout Run",
    "Tempo Run",
    "VO2 Intervals",
    "Treadmill Run",
    "Flat Trail Run",
    "Downhill Repeats — Gentle Grade",
    "Treadmill Session",
    "Track Session",
  ],
  ["Cardio", "Calves", "Quads"],
  ["Hamstrings", "Glutes", "Hip flexors", "Tibialis"],
  "Running",
);
tag(
  [
    "Bike — Zone 2 Swap",
    "Easy bike",
    "Bike intervals",
    "Bike sprints",
    "Assault bike",
    "Elliptical — Zone 2",
    "Elliptical",
  ],
  ["Cardio", "Quads"],
  ["Glutes", "Calves"],
  "Cardio machine",
);
tag(
  ["Easy Row — Zone 2", "Easy row", "Rower intervals", "Rower or ski-erg", "Ski-erg intervals"],
  ["Cardio", "Lats", "Upper back"],
  ["Glutes", "Hamstrings", "Biceps"],
  "Cardio machine",
);
tag(["Bike or rower"], ["Cardio", "Quads"], ["Glutes", "Lats"], "Cardio machine");
tag(
  ["Incline Treadmill Walk", "Easy walk"],
  ["Cardio", "Glutes", "Calves"],
  ["Hamstrings", "Quads"],
  "Walking",
);
tag(["Jump rope"], ["Calves", "Cardio"], ["Tibialis", "Quads"], "Plyo / conditioning");
tag(["Sled push (light) or bike intervals"], ["Quads", "Glutes", "Cardio"], ["Calves"], "Conditioning");

// ---- warm-up mobility, aimed at the day's staple ----
tag(["Lying Y stretch"], ["Chest", "Front delts"], ["Upper back"], "Warm-up mobility");
tag(["Arm swings"], ["Chest", "Front delts"], ["Rear delts"], "Warm-up mobility");
tag(["Shoulder CARs"], ["Rotator cuff", "Front delts"], ["Rear delts", "Side delts"], "Warm-up mobility");
tag(["Wall slides"], ["Upper back", "Front delts"], ["Rotator cuff", "Serratus"], "Warm-up mobility");
tag(
  ["Book openers", "Quadruped thoracic rotations", "Thread the needle"],
  ["Upper back"],
  ["Chest", "Obliques"],
  "Thoracic mobility",
);
tag(
  ["90/90 hip switches", "90/90 lift-offs", "90/90 hold"],
  ["Glutes", "Glute med"],
  ["Hip flexors", "Adductors"],
  "Hip mobility",
);
tag(["Goblet squat pry", "Deep squat hold"], ["Quads", "Glutes", "Adductors"], ["Calves", "Lower back"], "Squat mobility");
tag(["Cossack squat rocks"], ["Adductors", "Glutes"], ["Quads"], "Hip mobility");
tag(["Hip airplane (supported)"], ["Glute med", "Glutes"], ["Hamstrings", "Obliques"], "Hip mobility");
tag(
  ["Knee-over-toe ankle rocks", "Ankle rocks"],
  ["Tibialis", "Calves"],
  ["Quads"],
  "Ankle mobility",
);
tag(
  ["Leg swings front-to-back"],
  ["Hip flexors", "Hamstrings"],
  ["Glutes"],
  "Warm-up mobility",
);
tag(["Leg swings side-to-side", "Gate openers / closers"], ["Glute med", "Adductors"], ["Hip flexors"], "Warm-up mobility");
tag(["World's greatest stretch"], ["Hip flexors", "Glutes", "Upper back"], ["Hamstrings", "Quads"], "Warm-up mobility");
tag(["Squat-to-stand"], ["Hamstrings", "Glutes"], ["Quads", "Upper back"], "Warm-up mobility");
tag(["Inchworm to plank"], ["Hamstrings", "Abs"], ["Chest", "Front delts"], "Warm-up mobility");
tag(["Thoracic windmill", "Half-kneeling windmill"], ["Upper back", "Obliques"], ["Hamstrings", "Glutes"], "Thoracic mobility");
tag(["Bear crawl"], ["Abs", "Front delts", "Quads"], ["Hip flexors", "Chest"], "Warm-up mobility");
tag(["Walking lunge with rotation"], ["Quads", "Glutes", "Obliques"], ["Hip flexors", "Upper back"], "Warm-up mobility");
tag(["High knees (easy)"], ["Hip flexors", "Calves"], ["Quads", "Cardio"], "Run drill");
tag(["Butt kicks"], ["Hamstrings", "Calves"], ["Quads"], "Run drill");
tag(["Single-Leg RDL Reach (Bodyweight)"], ["Hamstrings", "Glutes"], ["Glute med", "Lower back"], "Warm-up primer");

// ---- cool-down and rest-day stretches ----
tag(["Doorway chest stretch"], ["Chest"], ["Front delts", "Biceps"], "Stretch");
tag(["Cross-body shoulder stretch"], ["Rear delts"], ["Upper back", "Rotator cuff"], "Stretch");
tag(["Overhead triceps stretch"], ["Triceps"], ["Lats", "Front delts"], "Stretch");
tag(["Child's pose — side reach"], ["Lats", "Lower back"], ["Obliques", "Glutes"], "Stretch");
tag(["Couch stretch", "Half-kneeling hip flexor stretch"], ["Hip flexors", "Quads"], ["Glutes"], "Stretch");
tag(["Figure-4 stretch", "Pigeon stretch"], ["Glutes", "Glute med"], ["Lower back"], "Stretch");
tag(
  [
    "Strap hamstring stretch",
    "Wall hamstring stretch",
    "Half-kneeling hamstring stretch",
    "Standing forward fold",
    "Seated forward fold",
  ],
  ["Hamstrings"],
  ["Lower back", "Calves"],
  "Stretch",
);
tag(["Elephant walk", "Bodyweight good morning"], ["Hamstrings"], ["Glutes", "Lower back"], "Stretch / hinge mobility");
tag(
  ["Calf stretch — straight & bent knee", "Soleus stretch", "Standing calf stretch"],
  ["Calves"],
  ["Tibialis"],
  "Stretch",
);
tag(["Cat-cow"], ["Lower back", "Abs"], ["Upper back"], "Spine mobility");
tag(["Prone press-up"], ["Lower back", "Abs"], ["Glutes"], "Spine mobility");
tag(["Jefferson curl — light"], ["Hamstrings", "Lower back"], ["Glutes"], "Loaded stretch");
tag(["Seated spinal twist", "Supine spinal twist"], ["Obliques", "Lower back"], ["Glutes", "Upper back"], "Stretch");

export function tagFor(name: string): ExerciseTag {
  const found = TAGS.get(normalizeName(name));
  if (!found) throw new Error(`Exercise is missing muscle tags: ${name}`);
  return found;
}

export interface CatalogExercise {
  normalizedName: string;
  name: string;
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
  pattern: string;
}

export interface CatalogOccurrence {
  exerciseNormalizedName: string;
  // Which blocks this occurrence belongs to: the first block's
  // Rebuild weeks differ from a later block's Base weeks; everything
  // from Week 4 on is the same in every block.
  cycleScope: "first-block" | "later-blocks" | "every-block";
  dayIndex: number;
  dayTitles: string[];
  blockId: string;
  blockTitle: string;
  context: string;
  slotIds: string[];
  role: "programmed" | "alternative";
  alternativeFor: string[];
  weeks: number[];
  prescriptions: string[];
  setsByWeek: Record<string, number>;
}

export interface ExerciseCatalogPayload {
  hash: string;
  exercises: CatalogExercise[];
  occurrences: CatalogOccurrence[];
}

function contextFor(block: Block, isHead: boolean): string {
  if (isHead) return "plyo";
  if (block.id === "mobility") return "warm-up";
  if (block.id.endsWith("-stretches")) return "cool-down";
  if (block.id.startsWith("rest-")) return "rest day";
  if (block.id.endsWith("-cond")) return "conditioning";
  if (block.id.endsWith("-finish")) return "finisher";
  if (block.id.endsWith("-knee")) return "knee & leg strength";
  if (block.id.endsWith("-run-block")) return "cardio";
  return "main block";
}

function setsFor(slot: Slot, block: Block, isHead: boolean): number {
  if (block.kind === "superset" && !isHead) return block.rounds;
  const match = slot.prescription.match(/^(\d+)\s*×/);
  return match ? Number(match[1]) : 1;
}

function hashPayload(exercises: CatalogExercise[], occurrences: CatalogOccurrence[]): string {
  const text = JSON.stringify([exercises, occurrences]);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `fnv1a-${(hash >>> 0).toString(16)}-${text.length}`;
}

export function buildExerciseCatalog(version: ProgramVersion = 2): ExerciseCatalogPayload {
  const displayNames = new Map<string, Map<string, number>>();
  const occurrenceMap = new Map<string, CatalogOccurrence>();

  const noteName = (name: string) => {
    const normalized = normalizeName(name);
    const variants = displayNames.get(normalized) ?? new Map<string, number>();
    variants.set(name, (variants.get(name) ?? 0) + 1);
    displayNames.set(normalized, variants);
    return normalized;
  };

  const addOccurrence = (
    occ: Omit<CatalogOccurrence, "weeks" | "prescriptions" | "setsByWeek">,
    week: number,
    prescription: string,
    sets: number,
  ) => {
    // One row per exercise per day/block/context/role. Slot IDs and
    // the exercises an alternative can replace are collected as
    // lists, so rotating warm-up and stretch variants do not explode
    // the stored list into a row per combination.
    const key = [
      occ.cycleScope,
      occ.dayIndex,
      occ.blockId,
      occ.context,
      occ.role,
      occ.exerciseNormalizedName,
    ].join("|");
    const existing = occurrenceMap.get(key);
    if (existing) {
      if (!existing.weeks.includes(week)) existing.weeks.push(week);
      if (!existing.prescriptions.includes(prescription))
        existing.prescriptions.push(prescription);
      for (const t of occ.dayTitles)
        if (!existing.dayTitles.includes(t)) existing.dayTitles.push(t);
      for (const id of occ.slotIds)
        if (!existing.slotIds.includes(id)) existing.slotIds.push(id);
      for (const name of occ.alternativeFor)
        if (!existing.alternativeFor.includes(name)) existing.alternativeFor.push(name);
      existing.setsByWeek[String(week)] =
        (existing.setsByWeek[String(week)] ?? 0) + sets;
      return;
    }
    occurrenceMap.set(key, {
      ...occ,
      weeks: [week],
      prescriptions: [prescription],
      setsByWeek: { [String(week)]: sets },
    });
  };

  const walkWeek = (week: number, cycle: number) => {
    const scope: CatalogOccurrence["cycleScope"] =
      week <= 3 ? (cycle <= 1 ? "first-block" : "later-blocks") : "every-block";
    const plans = [
      ...getWeekPlan(week, cycle, 20, version),
      getRestDayPlan(5),
      getRestDayPlan(6),
    ];
    for (const plan of plans) {
      for (const block of plan.blocks) {
        const groups: { items: Slot[]; isHead: boolean }[] =
          block.kind === "superset"
            ? [
                { items: block.headItems ?? [], isHead: true },
                { items: block.slots, isHead: false },
                { items: block.tailItems ?? [], isHead: false },
              ]
            : [{ items: block.items, isHead: false }];
        for (const group of groups) {
          for (const slot of group.items) {
            const base = {
              cycleScope: scope,
              dayIndex: plan.dayIndex,
              dayTitles: [plan.title],
              blockId: block.id,
              blockTitle: block.title,
              context: contextFor(block, group.isHead),
              slotIds: [slot.id],
            };
            addOccurrence(
              {
                ...base,
                exerciseNormalizedName: noteName(slot.name),
                role: "programmed",
                alternativeFor: [],
              },
              week,
              slot.prescription,
              setsFor(slot, block, group.isHead),
            );
            for (const alt of slot.alternatives ?? []) {
              addOccurrence(
                {
                  ...base,
                  exerciseNormalizedName: noteName(alt.name),
                  role: "alternative",
                  alternativeFor: [slot.name],
                },
                week,
                alt.prescription,
                setsFor({ ...slot, prescription: alt.prescription }, block, group.isHead),
              );
            }
          }
        }
      }
    }
  };

  // A 20-week block is the longest template, so walking it covers
  // every rotation a 12 or 16-week block can reach. Weeks 1-3 are
  // walked twice: once as the first block's Rebuild, once as a later
  // block's Base, because the two differ.
  for (let week = 1; week <= 20; week++) walkWeek(week, 1);
  for (let week = 1; week <= 3; week++) walkWeek(week, 2);

  const exercises: CatalogExercise[] = [...displayNames.entries()]
    .map(([normalizedName, variants]) => {
      // Prefer the most-used spelling; break ties toward the variant
      // with more capital letters (title case over sentence case).
      const name = [...variants.entries()].sort((a, b) => {
        if (b[1] !== a[1]) return b[1] - a[1];
        const caps = (s: string) => s.replace(/[^A-Z]/g, "").length;
        return caps(b[0]) - caps(a[0]);
      })[0]?.[0];
      if (!name) throw new Error(`No display name for ${normalizedName}`);
      const tags = tagFor(name);
      return {
        normalizedName,
        name,
        primaryMuscles: tags.primary,
        secondaryMuscles: tags.secondary,
        pattern: tags.pattern,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const occurrences = [...occurrenceMap.values()].sort((a, b) =>
    [a.dayIndex, a.blockId, a.context, a.role, a.exerciseNormalizedName]
      .join("|")
      .localeCompare(
        [b.dayIndex, b.blockId, b.context, b.role, b.exerciseNormalizedName].join("|"),
      ),
  );
  for (const occ of occurrences) occ.weeks.sort((a, b) => a - b);

  return { hash: `v${version}-${hashPayload(exercises, occurrences)}`, exercises, occurrences };
}
