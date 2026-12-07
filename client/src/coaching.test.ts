import { describe, expect, test } from "bun:test";
import {
estimate1Rm,
formatTestValue,
nextBlockAdvice,
parseRepRange,
parseTestValue,
planLifeAdjustment,
readinessAdjustment,
suggestNext,
testDeltaPct,
testDue,
} from "./coaching";

const sets = (w: number, r: number, n = 3): { w: string; r: string; d: boolean }[] =>
  Array.from({ length: n }, () => ({ w: String(w), r: String(r), d: true }));

describe("parseRepRange", () => {
  test("range with en-dash", () => expect(parseRepRange("3 × 8–12")).toEqual({ low: 8, high: 12 }));
  test("range with hyphen", () => expect(parseRepRange("3 × 8-12")).toEqual({ low: 8, high: 12 }));
  test("fixed reps", () => expect(parseRepRange("2 × 10")).toEqual({ low: 10, high: 10 }));
  test("timed prescription returns null", () => expect(parseRepRange("2 × 45 sec")).toBeNull());
  // The program's own format: rounds on the block, bare reps on the slot.
  test("bare reps", () => expect(parseRepRange("8 reps")).toEqual({ low: 8, high: 8 }));
  test("bare rep range", () => expect(parseRepRange("8–12 reps")).toEqual({ low: 8, high: 12 }));
  test("per-side reps", () => expect(parseRepRange("8 / side")).toEqual({ low: 8, high: 8 }));
  test("reps with tempo cue", () => expect(parseRepRange("8 reps, 3 sec down")).toEqual({ low: 8, high: 8 }));
  test("timed hold returns null", () => expect(parseRepRange("20–30 sec / side")).toBeNull());
  test("run returns null", () => expect(parseRepRange("3 miles, easy")).toBeNull());
  test("strides return null", () =>
    expect(parseRepRange("20 min easy, then 4 × 20-sec strides")).toBeNull());
});

describe("suggestNext — double progression", () => {
  test("top of range + RPE 7 → add load (upper +5)", () => {
    const s = suggestNext({
      exerciseName: "Barbell Bench Press",
      prescription: "3 × 8–12",
      lastSets: sets(100, 12),
      lastRpe: 7,
    });
    expect(s.action).toBe("add-load");
    expect(s.targetWeight).toBe(105);
    expect(s.targetReps).toBe(8);
  });
  test("top of range + RPE 7 → add load (lower +10)", () => {
    const s = suggestNext({
      exerciseName: "Front Squat",
      prescription: "3 × 8–12",
      lastSets: sets(135, 12),
      lastRpe: 6,
    });
    expect(s.action).toBe("add-load");
    expect(s.targetWeight).toBe(145);
  });
  test("top of range + RPE 9 → hold", () => {
    const s = suggestNext({
      exerciseName: "Barbell Bench Press",
      prescription: "3 × 8–12",
      lastSets: sets(100, 12),
      lastRpe: 9,
    });
    expect(s.action).toBe("hold");
    expect(s.targetWeight).toBe(100);
  });
  test("inside range → add a rep, hold load", () => {
    const s = suggestNext({
      exerciseName: "Barbell Bench Press",
      prescription: "3 × 8–12",
      lastSets: sets(100, 10),
      lastRpe: 8,
    });
    expect(s.action).toBe("add-rep");
    expect(s.targetWeight).toBe(100);
    expect(s.targetReps).toBe(11);
  });
  test("below range + RPE 9 → back off 10%", () => {
    const s = suggestNext({
      exerciseName: "Conventional Deadlift",
      prescription: "3 × 6–8",
      lastSets: sets(200, 4),
      lastRpe: 9,
    });
    expect(s.action).toBe("back-off");
    expect(s.targetWeight).toBe(180);
  });
  test("wrecked readiness overrides a PR", () => {
    const s = suggestNext({
      exerciseName: "Barbell Bench Press",
      prescription: "3 × 8–12",
      lastSets: sets(100, 12),
      lastRpe: 6,
      readiness: "wrecked",
    });
    expect(s.action).toBe("back-off");
    expect(s.targetWeight).toBe(90);
  });
  test("stall flagged on 3 flat estimates", () => {
    const s = suggestNext({
      exerciseName: "Barbell Bench Press",
      prescription: "3 × 8–12",
      lastSets: sets(100, 10),
      recentEstimates: [120, 120, 119],
    });
    expect(s.stalled).toBe(true);
  });
  test("no logged sets → hold with guidance", () => {
    const s = suggestNext({ exerciseName: "Barbell Bench Press", prescription: "3 × 8–12", lastSets: [] });
    expect(s.action).toBe("hold");
    expect(s.targetWeight).toBeNull();
  });
  test("bodyweight → add a rep", () => {
    const s = suggestNext({
      exerciseName: "Pull-Up",
      prescription: "3 × 6–10",
      lastSets: sets(0, 10),
    });
    expect(s.action).toBe("add-rep");
    expect(s.targetReps).toBe(11);
  });
});

describe("estimate1Rm", () => {
  test("Epley", () => expect(estimate1Rm(100, 5)).toBeCloseTo(116.7, 1));
});

describe("readiness", () => {
  test("wrecked pulls load 10% and drops a set", () => {
    expect(readinessAdjustment("wrecked")).toEqual(
      expect.objectContaining({ loadPct: -10, setsDelta: -1 }),
    );
    expect(readinessAdjustment("fresh").loadPct).toBe(0);
  });
});

describe("fitness tests", () => {
  test("5k time parses and formats", () => {
    expect(parseTestValue("run-5k", "24:30")).toBe(1470);
    expect(formatTestValue("run-5k", 1470)).toBe("24:30");
    expect(parseTestValue("run-5k", "24")).toBeNull();
  });
  test("delta: faster 5k is positive", () => {
    expect(testDeltaPct("run-5k", 1500, 1350)).toBe(10);
    expect(testDeltaPct("bench-5rm", 100, 110)).toBe(10);
  });
  test("due: no baseline, or over 35 days", () => {
    expect(testDue(null, "2026-12-06")).toBe(true);
    expect(testDue("2026-11-01", "2026-12-06")).toBe(true);
    expect(testDue("2026-12-01", "2026-12-06")).toBe(false);
  });
  test("next block advice reflects the change", () => {
    expect(nextBlockAdvice("bench-5rm", 100, 108)).toContain("Up 8%");
    expect(nextBlockAdvice("bench-5rm", null, null)).toContain("No baseline yet");
  });
});

describe("life-happens plans", () => {
  const week = [
    { date: "2026-12-07", title: "Press Day" },
    { date: "2026-12-08", title: "Cardio: Easy Long Run" },
    { date: "2026-12-09", title: "Squat Day" },
    { date: "2026-12-10", title: "Cardio: Quality Run" },
    { date: "2026-12-11", title: "Deadlift Day" },
  ];
  test("missed session moves to a rest day", () => {
    const p = planLifeAdjustment({
      kind: "missed",
      weekSessions: week,
      restDates: ["2026-12-12"],
      completedTitles: [],
      missedDate: "2026-12-07",
      missedTitle: "Press Day",
    });
    expect(p.volumePct).toBe(100);
    expect(p.swaps).toEqual([{ fromDate: "2026-12-07", toDate: "2026-12-12", sessionTitle: "Press Day" }]);
  });
  test("sick week cuts to ~50%", () => {
    const p = planLifeAdjustment({ kind: "sick", weekSessions: week, restDates: [], completedTitles: [] });
    expect(p.volumePct).toBe(50);
    expect(p.keep.length).toBeLessThanOrEqual(2);
  });
  test("travel week is bodyweight only", () => {
    const p = planLifeAdjustment({ kind: "travelled", weekSessions: week, restDates: [], completedTitles: [] });
    expect(p.volumePct).toBe(40);
    expect(p.actions.join(" ")).toContain("bodyweight");
  });
});
