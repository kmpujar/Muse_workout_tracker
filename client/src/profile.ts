// Personal setup: the answers from the conversational first-run
// onboarding (one natural question at a time — name, goals, issues,
// training days, experience, music taste), and how those answers
// tailor the schedule. Nothing here defaults to any particular
// person's goals, issues, or music: a new user answers for
// themselves, and an install that predates onboarding keeps its
// existing program untouched (legacy profile, see schema.ts).
//
// The schedule derivation is duplicated in server/src/actions.ts,
// where it is authoritative when answers are saved; keep the two in
// step. Templates: 0 Press, 1 Long Run, 2 Squat, 3 Quality Run,
// 4 Deadlift, 5–6 rest. Weekdays are Sunday = 0 … Saturday = 6, and
// a schedule is the template for each weekday, Sunday first.

export const GOALS = [
  { id: "general-athleticism", label: "General athleticism" },
  { id: "strength", label: "Get stronger" },
  { id: "muscle", label: "Build muscle" },
  { id: "10k", label: "Run a 10K" },
  { id: "ski-readiness", label: "Ski readiness" },
  { id: "climbing", label: "Climbing strength" },
] as const;
export type GoalId = (typeof GOALS)[number]["id"];

export const ISSUES = [
  { id: "none", label: "Nothing — all good" },
  { id: "knee", label: "Knee" },
  { id: "hamstrings", label: "Hamstrings" },
  { id: "lower-back", label: "Lower back" },
  { id: "shoulder", label: "Shoulder" },
  { id: "ankle", label: "Ankle" },
  { id: "other", label: "Something else" },
] as const;
export type IssueId = (typeof ISSUES)[number]["id"];

export const EXPERIENCE_LEVELS = [
  {
    id: "beginner",
    label: "New to this",
    detail: "Little or no structured training yet. Sessions open on the shorter version while the base builds.",
  },
  {
    id: "returning",
    label: "Coming back after a break",
    detail: "Trained before, been away a while. The first weeks ramp back up gently.",
  },
  {
    id: "intermediate",
    label: "Training regularly",
    detail: "Comfortable with the main lifts. Full sessions from the start.",
  },
  {
    id: "advanced",
    label: "Experienced",
    detail: "Years of structured training. Full sessions, heavier loads where reps allow.",
  },
] as const;
export type ExperienceId = (typeof EXPERIENCE_LEVELS)[number]["id"] | "unspecified";

export const MUSIC_GENRES = [
  { id: "rock", label: "Rock" },
  { id: "metal", label: "Metal" },
  { id: "hip-hop", label: "Hip-hop" },
  { id: "pop", label: "Pop" },
  { id: "workout-mixes", label: "Workout mixes" },
  { id: "something-else", label: "Something else" },
  { id: "none", label: "No music" },
] as const;
export type MusicGenreId = (typeof MUSIC_GENRES)[number]["id"];

export interface Profile {
  displayName: string;
  goals: string[];
  goalNote: string;
  issues: string[];
  issueNote: string;
  trainingDays: number[];
  schedule: number[];
  experience: string;
  musicGenres: string[];
  musicNote: string;
  playlistUrl: string;
  onboarded: boolean;
  legacy: boolean;
}

// The standard week an install had before personal setup existed:
// rest Sunday, the five templates Monday to Friday, rest Saturday.
export const LEGACY_SCHEDULE: readonly number[] = [6, 0, 1, 2, 3, 4, 5];
export const LEGACY_TRAINING_DAYS: readonly number[] = [1, 2, 3, 4, 5];

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const TEMPLATE_TITLES: Record<number, string> = {
  0: "Press Day",
  1: "Long Run",
  2: "Squat Day",
  3: "Quality Run",
  4: "Deadlift Day",
};

// Which sessions a week holds, in order, for a given number of
// training days. Five days is the full template. Fewer days keep
// the three strength anchors; a runner whose goals do not also ask
// for strength, ski, or climbing work keeps both runs instead of
// the squat anchor, because that is what their goal needs.
export function templateSequence(dayCount: number, goals: readonly string[]): number[] {
  const runnerFirst =
    goals.includes("10k") &&
    !goals.some((g) =>
      ["strength", "muscle", "ski-readiness", "climbing"].includes(g),
    );
  if (dayCount >= 5) return [0, 1, 2, 3, 4];
  if (dayCount === 4) return runnerFirst ? [0, 1, 3, 4] : [0, 1, 2, 4];
  return runnerFirst ? [0, 1, 3] : [0, 2, 4];
}

// The personalised week: the chosen weekdays, in Sunday-first
// order, take the session sequence in order; every other weekday
// is a rest day. Rest keeps the old template values on the weekend
// (Sunday 6, Saturday 5) so existing logs and swaps read the same.
export function buildSchedule(
  trainingDays: readonly number[],
  goals: readonly string[],
): number[] {
  const days = [...new Set(trainingDays)]
    .filter((d) => d >= 0 && d <= 6)
    .sort((a, b) => a - b);
  const sequence = templateSequence(days.length, goals);
  const schedule = [6, 5, 5, 5, 5, 5, 5];
  days.forEach((weekday, i) => {
    const template = sequence[i];
    if (template !== undefined) schedule[weekday] = template;
  });
  return schedule;
}

export function labelFor(
  options: readonly { id: string; label: string }[],
  id: string,
): string {
  return options.find((o) => o.id === id)?.label ?? id;
}

export function goalLabels(profile: Profile): string[] {
  return profile.goals.map((g) => labelFor(GOALS, g));
}

export function issueLabels(profile: Profile): string[] {
  return profile.issues
    .filter((i) => i !== "none")
    .map((i) => labelFor(ISSUES, i));
}

export function musicLabels(profile: Profile): string[] {
  return profile.musicGenres
    .filter((g) => g !== "none")
    .map((g) => labelFor(MUSIC_GENRES, g));
}

// Plain guidance for training around a stated issue. This is
// general training-around-it advice, not a diagnosis: anything
// sharp, worsening, or neurological is a clinician's call.
export const ISSUE_GUIDANCE: Record<string, string> = {
  knee:
    "Sessions open on the low-impact version: gentler plyo, runs become bike work. Swap any exercise that hurts, and keep the single-leg strength work — it is what protects the knee.",
  hamstrings:
    "Hinges and Nordics build hamstring strength at length; keep the closing stretches comfortable, never forced. Ease the range before you ease the load.",
  "lower-back":
    "Keep hinges spine-sparing: back flat, load in the hamstrings, stop when your hips stop moving back. Shorter range and lighter load beat rounding through a rep.",
  shoulder:
    "Swap overhead work for landmine or incline pressing if it pinches, and keep the face pulls and rows — the back of the shoulder balances the front.",
  ankle:
    "Sessions open on the low-impact version. Keep the calf raises and ankle mobility; they are the ankle's strength work, not an extra.",
  other:
    "Swap any exercise that aggravates it — every exercise has alternatives one tap away. Pain that sharpens, spreads, or comes with numbness or weakness: get checked promptly.",
};

// Milestones written from the person's own goals, for the Program
// tab. A legacy profile keeps the program's original milestones;
// anyone who answered setup sees theirs instead.
export function personalMilestones(
  profile: Profile,
  blockLength: number,
): { when: string; title: string; detail: string }[] {
  const goals = profile.goals;
  const out: { when: string; title: string; detail: string }[] = [
    {
      when: "Weeks 1–3",
      title:
        profile.experience === "beginner"
          ? "Learn the movements, build the habit"
          : profile.experience === "returning"
            ? "Ramp back in"
            : "Set the baseline",
      detail:
        profile.experience === "beginner" || profile.experience === "returning"
          ? "Volume steps up week to week and sessions open on the shorter version. Loads stay honest: 2–3 reps in the tank on the main lifts."
          : "Full volume from Week 1. Note your starting loads on the three anchor lifts; they are the numbers this block moves.",
    },
  ];
  if (goals.includes("ski-readiness")) {
    out.push({
      when: "Every week",
      title: "Ski readiness",
      detail:
        "Single-leg strength, descent control, adductors, calves, and tendon holds sit inside the strength days. No heavy legs within 48 hours before skiing, or 72 hours after a multi-day trip.",
    });
  }
  if (goals.includes("10k")) {
    out.push({
      when: `Weeks 5–${blockLength - 4}`,
      title: "10K build",
      detail:
        "The long run builds about half a mile at a time; the quality run alternates tempo and VO2 work. Small steps, no spikes.",
    });
    out.push({
      when: `Week ${blockLength - 2}`,
      title: "10K test",
      detail:
        "A checkpoint inside the ongoing program, not the end of it. The time sets the next block's run target.",
    });
  }
  if (goals.includes("climbing")) {
    out.push({
      when: "Every week",
      title: "Climbing strength",
      detail:
        "Pull-ups and dead hangs build pull and grip. Hangboard work stays easy and only alongside regular climbing; fingers adapt slowest.",
    });
  }
  if (goals.includes("strength") || goals.includes("muscle")) {
    out.push({
      when: `Weeks 4–${blockLength - 4}`,
      title: goals.includes("muscle") ? "Build: volume and arms" : "Build: heavier anchors",
      detail:
        "Main lifts at 5–8 reps. Top the range with a rep to spare, add weight next time. Direct arm work rides in the finisher every strength day.",
    });
  }
  if (goals.includes("general-athleticism") || goals.length === 0) {
    out.push({
      when: `Weeks 4–${blockLength - 4}`,
      title: "Build: all-round athleticism",
      detail:
        "Strength, running, plyo, carries, and mobility progress together. No single quality is chased at the expense of the others.",
    });
  }
  out.push({
    when: `Weeks ${blockLength - 1}–${blockLength}`,
    title: "Taper, then the next block",
    detail:
      "Less volume, same intensity. Then the next goal block starts; the program itself has no end date.",
  });
  return out;
}

// Phase guidance without assuming anyone's goals: the shape of the
// block, in plain terms. The legacy program keeps its original
// wording; a personalised profile reads this instead.
export function personalPhaseGuidance(
  phaseName: string,
  profile: Profile,
): string {
  if (phaseName === "Rebuild" || phaseName === "Base") {
    return profile.experience === "beginner" || profile.experience === "returning"
      ? "Volume steps up each week: about half in Week 1, two-thirds in Week 2, four-fifths in Week 3. Anchors at RPE 6–7, 2–3 reps in the tank. Week 4 is a deload."
      : "Full volume from the start, anchors at RPE 7–8. Week 4 is a deload: half the volume, same loads.";
  }
  if (phaseName === "Peak & Test") {
    return "The goal window of the block. Strength holds at Build volume with heavier anchor reps (RPE 8), then the final weeks taper into the next block.";
  }
  return "Main lifts at 5–8 reps; top the range with a rep to spare and add weight next time. Every fourth week is a deload: half the volume, same loads.";
}

// ---------- personalised routine ----------
// Built for this person by their agent from the exercise database
// (see RESEARCH.md / docs/research/). When present, a routine day
// replaces the base default template for that template index; days
// the routine does not cover keep the defaults. No routine at all
// means the defaults render, which is how existing installs and
// the base UI ship.

export interface RoutineSlot {
  templateIndex: number;
  dayTitle: string;
  dayFocus: string;
  blockId: string;
  blockTitle: string;
  blockKind: string;
  blockRounds: number;
  blockNote: string;
  position: number;
  slotId: string;
  exerciseName: string;
  prescription: string;
  note: string;
  kind: string;
  alternatives: { name: string; prescription: string }[];
}

export interface Routine {
  name: string;
  rationale: string;
  builtBy: string;
  updatedAt: string;
  slots: RoutineSlot[];
}
