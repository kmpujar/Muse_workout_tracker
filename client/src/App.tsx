import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type TouchEvent as ReactTouchEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import {
getWeekPlan,
getRestDayPlan,
MAX_SUPERSET_ROWS,
shortenPlan,
kneeFriendlyPlan,
phaseForWeek,
isDeloadWeek,
goalMilestones,
type BlockLength,
type ProgramVersion,
REST_DAY_NOTE,
PROGRAM_VERSIONS,
programRulesFor,
SCIENCE_BASIS,
HELP_LIST,
HELP_NOT_NOW,
HELP_CAVEATS,
howToFor,
videoFor,
type Block,
type DayPlan,
type Slot,
type SupersetBlock,
} from "./program";
import { buildExerciseCatalog, MUSCLES } from "./catalog";
import {
  ISSUE_GUIDANCE,
  LEGACY_SCHEDULE,
  TEMPLATE_TITLES,
  WEEKDAYS,
  goalLabels,
  issueLabels,
  labelFor,
  musicLabels,
  personalMilestones,
  personalPhaseGuidance,
  EXPERIENCE_LEVELS,
  type Profile,
  type Routine,
} from "./profile";
import { OnboardingChat } from "./onboarding";
import {
  FITNESS_TESTS,
  LIFE_KINDS,
  READINESS_LABELS,
  formatTestValue,
  nextBlockAdvice,
  parseTestValue,
  planLifeAdjustment,
  readinessAdjustment,
  stallAdvice,
  suggestNext,
  testDeltaPct,
  testDue,
  testUnit,
  estimate1Rm,
  type FitnessTestKind,
  type LifeKind,
  type LifePlan,
  type Readiness,
} from "./coaching";

// Hard rule (user direction, 2026-12-03): a superset block never
// renders more than MAX_SUPERSET_ROWS rows — head items + slots + tail
// items combined. program.ts already builds within the cap; this is
// the render-side guarantee, so nothing that reaches the sheet can
// stack a block back up. Head items render first, then the superset's
// own slots, then tails; anything past the cap does not render.
function cappedRows(block: SupersetBlock): { head: Slot[]; slots: Slot[]; tails: Slot[] } {
  const head = (block.headItems ?? []).slice(0, MAX_SUPERSET_ROWS);
  const slots = block.slots.slice(0, MAX_SUPERSET_ROWS - head.length);
  const tails = (block.tailItems ?? []).slice(0, MAX_SUPERSET_ROWS - head.length - slots.length);
  return { head, slots, tails };
}

const FIELDS = actionFields<typeof Actions>();

type State = ApiResponse<typeof api, "getState">;
type Session = State["sessions"][number];
type Log = Session["logs"][number];
type SetEntry = Log["setsData"][number];
type Adhoc = State["adhoc"][number];

interface Pos {
  week: number;
  cycle: number;
  dayIndex: number;
}

// ---------- date helpers ----------

function toKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function parseKey(key: string): Date {
  const [y = 2026, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

// Template index of a calendar weekday: Monday = 0 … Friday = 4 are the
// training templates, Saturday = 5 and Sunday = 6 are the rest templates.
// This is NOT the position in the week — weeks run Sunday to Saturday
// (see weekStartOf), so Sunday is the first day shown and Saturday the
// last, whatever template each date carries after swaps.
function dayIndexOf(d: Date): number {
  return (d.getDay() + 6) % 7;
}

// The Sunday that starts the Sun–Sat week containing d.
function weekStartOf(d: Date): Date {
  return addDays(d, -d.getDay());
}

function todayKey(): string {
  return toKey(new Date());
}

function positionFor(dateKey: string, startKey: string, blockLength: BlockLength = 12): Pos {
  // Weeks are counted Sun–Sat from the Sunday of the start week, so a
  // Sunday start (Dec 6) makes Dec 6–12 Week 1 and Dec 13 Week 2.
  const weekIdx = Math.round(
    (weekStartOf(parseKey(dateKey)).getTime() -
      weekStartOf(parseKey(startKey)).getTime()) /
      (7 * 86400000),
  );
  const dayIndex = dayIndexOf(parseKey(dateKey));
  if (weekIdx < 0) return { week: 1, cycle: 1, dayIndex };
  // Goal blocks repeat and progress, unbounded: cycle counts blocks,
  // week counts inside the current 12, 16, or 20-week block.
  return {
    week: (weekIdx % blockLength) + 1,
    cycle: Math.floor(weekIdx / blockLength) + 1,
    dayIndex,
  };
}

function fmtDate(key: string): string {
  return parseKey(key).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function fmtShort(key: string): string {
  return parseKey(key).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ---------- small pieces ----------

function CheckIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8.5L6.5 12L13 4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SwapIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2 5.5h9M8.5 2.5L11.5 5.5L8.5 8.5M14 10.5H5M7.5 7.5L4.5 10.5L7.5 13.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GripIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="5.5" cy="3.5" r="1.5" /><circle cx="10.5" cy="3.5" r="1.5" />
      <circle cx="5.5" cy="8" r="1.5" /><circle cx="10.5" cy="8" r="1.5" />
      <circle cx="5.5" cy="12.5" r="1.5" /><circle cx="10.5" cy="12.5" r="1.5" />
    </svg>
  );
}

function DumbbellIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
// Runner: Google's Material Symbols "directions_run" icon (Rounded,
// filled), used exactly as published — path data copied verbatim from
// @material-symbols/svg-400 (Apache License 2.0):
// https://cdn.jsdelivr.net/npm/@material-symbols/svg-400@latest/rounded/directions_run-fill.svg
// A proven, grid-drawn silhouette, so it stays upright and balanced
// and reads as running at the 11–17px sizes the day slots and week
// rows render it at; the filled figure is distinct from the stroked
// dumbbell strength icon.
function RunIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true">
      <path d="M535-70v-209l-108-99-36 159q-3 12-13 18.5t-22 4.5l-208-43q-11-2-18-12t-5-22q2-12 12.5-18t21.5-4l171 34 73-369-100 47v104q0 13-8.5 21.5T273-449q-13 0-21.5-8.5T243-479v-125q0-9 5-16.5t13-11.5l146-61q32-14 45.5-17.5T480-714q20 0 35.5 8.5T542-680l42 67q23 37 60 65.5t86 36.5q13 2 21.5 10.5T760-479q0 12-8.5 21t-20.5 7q-57-6-102.5-36.5T543-573l-39 158 81 75q5 5 7.5 10.5T595-318v248q0 13-8.5 21.5T565-40q-13 0-21.5-8.5T535-70Zm-46.5-705.5Q467-797 467-827t21.5-51.5Q510-900 540-900t51.5 21.5Q613-857 613-827t-21.5 51.5Q570-754 540-754t-51.5-21.5Z" />
    </svg>
  );
}
function BikeIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="6" cy="16" r="3.2" stroke="currentColor" strokeWidth="1.8" /><circle cx="18" cy="16" r="3.2" stroke="currentColor" strokeWidth="1.8" /><path d="M6 16L10 9h4l4 7M10 9L8.5 6H6.8M14 9l-1.2-3H15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function MoonSmallIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /></svg>
  );
}
function ArrowDelta({ dir }: { dir: "up" | "down" | "flat" }) {
  if (dir === "flat") return <span aria-hidden="true" className="inline-block h-[3px] w-3 rounded-full bg-[var(--dim)] opacity-60" />;
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true" style={{ transform: dir === "down" ? "rotate(180deg)" : undefined }}>
      <path d="M6 10V2M3 4.5L6 1.8L9 4.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true" className="inline-block align-[-1px]">
      <path d="M3 1.8v8.4c0 .8.9 1.3 1.6.9l6.4-4.2c.6-.4.6-1.4 0-1.8L4.6.9C3.9.5 3 1 3 1.8Z" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      className="inline-block align-[-1px]"
      style={{ transform: open ? "rotate(180deg)" : undefined }}
    >
      <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="inline-block align-[-1px]">
      <path d="M7.5 2L3.5 6L7.5 10" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ForwardIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 12 12" fill="none" aria-hidden="true" className="inline-block align-[-1px]">
      <path d="M4.5 2L8.5 6L4.5 10" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.7" />
      <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M13.5 10.2A5.8 5.8 0 0 1 5.8 2.5a5.8 5.8 0 1 0 7.7 7.7Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function ClockIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M8 5v3.2l2.2 1.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ListChecksIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3.5 6.5l1.8 1.8L9 4.6M3.5 12.5l1.8 1.8L9 10.6M3.5 18.5l1.8 1.8L9 16.6M12.5 6h8M12.5 12h8M12.5 18h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function InfoIcon({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 7.2v3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="8" cy="4.9" r="1.05" fill="currentColor" />
    </svg>
  );
}

// ---------- video tutorial ----------

function VideoTutorialView({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  // The embed URL whose iframe has actually finished loading. A fresh
  // YouTube iframe paints solid black until its player is ready — a
  // few seconds on gym wifi — and swapping the exercise under an open
  // panel replaces the iframe (keyed below), so that black interval
  // read as a black screen mid-workout. Until the load event lands,
  // the panel covers the iframe with the app's own surface and a
  // "Loading tutorial…" label, and the iframe fades in over it.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const video = videoFor(name);
  if (!video) return null;
  const loading = open && loadedUrl !== video.embedUrl;
  return (
    <div className={open ? "w-full" : "contents"}>
      <button
        type="button"
        onClick={() => {
          setLoadedUrl(null);
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-label={`${open ? "Hide" : "Watch"} video tutorial for ${name}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--accent-dim)]"
      >
        {open ? (
          <>
            <ChevronIcon open /> Hide
          </>
        ) : (
          <>
            <PlayIcon /> Video
          </>
        )}
      </button>
      {open && (
        <div className="mt-1">
          <div className="relative w-full overflow-hidden rounded-xl bg-[var(--surface-alt)]" style={{ aspectRatio: "16 / 9" }}>
            {/* Keyed by the embed URL: when the exercise is swapped
                while this panel is expanded, the name (and video)
                changes under the same mounted component, and merely
                updating an already-loaded iframe's src does not
                replace its preview tile in the webview — the old
                video stayed until a collapse unmounted it. A new key
                replaces the iframe element, so the new tutorial loads
                in place and the panel stays open. */}
            {loading && (
              <div
                aria-hidden="true"
                className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--dim)]"
              >
                <PlayIcon />
                <span className="text-xs font-semibold">Loading tutorial…</span>
              </div>
            )}
            <iframe
              key={video.embedUrl}
              src={video.embedUrl}
              title={`${name}: ${video.title}`}
              onLoad={() => setLoadedUrl(video.embedUrl)}
              className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${loading ? "opacity-0" : "opacity-100"}`}
              style={{ background: "var(--surface-alt)" }}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
          <p className="mt-1 text-xs text-[var(--dim)]">
            {video.title} ·{" "}
            <a
              href={video.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--accent-dim)] underline"
            >
              {video.sourceLabel} ↗
            </a>
          </p>
        </div>
      )}
    </div>
  );
}

// ---------- swap alternatives list ----------
// Clicking Swap on ANY exercise — a strength/run slot or a checklist
// item (mobility, knee, core, conditioning, plyo) — opens this list
// of alternatives to choose from. Every option carries its own Form
// cues and Video, so the choice can be checked before picking it.
// (Checklist items once cycled silently to the next alternative on
// Swap, with no list; that is not coming back.)

interface SwapOption {
  name: string;
  prescription: string;
  original?: boolean;
}

function SwapOptionRow({
  option,
  isCurrent,
  onPick,
}: {
  option: SwapOption;
  isCurrent: boolean;
  onPick: () => void;
}) {
  const [howOpen, setHowOpen] = useState(false);
  const howTo = howToFor(option.name);
  return (
    <div className="px-2 py-2">
      <button
        type="button"
        onClick={onPick}
        aria-label={`Swap for ${option.name}`}
        className="block w-full text-left text-sm text-[var(--text)]"
      >
        <span className={option.original || isCurrent ? "font-semibold" : undefined}>
          {option.name}
        </span>{" "}
        <span className="text-[var(--dim)]">
          · {option.prescription}
          {option.original ? " (original)" : ""}
          {isCurrent ? " · current" : ""}
        </span>
      </button>
      <div className="mt-1 flex flex-wrap items-start gap-1.5">
        {howTo && (
          <button
            type="button"
            onClick={() => setHowOpen((v) => !v)}
            aria-expanded={howOpen}
            aria-label={`${howOpen ? "Hide" : "Show"} form cues for ${option.name}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--accent-dim)]"
          >
            <InfoIcon /> {howOpen ? "Hide" : "Form"}
          </button>
        )}
        <VideoTutorialView name={option.name} />
      </div>
      {howOpen && howTo && (
        <p className="mt-1.5 rounded-xl bg-[var(--surface)] px-3 py-2 text-sm leading-relaxed text-[var(--text)]">
          {howTo}
        </p>
      )}
    </div>
  );
}

function SwapAlternativesList({
  options,
  currentName,
  onPick,
}: {
  options: SwapOption[];
  currentName: string;
  onPick: (option: SwapOption) => void;
}) {
  return (
    <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-2">
      <p className="px-1 pb-1 text-[10px] font-bold tracking-widest text-[var(--dim)] uppercase">
        Swap for
      </p>
      {options.map((option) => (
        <SwapOptionRow
          key={option.name}
          option={option}
          isCurrent={option.name === currentName}
          onPick={() => onPick(option)}
        />
      ))}
    </div>
  );
}

// ---------- exercise slot card ----------

interface SlotCardProps {
  slot: Slot;
  rounds: number;
  log: Log | undefined;
  lastTime: string | null;
  // prevBests is the live Return best (since the program restarted);
  // allTimeBests is history, shown grey, never a target.
  prevBests: Record<string, number>;
  allTimeBests: Record<string, number>;
  onSave: (payload: {
    slotId: string;
    name: string;
    swappedFrom: string | null;
    setsData: SetEntry[];
    note: string;
  }) => void;
  // Coaching: the next-session suggestion for this exercise
  // (double progression from the last logged sets + RPE), and the
  // RPE logged for this exercise in this session, if any.
  suggestion?: string | null;
  suggestionStalled?: boolean;
  rpe?: number | null;
  onSaveRpe?: (rpe: number) => void;
}

function SlotCard({ slot, rounds, log, lastTime, prevBests, allTimeBests, onSave, suggestion, suggestionStalled, rpe, onSaveRpe }: SlotCardProps) {
  const [name, setName] = useState(log?.name ?? slot.name);
  const [prescription, setPrescription] = useState(() => {
    if (log?.swappedFrom) {
      const alt = slot.alternatives?.find((a) => a.name === log.name);
      if (alt) return alt.prescription;
    }
    return slot.prescription;
  });
  const [sets, setSets] = useState<SetEntry[]>(() => {
    const base = log?.setsData ?? [];
    const len = Math.max(rounds, base.length);
    return Array.from({ length: len }, (_, i) => base[i] ?? { w: "", r: "", d: false });
  });
  const [note, setNote] = useState(log?.note ?? "");
  const [swapOpen, setSwapOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const howTo = howToFor(name);

  const swappedFrom = name === slot.name ? null : slot.name;
  const isRun = slot.kind === "run";

  function save(next: { name?: string; setsData?: SetEntry[]; note?: string }) {
    onSave({
      slotId: slot.id,
      name: next.name ?? name,
      swappedFrom: (next.name ?? name) === slot.name ? null : slot.name,
      setsData: next.setsData ?? sets,
      note: next.note ?? note,
    });
  }

  const [popIdx, setPopIdx] = useState<number | null>(null);
  function updateSet(i: number, patch: Partial<SetEntry>, commit: boolean) {
    const next = sets.map((s, j) => (j === i ? { ...s, ...patch } : s));
    setSets(next);
    if (patch.d === true) setPopIdx(i);
    if (commit) save({ setsData: next });
  }

  function pickSwap(altName: string, altPrescription: string) {
    setName(altName);
    setPrescription(altPrescription);
    setSwapOpen(false);
    save({ name: altName });
  }

  function resetSwap() {
    setName(slot.name);
    setPrescription(slot.prescription);
    setSwapOpen(false);
    save({ name: slot.name });
  }

  const doneCount = sets.filter((s) => s.d).length;

  // Personal best, in words and numbers: the live target is the Return
  // best (heaviest since the program restarted); the All-time best is
  // grey history beside it, never a gap to close. Praise is specific and
  // informational — no badges, no points. A first session never claims a
  // best, because there is no earlier return best to beat.
  const prevBest = prevBests[name];
  const allTimeBest = allTimeBests[name];
  const bestNow = sets.reduce((m, s) => {
    if (!s.d) return m;
    const w = parseFloat(s.w);
    return Number.isFinite(w) && w > m ? w : m;
  }, 0);
  const newBest = prevBest !== undefined && bestNow > prevBest;

  return (
    <div className="border-b border-[var(--border)] py-3 last:border-b-0">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold leading-snug text-[var(--text)]">
            {name}
            {swappedFrom && (
              <span className="ml-2 align-middle text-xs font-medium text-[var(--accent-dim)]">
                swapped
              </span>
            )}
          </p>
          <p className="mt-0.5 text-sm text-[var(--dim)]">
            {rounds > 1 ? `${rounds} × ` : ""}
            {prescription}
          </p>
          {slot.note && name === slot.name && (
            <p className="mt-0.5 text-xs text-[var(--dim)]">{slot.note}</p>
          )}
          {swappedFrom && (
            <p className="mt-0.5 text-xs text-[var(--dim)]">Instead of {slot.name}</p>
          )}
          {suggestion && (
            <p className="mt-1.5 rounded-xl bg-[var(--surface-alt)] px-3 py-2 text-xs leading-relaxed text-[var(--text)]">
              <span className="font-bold">Next time: </span>
              {suggestion}
              {suggestionStalled && (
                <span className="mt-1 block font-semibold text-[var(--accent-dim)]">
                  No progress for 3 sessions — take a back-off week on this lift, then swap the variation for 2–3 weeks.
                </span>
              )}
            </p>
          )}
          {(lastTime || prevBest !== undefined) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {newBest ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--done-soft)] px-2 py-1 text-[11px] font-bold text-[var(--done-dim)]">
                  <span className="font-display text-sm leading-none font-extrabold tabular-nums">{bestNow} lb</span>
                  new return best
                  <span className="text-[var(--done)]"><ArrowDelta dir="up" /></span>
                  <span className="tabular-nums opacity-75">was {prevBest}</span>
                </span>
              ) : prevBest !== undefined ? (
                <span
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-2 py-1 text-[11px] font-bold tabular-nums text-[var(--text)]"
                  title="Return best: heaviest since the program restarted"
                >
                  Best {prevBest} lb
                  {allTimeBest !== undefined && allTimeBest > prevBest && (
                    <span className="font-semibold text-[var(--dim)]">· all-time {allTimeBest}</span>
                  )}
                </span>
              ) : null}
              {lastTime && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-1 text-[11px] font-semibold tabular-nums text-[var(--dim)]">
                  <ClockIcon /> {lastTime}
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {slot.locked && (
            <span
              className="flex items-center gap-1 px-1 py-2 text-xs font-medium text-[var(--dim)]"
              title="Barbell staple. Kept every week."
            >
              <LockIcon /> staple
            </span>
          )}
          {slot.alternatives && slot.alternatives.length > 0 ? (
            <button
              type="button"
              onClick={() => setSwapOpen((v) => !v)}
              aria-expanded={swapOpen}
              aria-label={`Swap ${slot.name} for a similar exercise`}
              className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--accent-dim)]"
            >
              <SwapIcon /> Swap
            </button>
          ) : null}
          <span
            className="flex items-center gap-1 px-1"
            role="img"
            aria-label={`${doneCount} of ${sets.length} sets done`}
          >
            {sets.map((s, i) => (
              <span
                key={i}
                className={`h-2 w-2 rounded-full ${s.d ? "bg-[var(--done)]" : "bg-[var(--surface-alt)]"}`}
                style={s.d ? undefined : { boxShadow: "inset 0 0 0 1px var(--border)" }}
              />
            ))}
          </span>
        </div>
      </div>

      {swapOpen && slot.alternatives && (
        <SwapAlternativesList
          options={[
            ...(swappedFrom
              ? [{ name: slot.name, prescription: slot.prescription, original: true }]
              : []),
            ...slot.alternatives,
          ]}
          currentName={name}
          onPick={(option) =>
            option.original ? resetSwap() : pickSwap(option.name, option.prescription)
          }
        />
      )}

      <div className="mt-1.5 flex flex-wrap items-start gap-1.5">
        {howTo && (
          <button
            type="button"
            onClick={() => setHowOpen((v) => !v)}
            aria-expanded={howOpen}
            aria-label={`${howOpen ? "Hide" : "Show"} form cues for ${name}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--accent-dim)]"
          >
            <InfoIcon /> {howOpen ? "Hide" : "Form"}
          </button>
        )}
        <VideoTutorialView name={name} />
      </div>
      {howOpen && howTo && (
        <p className="mt-1.5 rounded-xl bg-[var(--surface-alt)] px-3 py-2 text-sm leading-relaxed text-[var(--text)]">
          {howTo}
        </p>
      )}

      <div className="mt-2 space-y-1.5">
        {sets.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-extrabold tabular-nums ${
                s.d
                  ? "bg-[var(--done)] text-[var(--done-ink)]"
                  : "bg-[var(--surface-alt)] text-[var(--dim)]"
              }`}
            >
              {isRun ? <RunIcon size={12} /> : i + 1}
            </span>
            <label className="sr-only" htmlFor={`${slot.id}-w-${i}`}>
              {isRun ? `Distance for ${name}` : `Weight for set ${i + 1} of ${name}`}
            </label>
            <input
              id={`${slot.id}-w-${i}`}
              {...FIELDS.saveExerciseLog.setsData.w}
              value={s.w}
              onChange={(e) => updateSet(i, { w: e.target.value }, false)}
              onBlur={() => save({ setsData: sets })}
              placeholder={isRun ? "mi" : "lb"}
              inputMode="decimal"
              className="w-20 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-1.5 text-center text-sm tabular-nums text-[var(--text)]"
            />
            <label className="sr-only" htmlFor={`${slot.id}-r-${i}`}>
              {isRun ? `Time for ${name}` : `Reps for set ${i + 1} of ${name}`}
            </label>
            <input
              id={`${slot.id}-r-${i}`}
              {...FIELDS.saveExerciseLog.setsData.r}
              value={s.r}
              onChange={(e) => updateSet(i, { r: e.target.value }, false)}
              onBlur={() => save({ setsData: sets })}
              placeholder={isRun ? "min" : "reps"}
              inputMode="decimal"
              className="w-20 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-1.5 text-center text-sm tabular-nums text-[var(--text)]"
            />
            <button
              type="button"
              onClick={() => updateSet(i, { d: !s.d }, true)}
              aria-pressed={s.d}
              aria-label={`Mark set ${i + 1} of ${name} ${s.d ? "not done" : "done"}`}
              onAnimationEnd={() => setPopIdx(null)}
              className={`ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                popIdx === i ? "anim-pop " : ""
              }${
                s.d
                  ? "border-[var(--done)] bg-[var(--done)] text-[var(--done-ink)]"
                  : "border-[var(--border)] text-transparent"
              }`}
            >
              <CheckIcon size={13} />
            </button>
          </div>
        ))}
      </div>

      {onSaveRpe && !isRun && doneCount > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-[var(--dim)]">How hard was it? RPE</span>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onSaveRpe(v)}
              aria-pressed={rpe === v}
              className={`rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                rpe === v
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
              }`}
            >
              {v}
            </button>
          ))}
          <span className="text-[11px] text-[var(--dim)]">
            {rpe ? `Logged RPE ${rpe}. ` : ""}7 or less at the top reps is what earns more weight next time.
          </span>
        </div>
      )}

      <label className="sr-only" htmlFor={`${slot.id}-note`}>
        Note for {name}
      </label>
      <input
        id={`${slot.id}-note`}
        {...FIELDS.saveExerciseLog.note}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => save({ note })}
        placeholder="Note…"
        className="mt-2 w-full border border-transparent bg-transparent px-1 py-1 text-sm text-[var(--text)] placeholder:text-[var(--dim)] focus:border-[var(--border)] focus:bg-[var(--surface)]"
      />
    </div>
  );
}

// ---------- checklist item (mobility, knee, core, conditioning) ----------

function ChecklistItem({
  item,
  originalName,
  swapOptions,
  done,
  onToggle,
  onPickSwap,
}: {
  item: Slot;
  originalName: string;
  // Swap-not-Skip: prehab and mobility items offer a swap to an
  // alternative move instead of a way to drop the item. Clicking
  // Swap opens the list of alternatives to choose from (original
  // first), each with Form cues and Video — same as a strength slot.
  swapOptions?: SwapOption[];
  done: boolean;
  onToggle: () => void;
  onPickSwap?: (option: SwapOption) => void;
}) {
  const [howOpen, setHowOpen] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);
  const [pop, setPop] = useState(false);
  const howTo = howToFor(item.name);
  const swapped = item.name !== originalName;
  const canSwap = !!swapOptions && swapOptions.length > 1 && !!onPickSwap;
  return (
    <div className="border-b border-[var(--border)] py-3 last:border-b-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            if (!done) setPop(true);
            onToggle();
          }}
          onAnimationEnd={() => setPop(false)}
          aria-pressed={done}
          aria-label={`Mark ${item.name} ${done ? "not done" : "done"}`}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
            pop ? "anim-pop " : ""
          }${
            done
              ? "border-[var(--done)] bg-[var(--done)] text-[var(--done-ink)]"
              : "border-[var(--border)] text-transparent"
          }`}
        >
          <CheckIcon size={13} />
        </button>
        <div className="min-w-0">
          <p className={`text-base font-semibold leading-snug ${done ? "text-[var(--dim)] line-through" : "text-[var(--text)]"}`}>
            {item.name}
            {swapped && (
              <span className="ml-2 align-middle text-xs font-medium text-[var(--accent-dim)]">
                swapped
              </span>
            )}
          </p>
          <p className="text-sm text-[var(--dim)]">{item.prescription}</p>
          {item.note && !swapped && <p className="text-xs text-[var(--dim)]">{item.note}</p>}
          {swapped && (
            <p className="text-xs text-[var(--dim)]">Instead of {originalName}</p>
          )}
          {(canSwap || howTo) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {canSwap && (
                <button
                  type="button"
                  onClick={() => setSwapOpen((v) => !v)}
                  aria-expanded={swapOpen}
                  aria-label={`Swap ${item.name} for an alternative move`}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--accent-dim)]"
                >
                  <SwapIcon /> Swap
                </button>
              )}
              {howTo && (
                <button
                  type="button"
                  onClick={() => setHowOpen((v) => !v)}
                  aria-expanded={howOpen}
                  aria-label={`${howOpen ? "Hide" : "Show"} form cues for ${item.name}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-bold text-[var(--accent-dim)]"
                >
                  <InfoIcon /> {howOpen ? "Hide" : "Form"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {swapOpen && canSwap && swapOptions && onPickSwap && (
        <div className="ml-11">
          <SwapAlternativesList
            options={swapOptions}
            currentName={item.name}
            onPick={(option) => {
              setSwapOpen(false);
              onPickSwap(option);
            }}
          />
        </div>
      )}
      {howOpen && howTo && (
        <p className="ml-11 mt-1.5 rounded-xl bg-[var(--surface-alt)] px-3 py-2 text-sm leading-relaxed text-[var(--text)]">
          {howTo}
        </p>
      )}
      <div className="ml-11 mt-1.5 empty:hidden">
        <VideoTutorialView name={item.name} />
      </div>
    </div>
  );
}

// ---------- playlist links (logos beside the heading, per session type) ----------
// No text box, no text labels: two logo links open a direct playlist
// for the kind of session on screen. Two things keep the pick from
// going stale, per the user's direction (a fixed pool on a simple
// rotation was "boring"):
// 1. Fresh every week. Each week the pool order is reshuffled with a
//    seed from the absolute week number (cycle-aware, so it never
//    repeats the 12-week cycle's order either). The head of the
//    reshuffled order is that week's fresh pick — not just last
//    week's pick + 1 — so someone (the shuffle) effectively makes a
//    new decision every week with no action needed from the user.
// 2. Skip when bored. A small next-pick control beside the logos
//    advances to the next playlist in this week's order; the skip
//    count is remembered per day on this device.
// Music taste is the person's own, answered in setup: the pools
// below are the verified built-in picks, tagged by genre, and a
// personalised profile only ever sees the genres they chose (their
// own playlist link, if they gave one, leads). A legacy profile —
// an install that predates personal setup — keeps the original
// rock-led pools exactly as they were. URLs are supplied and
// verified, never invented; the reshuffle and the skip only
// reorder this verified set.

// The two brand marks, drawn as plain geometry so they render the
// way the real app icons look: Apple Music is the red gradient tile
// with a white beamed-note glyph (beam, two stems, two tilted oval
// note heads); Spotify is the green circle with three nested arcs
// (shallow arcs centred below the middle, Wi-Fi style). The earlier
// hand-traced paths rendered distorted — Spotify's arcs collapsed
// into three small dashes at the top of the circle.
function AppleMusicLogo() {
  return (
    <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden="true">
      <defs>
        <linearGradient id="am-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fa5a74" />
          <stop offset="100%" stopColor="#f81e3c" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="32" height="32" rx="8" fill="url(#am-grad)" />
      <g fill="#fff">
        <polygon points="14.2,9.6 25.2,7.4 25.2,12.6 14.2,14.8" />
        <rect x="14.2" y="9.6" width="2.4" height="12.4" />
        <rect x="22.8" y="7.4" width="2.4" height="12.4" />
        <ellipse cx="12.2" cy="23.1" rx="3.6" ry="2.7" transform="rotate(-18 12.2 23.1)" />
        <ellipse cx="20.8" cy="20.9" rx="3.6" ry="2.7" transform="rotate(-18 20.8 20.9)" />
      </g>
    </svg>
  );
}

function SpotifyLogo() {
  return (
    <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden="true">
      <circle cx="17" cy="17" r="16" fill="#1db954" />
      <g
        fill="none"
        stroke="#191414"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        <path d="M7 13.5 A 14.5 14.5 0 0 1 27 13.5" />
        <path d="M8.8 15.9 A 11.5 11.5 0 0 1 25.2 15.9" />
        <path d="M10.7 18.3 A 8.5 8.5 0 0 1 23.3 18.3" />
      </g>
    </svg>
  );
}

const SPOTIFY_ROCK_METAL = {
  url: "https://open.spotify.com/playlist/4HXMwjpN9Upgv0jOegcmjH",
  name: "Rock/Metal workout",
  genres: ["rock", "metal"],
};
const SPOTIFY_ROCK_ROUTINE = {
  url: "https://open.spotify.com/playlist/6coEglFkevihuQThiqWy7z",
  name: "Workout rock routine",
  genres: ["rock"],
};
const BEAST_MODE = {
  url: "https://open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP",
  name: "Beast Mode",
  genres: ["workout-mixes", "hip-hop"],
};
const SPOTIFY_WORKOUT = {
  url: "https://open.spotify.com/playlist/37i9dQZF1DX70RN3TfWWJh",
  name: "Workout",
  genres: ["workout-mixes", "pop"],
};
const GYM_HITS = {
  url: "https://open.spotify.com/playlist/37i9dQZF1DXdxcBWuJkbcy",
  name: "Gym Hits",
  genres: ["workout-mixes", "pop"],
};
const APPLE_ROCK_WORKOUT = {
  url: "https://music.apple.com/us/playlist/rock-workout/pl.8d242be9aec24ae191687f05251d2001",
  name: "Rock Workout",
  genres: ["rock", "metal"],
};
const HIP_HOP_WORKOUT = {
  url: "https://music.apple.com/us/playlist/hip-hop-workout/pl.4c62f568a0d64293a9c362037175c09b",
  name: "Hip-Hop Workout",
  genres: ["hip-hop"],
};
const POP_WORKOUT = {
  url: "https://music.apple.com/us/playlist/pop-workout/pl.daa788c0ab3841febf12046d5bd67546",
  name: "Pop Workout",
  genres: ["pop"],
};

// Pools per session type, ordered by best fit first. Only the
// verified playlists above are ever used: the weekly reshuffle and
// the skip only reorder them, they never invent.
const PLAYLIST_POOLS: Record<
  number,
  { apple: typeof HIP_HOP_WORKOUT[]; spotify: typeof BEAST_MODE[] }
> = {
  0: { apple: [APPLE_ROCK_WORKOUT, HIP_HOP_WORKOUT, POP_WORKOUT], spotify: [SPOTIFY_ROCK_METAL, SPOTIFY_ROCK_ROUTINE, BEAST_MODE, GYM_HITS, SPOTIFY_WORKOUT] },
  1: { apple: [POP_WORKOUT, APPLE_ROCK_WORKOUT, HIP_HOP_WORKOUT], spotify: [SPOTIFY_WORKOUT, SPOTIFY_ROCK_METAL, GYM_HITS, BEAST_MODE] },
  2: { apple: [APPLE_ROCK_WORKOUT, HIP_HOP_WORKOUT, POP_WORKOUT], spotify: [SPOTIFY_ROCK_METAL, SPOTIFY_ROCK_ROUTINE, BEAST_MODE, GYM_HITS, SPOTIFY_WORKOUT] },
  3: { apple: [APPLE_ROCK_WORKOUT, POP_WORKOUT, HIP_HOP_WORKOUT], spotify: [SPOTIFY_ROCK_ROUTINE, SPOTIFY_ROCK_METAL, GYM_HITS, BEAST_MODE, SPOTIFY_WORKOUT] },
  4: { apple: [APPLE_ROCK_WORKOUT, HIP_HOP_WORKOUT, POP_WORKOUT], spotify: [SPOTIFY_ROCK_METAL, SPOTIFY_ROCK_ROUTINE, BEAST_MODE, GYM_HITS, SPOTIFY_WORKOUT] },
};

// Deterministic reshuffle (Fisher–Yates driven by a small seeded
// PRNG): the same week always yields the same order, so the pick is
// stable within a week and across reloads, but each new week deals
// the pool in a genuinely different order instead of stepping the
// old rotation by one.
function weeklyOrder<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  // SplitMix-style hash of the seed first (nearby weeks must not
  // produce near-identical shuffles), then mulberry32 as the PRNG.
  let h = (seed + 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  h = (h ^ (h >>> 16)) >>> 0;
  let a = h || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    const a = out[i];
    const b = out[j];
    if (a !== undefined && b !== undefined) {
      out[i] = b;
      out[j] = a;
    }
  }
  return out;
}

function NextPickIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M3.5 4.2v11.6c0 .8.9 1.3 1.6.9l8-5.8c.6-.4.6-1.3 0-1.7l-8-5.8c-.7-.5-1.6 0-1.6.8Z" />
      <rect x="15" y="4" width="2.2" height="12" rx="1.1" />
    </svg>
  );
}

function PlaylistButtons({
  dayIndex,
  week,
  cycle,
  dateKey,
  profile,
}: {
  dayIndex: number;
  week: number;
  cycle: number;
  dateKey: string;
  profile: Profile | null;
}) {
  const basePool = PLAYLIST_POOLS[dayIndex];
  // The person's own taste, from setup: a personalised profile only
  // sees built-in picks in the genres they chose. A legacy profile
  // (install predates setup) keeps the original pools untouched.
  // "No music", or a taste with no built-in pick (something else),
  // shows nothing built-in — their own playlist link still shows.
  const pool = useMemo(() => {
    if (!basePool) return null;
    if (!profile || profile.legacy) return basePool;
    const genres = profile.musicGenres.filter((g) => g !== "none");
    if (genres.length === 0) return { apple: [], spotify: [] };
    return {
      apple: basePool.apple.filter((pl) =>
        pl.genres.some((g) => genres.includes(g)),
      ),
      spotify: basePool.spotify.filter((pl) =>
        pl.genres.some((g) => genres.includes(g)),
      ),
    };
  }, [basePool, profile]);
  // How many times the user has skipped today's pick, remembered per
  // day on this device (same pattern as the session version choice).
  const readSkip = (key: string): number => {
    try {
      const v = Number(window.localStorage.getItem(`wt-playlist-skip-${key}`));
      return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    } catch {
      return 0;
    }
  };
  const [skip, setSkip] = useState<number>(() => readSkip(dateKey));
  useEffect(() => {
    setSkip(readSkip(dateKey));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);
  if (!pool) return null;
  // Absolute week (cycle-aware): week 1 of cycle 2 is a new week with
  // a new order, not a repeat of cycle 1's week 1.
  const absoluteWeek = Math.max(0, (cycle - 1) * 12 + (week - 1));
  // Different seeds per service so the two pools do not reshuffle in
  // lockstep. Index 0 of each order is this week's fresh pick; the
  // day steps through the order, and a skip steps one further.
  const appleOrder = weeklyOrder(pool.apple, absoluteWeek + 11);
  const spotifyOrder = weeklyOrder(pool.spotify, absoluteWeek + 101);
  const apple =
    appleOrder.length > 0
      ? (appleOrder[(dayIndex + skip) % appleOrder.length] ?? appleOrder[0])
      : undefined;
  const spotify =
    spotifyOrder.length > 0
      ? (spotifyOrder[(dayIndex + skip) % spotifyOrder.length] ?? spotifyOrder[0])
      : undefined;
  const ownPlaylist =
    profile && !profile.legacy && profile.playlistUrl ? profile.playlistUrl : null;
  if (!apple && !spotify && !ownPlaylist) return null;
  const skipPick = () => {
    const n = skip + 1;
    setSkip(n);
    try {
      window.localStorage.setItem(`wt-playlist-skip-${dateKey}`, String(n));
    } catch {
      // Storage unavailable — the skip still applies for this visit.
    }
  };
  // The marks carry their own shape and colour, so they are bare tap
  // targets — no border box or button pill around an already-shaped
  // icon (the double frame is what made them look pasted on). They
  // sit inline beside the day's heading at the top of the page, as
  // part of the title row — not in a row of their own, and not at
  // the bottom of the sheet. The skip control is the same kind of
  // bare target, just the next-track glyph in the dim colour.
  return (
    <div className="flex shrink-0 items-center gap-0.5 pt-1">
      {ownPlaylist && (
        <a
          href={ownPlaylist}
          target="_blank"
          rel="noreferrer"
          aria-label="Open your own playlist"
          title="Your playlist"
          className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-90"
        >
          {ownPlaylist.includes("music.apple.com") ? (
            <AppleMusicLogo />
          ) : (
            <SpotifyLogo />
          )}
        </a>
      )}
      {apple && (
        <a
          href={apple.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open the ${apple.name} playlist on Apple Music`}
          className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-90"
        >
          <AppleMusicLogo />
        </a>
      )}
      {spotify && (
        <a
          href={spotify.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open the ${spotify.name} playlist on Spotify`}
          className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-90"
        >
          <SpotifyLogo />
        </a>
      )}
      {apple && spotify && (pool.apple.length > 1 || pool.spotify.length > 1) && (
        <button
          type="button"
          onClick={skipPick}
          aria-label={`Next playlist — skip ${spotify.name} and ${apple.name} for the next pick this week`}
          title="Next playlist"
          className="flex h-10 w-8 items-center justify-center rounded-full text-[var(--dim)] transition-transform active:scale-90"
        >
          <NextPickIcon />
        </button>
      )}
    </div>
  );
}


// ---------- adhoc exercises ----------

// Anything done outside the program — yesterday's bike ride, a hike, a
// climb, an extra lift. Logged against the date only: it never counts
// toward the session's progress or stats, and it works on rest days
// and days before the program start. Detail is free-form because
// adhoc work has no single unit ("20 mi", "3 × 10 @ 50 lb", "45 min").
const ADHOC_QUICK_PICKS = ["Bike ride", "Run", "Hike", "Climb", "Ski", "Swim"];

function AdhocSection({ dateKey, items }: { dateKey: string; items: Adhoc[] }) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editDetail, setEditDetail] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onError = (e: Error) => setError(e.message);

  const add = useMutation({
    mutationFn: async () =>
      await api.addAdhoc({ date: dateKey, name: name.trim(), detail: detail.trim() }),
    onSuccess: () => {
      setName("");
      setDetail("");
      setAdding(false);
      setError(null);
      invalidate();
    },
    onError,
  });
  const update = useMutation({
    mutationFn: async (id: number) =>
      await api.updateAdhoc({ id, name: editName.trim(), detail: editDetail.trim() }),
    onSuccess: () => {
      setEditingId(null);
      setError(null);
      invalidate();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: async (id: number) => await api.deleteAdhoc({ id }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      setError(null);
      invalidate();
    },
    onError,
  });

  const inputClass =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2.5 text-base text-[var(--text)] placeholder:text-[var(--dim)]";

  return (
    <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-sm" aria-label="Adhoc exercises">
      <div className="flex items-center gap-2">
        <span className="text-[var(--run)]"><BikeIcon size={18} /></span>
        <h2 className="font-display text-base font-bold text-[var(--text)]">Adhoc</h2>
        {items.length > 0 && (
          <span className="shrink-0 rounded-full bg-[var(--done-soft)] px-2 py-0.5 text-[11px] font-extrabold whitespace-nowrap tabular-nums text-[var(--done-dim)]">
            {items.length} logged
          </span>
        )}
        {!adding && (
          <button
            type="button"
            onClick={() => { setAdding(true); setError(null); }}
            className="ml-auto rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--accent-dim)]"
          >
            + Add adhoc exercise
          </button>
        )}
      </div>
      {items.length === 0 && !adding && (
        <p className="mt-1.5 text-sm text-[var(--dim)]">
          Anything outside the plan — a ride, hike, climb, or extra lift.
        </p>
      )}

      {items.length > 0 && (
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {items.map((item) =>
            editingId === item.id ? (
              <li key={item.id} className="py-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!editName.trim()) { setError("Give it a name first."); return; }
                    update.mutate(item.id);
                  }}
                >
                  <label className="block text-xs font-bold tracking-wide text-[var(--dim)] uppercase" htmlFor={`adhoc-edit-name-${item.id}`}>Exercise</label>
                  <input id={`adhoc-edit-name-${item.id}`} {...FIELDS.updateAdhoc.name} value={editName} onChange={(e) => setEditName(e.target.value)} className={`${inputClass} mt-1`} />
                  <label className="mt-3 block text-xs font-bold tracking-wide text-[var(--dim)] uppercase" htmlFor={`adhoc-edit-detail-${item.id}`}>Detail <span className="font-semibold normal-case">(optional)</span></label>
                  <input id={`adhoc-edit-detail-${item.id}`} {...FIELDS.updateAdhoc.detail} value={editDetail} onChange={(e) => setEditDetail(e.target.value)} placeholder="20 mi · 1h 30m" className={`${inputClass} mt-1`} />
                  <div className="mt-3 flex gap-2">
                    <button type="submit" disabled={update.isPending} className="rounded-full bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-ink)] disabled:opacity-50">Save</button>
                    <button type="button" onClick={() => setEditingId(null)} className="rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-bold text-[var(--text)]">Cancel</button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--done)] text-white"><CheckIcon size={12} /></span>
                <p className="min-w-0 flex-1">
                  <span className="font-semibold text-[var(--text)]">{item.name}</span>
                  {item.detail && <span className="text-[var(--dim)]"> · {item.detail}</span>}
                </p>
                {confirmDeleteId === item.id ? (
                  <span className="flex shrink-0 items-center gap-1">
                    <button type="button" onClick={() => remove.mutate(item.id)} disabled={remove.isPending} aria-label={`Confirm delete ${item.name}`} className="rounded-full bg-[var(--danger)] px-3 py-2 text-sm font-bold text-white disabled:opacity-50">Delete</button>
                    <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-2 py-2 text-sm font-bold text-[var(--dim)]">Keep</button>
                  </span>
                ) : (
                  <span className="flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => { setEditingId(item.id); setEditName(item.name); setEditDetail(item.detail); setConfirmDeleteId(null); setError(null); }}
                      aria-label={`Edit ${item.name}`}
                      className="px-2 py-2 text-sm font-bold text-[var(--accent-dim)]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="px-2 py-2 text-sm font-bold text-[var(--dim)]"
                    >
                      Delete
                    </button>
                  </span>
                )}
              </li>
            ),
          )}
        </ul>
      )}

      {adding && (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) { setError("Give it a name first."); return; }
            add.mutate();
          }}
        >
          <div className="flex flex-wrap gap-1.5" aria-label="Quick picks">
            {ADHOC_QUICK_PICKS.map((pick) => (
              <button
                key={pick}
                type="button"
                onClick={() => setName(pick)}
                aria-pressed={name === pick}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${name === pick ? "bg-[var(--run)] text-white" : "bg-[var(--surface-alt)] text-[var(--text)]"}`}
              >
                {pick}
              </button>
            ))}
          </div>
          <label className="mt-3 block text-xs font-bold tracking-wide text-[var(--dim)] uppercase" htmlFor="adhoc-name">Exercise</label>
          <input id="adhoc-name" {...FIELDS.addAdhoc.name} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Outdoor bike ride" autoFocus className={`${inputClass} mt-1`} />
          <label className="mt-3 block text-xs font-bold tracking-wide text-[var(--dim)] uppercase" htmlFor="adhoc-detail">Detail <span className="font-semibold normal-case">(optional)</span></label>
          <input id="adhoc-detail" {...FIELDS.addAdhoc.detail} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="e.g. 20 mi, 45 min, 3 × 10 @ 50 lb" className={`${inputClass} mt-1`} />
          <div className="mt-3 flex gap-2">
            <button type="submit" disabled={add.isPending} className="rounded-full bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-ink)] disabled:opacity-50">
              {add.isPending ? "Saving\u2026" : "Log it"}
            </button>
            <button type="button" onClick={() => { setAdding(false); setError(null); }} className="rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-bold text-[var(--text)]">Cancel</button>
          </div>
        </form>
      )}
      {error && <p className="mt-2 text-sm font-semibold text-[var(--danger)]" role="alert">{error}</p>}
    </section>
  );
}

// ---------- day sheet ----------

type CoachingState = ApiResponse<typeof api, "getCoachingState">;

interface DaySheetProps {
  dateKey: string;
  pos: Pos;
  plan: DayPlan | null;
  session: Session | undefined;
  sessions: Session[];
  adhoc: Adhoc[];
  beforeStart: boolean;
  startDate: string;
  // Personal setup: experience and flagged issues shape the session
  // default; plannedPerWeek is the person's training-day count.
  profile?: Profile | null;
  plannedPerWeek?: number;
  coaching?: CoachingState | null;
}

function DaySheet({ dateKey, pos, plan, session, sessions, adhoc, beforeStart, startDate, profile = null, plannedPerWeek = 5, coaching = null }: DaySheetProps) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });

  const saveLog = useMutation({
    mutationFn: async (p: {
      slotId: string;
      name: string;
      swappedFrom: string | null;
      setsData: SetEntry[];
      note: string;
    }) =>
      await api.saveExerciseLog({
        date: dateKey,
        week: pos.week,
        cycle: pos.cycle,
        dayIndex: pos.dayIndex,
        title: plan?.title ?? "Workout",
        ...p,
      }),
    onSuccess: invalidate,
  });

  const setCheck = useMutation({
    mutationFn: async (p: { itemId: string; label: string; done: boolean }) =>
      await api.setCheck({
        date: dateKey,
        week: pos.week,
        cycle: pos.cycle,
        dayIndex: pos.dayIndex,
        title: plan?.title ?? "Workout",
        ...p,
      }),
    onSuccess: invalidate,
  });

  const setMeta = useMutation({
    mutationFn: async (p: { completed: boolean; kneePain: number | null; notes: string }) =>
      await api.setSessionMeta({
        date: dateKey,
        week: pos.week,
        cycle: pos.cycle,
        dayIndex: pos.dayIndex,
        title: plan?.title ?? "Workout",
        ...p,
      }),
    onSuccess: invalidate,
  });

  // Coaching: readiness for today, and RPE per exercise. Both feed
  // the next-session suggestions (see client/src/coaching.ts).
  const invalidateCoaching = () =>
    queryClient.invalidateQueries({ queryKey: ["coaching"] });
  const saveReadiness = useMutation({
    mutationFn: async (readiness: Readiness) =>
      await api.saveReadiness({ date: dateKey, readiness, note: "" }),
    onSuccess: invalidateCoaching,
  });
  const saveRpe = useMutation({
    mutationFn: async (p: { slotId: string; exerciseName: string; rpe: number }) =>
      await api.saveExerciseRpe({
        date: dateKey,
        week: pos.week,
        cycle: pos.cycle,
        dayIndex: pos.dayIndex,
        title: plan?.title ?? "Workout",
        ...p,
      }),
    onSuccess: invalidateCoaching,
  });
  const todayReadiness: Readiness | null =
    coaching?.readiness.find((r) => r.date === dateKey)?.readiness ?? null;
  const readinessNote = todayReadiness
    ? readinessAdjustment(todayReadiness).note
    : null;

  // Next-session suggestion for one slot: double progression from
  // the most recent logged sets for that slot, the RPE logged for
  // that exercise, and today's readiness.
  function suggestionFor(slot: Slot): { text: string; stalled: boolean } | null {
    if (slot.kind === "run") return null;
    const prior = [...sessions]
      .filter((s) => s.date < dateKey)
      .sort((a, b) => b.date.localeCompare(a.date));
    const lastLog = prior
      .map((s) => s.logs.find((l) => l.slotId === slot.id))
      .find(Boolean);
    if (!lastLog) return null;
    const lastRpe =
      coaching?.rpe
        .filter((r) => r.exerciseName === (lastLog.name ?? slot.name))
        .sort((a, b) => b.date.localeCompare(a.date))[0]?.rpe ?? null;
    const estimates = prior
      .slice(0, 3)
      .map((s) => {
        const l = s.logs.find((x) => x.slotId === slot.id);
        const done = (l?.setsData ?? []).filter((x) => x.d);
        const best = done.reduce(
          (m, x) => {
            const e = estimate1Rm(parseFloat(x.w), parseFloat(x.r));
            return e > m ? e : m;
          },
          0,
        );
        return best;
      })
      .filter((n) => n > 0)
      .reverse();
    const s = suggestNext({
      exerciseName: lastLog.name ?? slot.name,
      prescription: slot.prescription,
      lastSets: lastLog.setsData,
      lastRpe,
      readiness: todayReadiness,
      recentEstimates: estimates,
    });
    const bits: string[] = [];
    if (s.targetWeight !== null) bits.push(`${s.targetWeight} lb`);
    if (s.targetReps !== null) bits.push(`${s.targetReps} reps`);
    return {
      text: `${bits.length > 0 ? `Aim ${bits.join(" × ")} — ` : ""}${s.reason}`,
      stalled: s.stalled,
    };
  }

  const [notes, setNotes] = useState(session?.notes ?? "");
  useEffect(() => {
    setNotes(session?.notes ?? "");
    // Only reseed when switching days, not on every refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  const completed = session?.status === "completed";

  // Two baselines per exercise (workout-psychology research): the live
  // "Return best" — heaviest since the program (re)started, the number that
  // can move this week — and the "All-time best", shown grey as history,
  // never as a target or a gap.
  const { prevReturnBests, prevAllTimeBests } = useMemo(() => {
    const ret: Record<string, number> = {};
    const all: Record<string, number> = {};
    for (const s of sessions) {
      if (s.date >= dateKey) continue;
      for (const l of s.logs) {
        for (const x of l.setsData) {
          if (!x.d) continue;
          const w = parseFloat(x.w);
          if (!Number.isFinite(w)) continue;
          if (all[l.name] === undefined || w > (all[l.name] ?? 0)) all[l.name] = w;
          if (s.date >= startDate && (ret[l.name] === undefined || w > (ret[l.name] ?? 0)))
            ret[l.name] = w;
        }
      }
    }
    return { prevReturnBests: ret, prevAllTimeBests: all };
  }, [sessions, dateKey, startDate]);

  // Session version: Full by default; Short and low-impact (Swap) sit
  // behind a collapsed link at the bottom of the sheet. Remembered per
  // day on this device. One exception (2026-12-02 Rebuild scaling): in
  // Rebuild weeks (1–3) a training day with no stored choice opens on
  // the Short version — those weeks are a ramp back, and the short
  // sheet is the size of session they are built around. A stored
  // choice always wins, and the full session is one tap away ("Back
  // to the full session" under the sheet).
  type SessionMode = "full" | "short" | "swap";
  const readMode = (key: string): SessionMode => {
    try {
      const v = window.localStorage.getItem(`wt-mode-${key}`);
      if (v === "short" || v === "swap" || v === "full") return v;
    } catch {
      // Storage unavailable — fall through to the default below.
    }
    const isTrainingDay = (plan?.blocks ?? []).some((b) => b.kind === "superset");
    if (!isTrainingDay) return "full";
    // Personal setup shapes the default (a stored choice always
    // wins): knee/ankle issues open low-impact; beginners open
    // short for the first six weeks; experienced lifters open full
    // even in Rebuild. Legacy profiles keep the original rule.
    if (profile && !profile.legacy) {
      if (profile.issues.includes("knee") || profile.issues.includes("ankle"))
        return "swap";
      if (profile.experience === "beginner")
        return pos.cycle <= 1 && pos.week <= 6 ? "short" : "full";
      if (
        profile.experience === "intermediate" ||
        profile.experience === "advanced"
      )
        return "full";
    }
    return pos.cycle <= 1 && pos.week <= 3 ? "short" : "full";
  };
  const [mode, setMode] = useState<SessionMode>(() => readMode(dateKey));
  useEffect(() => {
    setMode(readMode(dateKey));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  const pickMode = (m: SessionMode) => {
    setMode(m);
    try {
      window.localStorage.setItem(`wt-mode-${dateKey}`, m);
    } catch {
      // Storage unavailable — the choice still applies for this visit.
    }
  };
  // The Short / low-impact versions sit behind a collapsed link at the
  // bottom of the sheet, not in a control at the top: the full session
  // is the default the sheet leads with (Rebuild weeks open on Short
  // instead — see readMode above).
  const [altOpen, setAltOpen] = useState(false);

  const displayPlan = !plan
    ? null
    : mode === "short"
      ? shortenPlan(plan)
      : mode === "swap"
        ? kneeFriendlyPlan(plan)
        : plan;
  const hasSuperset = (plan?.blocks ?? []).some((b) => b.kind === "superset");

  // Where this session sits in its week (Sun–Sat), for the completion line.
  const weekSessionCount = useMemo(() => {
    const mon = weekStartOf(parseKey(dateKey)).getTime();
    return sessions.filter((s) => {
      if (s.status !== "completed") return false;
      const t = parseKey(s.date).getTime();
      return t >= mon && t < mon + 7 * 86400000;
    }).length;
  }, [sessions, dateKey]);

  function lastTimeFor(slotId: string): string | null {
    const prior = [...sessions]
      .filter((s) => s.date < dateKey)
      .sort((a, b) => b.date.localeCompare(a.date));
    for (const s of prior) {
      const log = s.logs.find((l) => l.slotId === slotId);
      if (!log) continue;
      const done = log.setsData.filter((x) => x.d);
      if (done.length === 0) continue;
      const first = done[0];
      if (!first) continue;
      const bits = [`${done.length} set${done.length > 1 ? "s" : ""} done`];
      if (first.r) bits.push(first.r);
      if (first.w) bits.push(`@ ${first.w}`);
      return `${fmtShort(s.date)} · ${bits.join(" ")}`;
    }
    return null;
  }

  // Progress across the whole sheet (the version on screen — Short and
  // Swap count in full, exactly like Full).
  let totalUnits = 0;
  let doneUnits = 0;
  if (displayPlan) {
    for (const block of displayPlan.blocks) {
      if (block.kind === "superset") {
        const rows = cappedRows(block);
        for (const slot of rows.slots) {
          totalUnits += block.rounds;
          const log = session?.logs.find((l) => l.slotId === slot.id);
          doneUnits += log ? log.setsData.filter((x) => x.d).length : 0;
        }
        // Checklist moves rendered inside the block count too — the
        // one plyo drill at the head of Block A.
        for (const item of [...rows.head, ...rows.tails]) {
          totalUnits += 1;
          if (session?.checks.find((c) => c.itemId === item.id)?.done) doneUnits += 1;
        }
      } else {
        for (const item of block.items) {
          totalUnits += 1;
          if (session?.checks.find((c) => c.itemId === item.id)?.done) doneUnits += 1;
        }
      }
    }
  }
  const pct = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : 0;

  // Per-block completion, for the Done chip on each block header. The
  // chip is informational (block name is in the header, the chip carries
  // the count), and it only animates on the tap that finishes the
  // block, never on page load: transitions are tracked against the
  // previous render, seeded from the first one.
  const blockStats: Record<string, { done: number; total: number }> = {};
  if (displayPlan) {
    for (const block of displayPlan.blocks) {
      let d = 0;
      let t = 0;
      if (block.kind === "superset") {
        const rows = cappedRows(block);
        for (const slot of rows.slots) {
          t += block.rounds;
          const log = session?.logs.find((l) => l.slotId === slot.id);
          d += log ? log.setsData.filter((x) => x.d).length : 0;
        }
        for (const item of [...rows.head, ...rows.tails]) {
          t += 1;
          if (session?.checks.find((c) => c.itemId === item.id)?.done) d += 1;
        }
      } else {
        for (const item of block.items) {
          t += 1;
          if (session?.checks.find((c) => c.itemId === item.id)?.done) d += 1;
        }
      }
      blockStats[block.id] = { done: d, total: t };
    }
  }
  // Session so far, from the logs already stored — the day page's
  // version of the Week view's tiles. Volume is weight × reps over
  // done sets; on run slots the weight field holds miles, so those
  // add up as distance instead.
  const runSlotIds = new Set<string>();
  if (displayPlan) {
    for (const block of displayPlan.blocks) {
      if (block.kind === "superset") {
        for (const slot of block.slots) {
          if (slot.kind === "run") runSlotIds.add(slot.id);
        }
      }
    }
  }
  let volumeSoFar = 0;
  let distanceSoFar = 0;
  for (const log of session?.logs ?? []) {
    for (const s of log.setsData) {
      if (!s.d) continue;
      const w = parseFloat(s.w);
      if (!Number.isFinite(w)) continue;
      if (runSlotIds.has(log.slotId)) {
        distanceSoFar += w;
      } else {
        const r = parseFloat(s.r);
        if (Number.isFinite(r)) volumeSoFar += w * r;
      }
    }
  }
  const dayColor =
    plan && (plan.dayIndex === 1 || plan.dayIndex === 3)
      ? "var(--run)"
      : "var(--accent)";

  const prevBlockDone = useRef<Record<string, boolean> | null>(null);
  const [justDoneBlocks, setJustDoneBlocks] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const nowDone: Record<string, boolean> = {};
    for (const [id, s] of Object.entries(blockStats)) nowDone[id] = s.total > 0 && s.done >= s.total;
    if (prevBlockDone.current === null) {
      prevBlockDone.current = nowDone;
      return;
    }
    const newly = Object.keys(nowDone).filter((id) => nowDone[id] && !prevBlockDone.current?.[id]);
    prevBlockDone.current = nowDone;
    if (newly.length > 0) {
      setJustDoneBlocks(new Set(newly));
      const t = setTimeout(() => setJustDoneBlocks(new Set()), 650);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneUnits, dateKey]);

  // One flat checklist row, used by checklist blocks and by the one
  // plyo drill at the head of Block A. No group headings anywhere:
  // every item sits directly in its block. Swap-not-Skip: the
  // chosen alternative is remembered in the check row's label, so a swap
  // survives reloads.
  const renderCheckItem = (item: Slot) => {
    const checkRow = session?.checks.find((c) => c.itemId === item.id);
    const done = checkRow?.done ?? false;
    // The swap list: the original move first, then its alternatives,
    // each with its own prescription (deduped by name).
    const pool: SwapOption[] = [
      { name: item.name, prescription: item.prescription, original: true },
      ...(item.alternatives ?? []).filter((a) => a.name !== item.name),
    ].filter(
      (option, i, all) => all.findIndex((o) => o.name === option.name) === i,
    );
    const stored = checkRow
      ? pool.find(
          (o) => checkRow.label === o.name || checkRow.label.startsWith(`${o.name} — `),
        )
      : undefined;
    const display = stored ?? pool[0] ?? { name: item.name, prescription: item.prescription };
    const displayItem =
      display.name === item.name
        ? item
        : { ...item, name: display.name, prescription: display.prescription };
    return (
      <ChecklistItem
        key={item.id}
        item={displayItem}
        originalName={item.name}
        swapOptions={pool}
        done={done}
        onToggle={() =>
          setCheck.mutate({
            itemId: item.id,
            label: `${display.name} — ${display.prescription}`,
            done: !done,
          })
        }
        onPickSwap={(option) =>
          setCheck.mutate({
            itemId: item.id,
            label: `${option.name} — ${option.prescription}`,
            done,
          })
        }
      />
    );
  };

  if (!plan) {
    return (
    <>
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--dim)]">
            <MoonSmallIcon size={20} />
          </span>
          <p className="font-display text-xl font-bold text-[var(--text)]">Rest day</p>
        </div>
        <p className="mt-2 text-base text-[var(--dim)]">{REST_DAY_NOTE}</p>
      </div>
      <div className="mt-4">
        <AdhocSection dateKey={dateKey} items={adhoc} />
      </div>
    </>
    );
  }

  return (
    <div>
      {beforeStart && (
        <p className="mb-3 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-sm text-[var(--text)]">
          Starts {fmtDate(startDate)} · Week 1 preview — log it if you train early.
        </p>
      )}

      {plan?.why && (
        <p className="mb-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm leading-relaxed text-[var(--text)]">
          <span className="font-bold">Why today: </span>
          {plan.why}
        </p>
      )}

      {hasSuperset && (
        <div className="mb-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-sm">
          <p className="text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
            How are you today?
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["fresh", "okay", "wrecked"] as Readiness[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => saveReadiness.mutate(r)}
                aria-pressed={todayReadiness === r}
                className={`rounded-full px-3 py-2 text-sm font-bold ${
                  todayReadiness === r
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
                }`}
              >
                {READINESS_LABELS[r]}
              </button>
            ))}
          </div>
          {readinessNote && (
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{readinessNote}</p>
          )}
          {!todayReadiness && (
            <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
              One tap, before you start. It shapes today's suggested loads — a trainer would ask the same question.
            </p>
          )}
        </div>
      )}

      {profile &&
        !profile.legacy &&
        profile.issues.some((i) => i !== "none") && (
          <p className="mb-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm leading-relaxed text-[var(--text)]">
            <span className="font-bold">
              Training around: {issueLabels(profile).join(", ").toLowerCase()}.
            </span>{" "}
            {profile.issues
              .filter((i) => i !== "none")
              .map((i) => ISSUE_GUIDANCE[i])
              .filter(Boolean)
              .join(" ")}
          </p>
        )}

      {completed && (
        <div className="anim-done-in mb-4 flex items-center gap-3 rounded-2xl border border-[var(--done)] bg-[var(--done-soft)] px-4 py-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--done)] text-white">
            <CheckIcon size={16} />
          </span>
          <p className="font-display text-base font-extrabold text-[var(--text)]">
            Session complete · {doneUnits}/{totalUnits}
          </p>
          {weekSessionCount > 0 && (
            <span className="ml-auto shrink-0 rounded-full bg-[var(--surface)] px-2 py-1 text-[11px] font-bold tabular-nums text-[var(--text)]">
              {weekSessionCount} of {plannedPerWeek} this week
            </span>
          )}
        </div>
      )}

      {/* Session progress as a segmented bar: one segment per block,
          filled as that block fills — the Week view's language. */}
      <div className="mb-4" aria-label="Session progress">
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-[34px] leading-none font-extrabold tabular-nums text-[var(--text)]">
              {doneUnits}
            </span>
            <span className="font-display text-lg font-bold text-[var(--dim)]">
              / {totalUnits}
            </span>
            <span className="ml-1 text-[11px] font-bold tracking-widest text-[var(--dim)] uppercase">
              Done
            </span>
          </div>
          <div className="flex items-center gap-1.5 pb-0.5">
            {volumeSoFar > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-2 py-1 text-[11px] font-bold tabular-nums text-[var(--text)]">
                <span style={{ color: dayColor }}><DumbbellIcon size={12} /></span>
                {Math.round(volumeSoFar).toLocaleString("en-US")} lb
              </span>
            )}
            {distanceSoFar > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-2 py-1 text-[11px] font-bold tabular-nums text-[var(--text)]">
                <span className="text-[var(--run)]"><RunIcon size={12} /></span>
                {fmtMi(distanceSoFar)} mi
              </span>
            )}
            <span className="font-display text-lg leading-none font-extrabold tabular-nums text-[var(--text)]">
              {pct}%
            </span>
          </div>
        </div>
        <div
          className="mt-3 flex gap-1.5"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Session progress: ${doneUnits} of ${totalUnits} done`}
        >
          {(displayPlan ?? plan).blocks.map((block) => {
            const st = blockStats[block.id];
            const frac = st && st.total > 0 ? st.done / st.total : 0;
            const full = !!st && st.total > 0 && st.done >= st.total;
            return (
              <span
                key={block.id}
                title={block.title}
                className="relative h-3 flex-1 overflow-hidden rounded-full bg-[var(--surface-alt)]"
                style={{ boxShadow: "inset 0 0 0 1px var(--border)" }}
              >
                <span
                  className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
                  style={{
                    width: `${frac * 100}%`,
                    background: full ? "var(--done)" : dayColor,
                  }}
                />
              </span>
            );
          })}
        </div>
      </div>

      {(displayPlan ?? plan).blocks.map((block) => (
        <section key={block.id} className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 shadow-sm">
          <div className="border-b border-[var(--border)] pb-2 pt-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex min-w-0 items-center gap-2 font-display text-base font-bold text-[var(--text)]">
                <span
                  className="shrink-0"
                  style={{ color: block.kind === "superset" ? dayColor : "var(--dim)" }}
                >
                  {block.kind === "superset" ? (
                    <DumbbellIcon size={16} />
                  ) : (
                    <ListChecksIcon size={16} />
                  )}
                </span>
                <span className="truncate">{block.title}</span>
              </h2>
              {(() => {
                const st = blockStats[block.id];
                const blockDone = !!st && st.total > 0 && st.done >= st.total;
                return blockDone ? (
                  <span
                    className={`flex shrink-0 items-center gap-1 rounded-full bg-[var(--done)] px-2 py-0.5 text-xs font-bold text-[var(--done-ink)] ${
                      justDoneBlocks.has(block.id) ? "anim-done-in" : ""
                    }`}
                  >
                    <CheckIcon size={11} /> Done · {st.done}/{st.total}
                  </span>
                ) : block.kind === "superset" ? (
                  <span className="shrink-0 rounded-full bg-[var(--surface-alt)] px-2 py-0.5 font-display text-[11px] font-extrabold tabular-nums text-[var(--text)]">
                    ×{block.rounds} rounds
                  </span>
                ) : st && st.total > 0 ? (
                  <span className="shrink-0 text-[11px] font-bold tabular-nums text-[var(--dim)]">
                    {st.done}/{st.total}
                  </span>
                ) : null;
              })()}
            </div>
            {block.kind === "superset" && (
              <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-[var(--dim)]">
                <ClockIcon /> {block.restNote}
              </p>
            )}
            {(() => {
              const st = blockStats[block.id];
              if (!st || st.total === 0) return null;
              const full = st.done >= st.total;
              return (
                <div
                  className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-alt)]"
                  role="img"
                  aria-label={`${block.title}: ${st.done} of ${st.total} done`}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${(st.done / st.total) * 100}%`,
                      background: full ? "var(--done)" : dayColor,
                    }}
                  />
                </div>
              );
            })()}
          </div>
          {block.kind === "checklist" && block.note && (
            <p className="pt-2 text-sm text-[var(--dim)]">{block.note}</p>
          )}
          {block.kind === "superset" ? (
            (() => {
              // Hard cap: never more than MAX_SUPERSET_ROWS rows in a
              // superset block (see cappedRows).
              const rows = cappedRows(block);
              return (
                <>
                  {block.headNote && rows.head.length > 0 && (
                    <p className="pt-2 text-sm text-[var(--dim)]">{block.headNote}</p>
                  )}
                  {rows.head.map((item) => renderCheckItem(item))}
                  {rows.slots.map((slot) => {
                    const sug = suggestionFor(slot);
                    const rpeForSlot =
                      coaching?.rpe
                        .filter((r) => r.slotId === slot.id)
                        .sort((a, b) => b.date.localeCompare(a.date))[0]?.rpe ?? null;
                    return (
                      <SlotCard
                        key={`${dateKey}-${mode}-${slot.id}`}
                        slot={slot}
                        rounds={block.rounds}
                        log={session?.logs.find((l) => l.slotId === slot.id)}
                        lastTime={lastTimeFor(slot.id)}
                        prevBests={prevReturnBests}
                        allTimeBests={prevAllTimeBests}
                        onSave={(p) => saveLog.mutate(p)}
                        suggestion={sug?.text ?? null}
                        suggestionStalled={sug?.stalled ?? false}
                        rpe={rpeForSlot}
                        onSaveRpe={(rpe) =>
                          saveRpe.mutate({
                            slotId: slot.id,
                            exerciseName:
                              session?.logs.find((l) => l.slotId === slot.id)?.name ?? slot.name,
                            rpe,
                          })
                        }
                      />
                    );
                  })}
                  {rows.tails.map((item) => renderCheckItem(item))}
                </>
              );
            })()
          ) : (
            block.items.map((item) => renderCheckItem(item))
          )}
        </section>
      ))}

      {hasSuperset && (
        <div className="mb-4 px-1">
          {mode !== "full" ? (
            <p className="text-sm text-[var(--dim)]">
              {mode === "short" ? "Short version." : "Low-impact version."}{" "}
              <button
                type="button"
                onClick={() => pickMode("full")}
                className="font-semibold text-[var(--accent-dim)] underline"
              >
                Back to the full session
              </button>
            </p>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setAltOpen((v) => !v)}
                aria-expanded={altOpen}
                className="py-1 text-sm text-[var(--dim)] underline"
              >
                Short on time, or want the lighter version?
              </button>
              {altOpen && (
                <div className="mt-1">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        pickMode("short");
                        setAltOpen(false);
                      }}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
                    >
                      Short version · about 20 min
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        pickMode("swap");
                        setAltOpen(false);
                      }}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--text)]"
                    >
                      Low-impact version
                    </button>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
                    Short: warm-up, main block, finisher, stretches.
                    Low-impact: landing drills, runs → bike. Both count in full.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <AdhocSection dateKey={dateKey} items={adhoc} />

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-sm">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text)]">
          <span className={completed ? "text-[var(--done)]" : "text-[var(--dim)]"}>
            <ListChecksIcon size={16} />
          </span>
          Wrap Up
          {completed && (
            <span className="ml-auto flex items-center gap-1 rounded-full bg-[var(--done)] px-2 py-0.5 text-xs font-bold text-[var(--done-ink)]">
              <CheckIcon size={11} /> Done
            </span>
          )}
        </h2>
        <label htmlFor="session-notes" className="sr-only">
          Session notes
        </label>
        <textarea
          id="session-notes"
          {...FIELDS.setSessionMeta.notes}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => setMeta.mutate({ completed, kneePain: session?.kneePain ?? null, notes })}
          rows={2}
          placeholder="Session notes — how it felt, what to change…"
          className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--dim)]"
        />
        <button
          type="button"
          onClick={() => setMeta.mutate({ completed: !completed, kneePain: session?.kneePain ?? null, notes })}
          className={`mt-4 w-full rounded-full py-3 font-display text-base font-bold ${
            completed
              ? "border-2 border-[var(--border)] text-[var(--text)]"
              : "bg-[var(--accent)] text-[var(--accent-ink)]"
          }`}
        >
          {completed ? "Completed. Tap to undo" : "Finish Workout"}
        </button>
      </section>
    </div>
  );
}

// ---------- history ----------

function HistoryView({ sessions, adhoc, startDate }: { sessions: Session[]; adhoc: Adhoc[]; startDate: string }) {
  const completed = sessions.filter((s) => s.status === "completed");
  const totalSets = sessions.reduce(
    (acc, s) => acc + s.logs.reduce((a, l) => a + l.setsData.filter((x) => x.d).length, 0),
    0,
  );
  // Two bests per exercise (workout-psychology research): the Return best
  // — heaviest since the program (re)started, the live number that can
  // move this week, shown with its recent trend — and the All-time best,
  // grey history, never presented as a gap to close.
  const bestsFor = (fromDate: string | null) => {
    const best = new Map<string, { w: number; r: string; date: string }>();
    for (const s of sessions) {
      if (fromDate && s.date < fromDate) continue;
      for (const l of s.logs) {
        for (const x of l.setsData) {
          if (!x.d) continue;
          const w = parseFloat(x.w);
          if (!Number.isFinite(w) || w <= 0) continue;
          const cur = best.get(l.name);
          if (!cur || w > cur.w || (w === cur.w && s.date > cur.date)) {
            best.set(l.name, { w, r: x.r, date: s.date });
          }
        }
      }
    }
    return [...best.entries()].sort((a, b) => b[1].date.localeCompare(a[1].date));
  };
  const returnBests = useMemo(() => bestsFor(startDate), [sessions, startDate]);
  const allTimeBests = useMemo(() => bestsFor(null), [sessions]);

  // Trend, not gap: the best set of each of the last four sessions that
  // included the exercise, oldest first.
  const trendFor = (name: string): string => {
    const weights: number[] = [];
    const sorted = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
    for (const s of sorted) {
      let best = 0;
      for (const l of s.logs) {
        if (l.name !== name) continue;
        for (const x of l.setsData) {
          if (!x.d) continue;
          const w = parseFloat(x.w);
          if (Number.isFinite(w) && w > best) best = w;
        }
      }
      if (best > 0) weights.push(best);
    }
    return weights.slice(-4).join(" → ");
  };

  // Process bests: wins that are available now, while load bests rebuild —
  // best week, weeks that counted, longest run of counting weeks.
  const processBests = useMemo(() => {
    const byWeek = new Map<string, number>();
    for (const s of completed) {
      const key = toKey(weekStartOf(parseKey(s.date)));
      byWeek.set(key, (byWeek.get(key) ?? 0) + 1);
    }
    const weeks = [...byWeek.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    let bestWeek: { key: string; count: number } | null = null;
    let fullWeeks = 0;
    let longestRun = 0;
    let run = 0;
    let prevWeekStartMs: number | null = null;
    for (const [key, count] of weeks) {
      if (!bestWeek || count > bestWeek.count) bestWeek = { key, count };
      const ms = parseKey(key).getTime();
      if (count >= 3) {
        fullWeeks += 1;
        run = prevWeekStartMs !== null && ms - prevWeekStartMs === 7 * 86400000 ? run + 1 : 1;
        if (run > longestRun) longestRun = run;
      } else {
        run = 0;
      }
      prevWeekStartMs = ms;
    }
    return { bestWeek, fullWeeks, longestRun };
  }, [completed]);

  // Consistency is scored by the week, not the day: sessions completed in
  // each of the last four weeks (Sun–Sat buckets, oldest first).
  const lastFourWeeks = useMemo(() => {
    const thisWeekStart = weekStartOf(new Date());
    return [3, 2, 1, 0].map((back) => {
      const start = addDays(thisWeekStart, -7 * back);
      const startMs = start.getTime();
      const count = completed.filter((s) => {
        const t = parseKey(s.date).getTime();
        return t >= startMs && t < startMs + 7 * 86400000;
      }).length;
      return {
        label: back === 0 ? "This week" : back === 1 ? "Last week" : `${back} wks ago`,
        count,
      };
    });
  }, [completed]);

  const exerciseHistory = useMemo(() => {
    const byName = new Map<string, { date: string; summary: string }>();
    const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date));
    for (const s of sorted) {
      for (const log of s.logs) {
        if (byName.has(log.name)) continue;
        const done = log.setsData.filter((x) => x.d);
        if (done.length === 0) continue;
        const first = done[0];
        if (!first) continue;
        const bits = [`${done.length} set${done.length > 1 ? "s" : ""}`];
        if (first.r) bits.push(first.r);
        if (first.w) bits.push(`@ ${first.w}`);
        byName.set(log.name, { date: s.date, summary: bits.join(" ") });
      }
    }
    return [...byName.entries()].sort((a, b) => b[1].date.localeCompare(a[1].date));
  }, [sessions]);

  if (sessions.length === 0 && adhoc.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
        <p className="text-base text-[var(--text)]">No workouts logged yet.</p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Open a day in the Train tab, tick off sets as you go, and hit Finish
          Workout. Your history builds here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center shadow-sm">
          <p className="font-display text-3xl font-extrabold tabular-nums text-[var(--text)]">{completed.length}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">Workouts done</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center shadow-sm">
          <p className="font-display text-3xl font-extrabold tabular-nums text-[var(--text)]">{totalSets}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">Sets logged</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center shadow-sm">
          <p className="font-display text-3xl font-extrabold tabular-nums text-[var(--text)]">
            {completed.length > 0 ? Math.round((completed.length / sessions.length) * 100) : 0}%
          </p>
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--dim)]">Finished rate</p>
        </div>
      </div>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Consistency: Last 4 Weeks
        </h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Scored by the week. 3 of 5 sessions makes a full week; one lighter
          week is a recovery week.
        </p>
        <div className="mt-3 flex items-end gap-2" aria-label="Sessions completed per week, last four weeks">
          {lastFourWeeks.map((w) => (
            <div key={w.label} className="flex flex-1 flex-col items-center gap-1">
              <span className="font-display text-base font-extrabold tabular-nums text-[var(--text)]">
                {w.count}
              </span>
              <div
                className="w-full rounded-t-md bg-[var(--done)]"
                style={{ height: `${Math.max(4, Math.min(w.count, 7) * 10)}px` }}
              />
              <span className="text-[10px] font-medium text-[var(--dim)]">{w.label}</span>
            </div>
          ))}
        </div>
      </section>

      {returnBests.length > 0 && (
        <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h2 className="font-display text-base font-bold text-[var(--text)]">
            Return Bests: This Block
          </h2>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Heaviest set since the program restarted. These are the numbers
            that can move this week.
          </p>
          <ul className="mt-2 divide-y divide-[var(--border)]">
            {returnBests.map(([name, b]) => (
              <li key={name} className="py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium text-[var(--text)]">{name}</span>
                  <span className="shrink-0 text-right">
                    <span className="font-display text-xl font-extrabold tabular-nums text-[var(--text)]">
                      {b.w} lb
                    </span>
                    <span className="text-sm tabular-nums text-[var(--dim)]">
                      {b.r ? ` × ${b.r}` : ""} · {fmtShort(b.date)}
                    </span>
                  </span>
                </div>
                {trendFor(name).includes("→") && (
                  <p className="mt-0.5 text-xs tabular-nums text-[var(--dim)]">
                    Last sessions: {trendFor(name)} lb
                  </p>
                )}
              </li>
            ))}
          </ul>
          {allTimeBests.length > 0 && (
            <>
              <h3 className="mt-4 text-sm font-bold text-[var(--dim)]">
                All-time bests (history)
              </h3>
              <ul className="mt-1 divide-y divide-[var(--border)]">
                {allTimeBests.map(([name, b]) => (
                  <li key={name} className="flex items-baseline justify-between gap-2 py-1.5">
                    <span className="text-sm text-[var(--dim)]">{name}</span>
                    <span className="shrink-0 text-sm tabular-nums text-[var(--dim)]">
                      {b.w} lb{b.r ? ` × ${b.r}` : ""} · {fmtShort(b.date)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {processBests.bestWeek && (
        <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h2 className="font-display text-base font-bold text-[var(--text)]">
            Process Bests
          </h2>
          <p className="mt-1 text-sm text-[var(--dim)]">
            Showing up is the skill being trained.
          </p>
          <ul className="mt-2 divide-y divide-[var(--border)]">
            <li className="flex items-baseline justify-between gap-2 py-2">
              <span className="font-medium text-[var(--text)]">Best week</span>
              <span className="shrink-0 text-right">
                <span className="font-display text-xl font-extrabold tabular-nums text-[var(--text)]">
                  {processBests.bestWeek.count} sessions
                </span>
                <span className="text-sm text-[var(--dim)]">
                  {" "}
                  · week of {fmtShort(processBests.bestWeek.key)}
                </span>
              </span>
            </li>
            <li className="flex items-baseline justify-between gap-2 py-2">
              <span className="font-medium text-[var(--text)]">Full weeks (3+ sessions)</span>
              <span className="shrink-0 font-display text-xl font-extrabold tabular-nums text-[var(--text)]">
                {processBests.fullWeeks}
              </span>
            </li>
            <li className="flex items-baseline justify-between gap-2 py-2">
              <span className="font-medium text-[var(--text)]">Longest run of full weeks</span>
              <span className="shrink-0 font-display text-xl font-extrabold tabular-nums text-[var(--text)]">
                {processBests.longestRun} week{processBests.longestRun === 1 ? "" : "s"}
              </span>
            </li>
          </ul>
        </section>
      )}

      {adhoc.length > 0 && (
        <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text)]">
            <span className="text-[var(--run)]"><BikeIcon size={18} /></span>
            Adhoc Exercises
          </h2>
          <ul className="mt-2 divide-y divide-[var(--border)]">
            {[...adhoc].reverse().map((a) => (
              <li key={a.id} className="flex items-baseline justify-between gap-2 py-2">
                <span className="min-w-0 font-medium text-[var(--text)]">
                  {a.name}
                  {a.detail && <span className="font-normal text-[var(--dim)]"> · {a.detail}</span>}
                </span>
                <span className="shrink-0 text-sm tabular-nums text-[var(--dim)]">{fmtShort(a.date)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sessions.length > 0 && (
      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Sessions
        </h2>
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {[...sessions].reverse().map((s) => (
            <li key={s.date} className="py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-semibold text-[var(--text)]">{s.title}</p>
                <span
                  className={`shrink-0 text-xs font-bold uppercase tracking-wide ${
                    s.status === "completed" ? "text-[var(--done-dim)]" : "text-[var(--dim)]"
                  }`}
                >
                  {s.status === "completed" ? "Done" : "In progress"}
                </span>
              </div>
              <p className="text-sm text-[var(--dim)]">
                {fmtDate(s.date)} · Block {s.cycle}, Week {s.week}
              </p>
              {s.logs.some((l) => l.swappedFrom) && (
                <p className="text-sm text-[var(--dim)]">
                  Swaps:{" "}
                  {s.logs
                    .filter((l) => l.swappedFrom)
                    .map((l) => `${l.name} (for ${l.swappedFrom})`)
                    .join(", ")}
                </p>
              )}
              {s.notes && <p className="mt-0.5 text-sm text-[var(--text)]">{s.notes}</p>}
            </li>
          ))}
        </ul>
      </section>

      )}

      {exerciseHistory.length > 0 && (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <h2 className="font-display text-base font-bold text-[var(--text)]">
            Latest Per Exercise
          </h2>
          <ul className="mt-2 divide-y divide-[var(--border)]">
            {exerciseHistory.map(([name, h]) => (
              <li key={name} className="flex items-baseline justify-between gap-2 py-2">
                <span className="font-medium text-[var(--text)]">{name}</span>
                <span className="shrink-0 text-sm tabular-nums text-[var(--dim)]">
                  {h.summary} · {fmtShort(h.date)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// ---------- program overview ----------

// ---------- exercise list + body-part audit ----------
// The stored comprehensive exercise list (exercise_catalog in the
// local database) and the audit computed from it on the server.
// Counting method, stated in the UI: representative Build weeks
// (5-7) averaged, programmed exercises only, resistance contexts
// only. A set counts 1 for each prime mover and 0.5 for each
// secondary muscle (fractional counting, Pelland et al. 2025).

type CatalogData = ApiResponse<typeof api, "getExerciseCatalog">;
type AuditRow = CatalogData["audit"][number];

const AUDIT_NOTES: Record<string, string> = {
  Chest: "Bench, fly, push-ups, incline, dips. Upper chest twice a week.",
  "Front delts": "Pressing covers these. No front raise needed.",
  "Side delts": "No direct work anywhere. Presses only help. A lateral raise is the missing move if shoulder width matters.",
  "Rear delts": "Face pulls and band pull-aparts, twice a week.",
  "Rotator cuff": "Warm-up CARs plus help from face pulls. Direct external rotation is swap-only.",
  Serratus: "Scap push-ups in the warm-up only. No loaded direct work.",
  Lats: "Rows twice, pull-ups once, every week.",
  "Upper back": "Rows, face pulls, pull-aparts. The best-covered upper-body group.",
  "Upper traps": "Indirect only: deadlifts and carries. No shrug or direct trap work.",
  "Lower back": "Deadlift, hinges, bird dogs. Loaded, not just stretched.",
  Biceps: "Direct curl once a week, plus rows and pull-ups. That is enough with the indirect work counted.",
  Triceps: "Direct pushdown once a week, plus bench, dips, incline, overhead press.",
  "Forearms & grip": "Dead hang, reverse wrist curl, carries, deadlift grip. Wrist flexors are swap-only; grip covers them.",
  Neck: "Nothing direct. The evidence for neck work is mostly collision sports. Optional here, not a gap for skiing, climbing, or running.",
  Abs: "Core work every training day, anti-extension first.",
  Obliques: "Side planks, Pallof, chops, Copenhagen. Rotation and anti-rotation both covered.",
  "Hip flexors": "Stretched and warmed up, never loaded directly. Running and strides train them at speed; a loaded knee drive is the missing strength move.",
  Glutes: "Hip thrust, squat, deadlift, single-leg work. Covered many times over.",
  "Glute med": "Lateral lunges, Cossack, step-downs, balance work. Ski control is well covered.",
  Adductors: "Copenhagen plank plus lateral work. Groin strength is a real slot, not an afterthought.",
  Quads: "Front squat, Bulgarian, step-downs, split squats, knee block. The most-trained group in the program.",
  Hamstrings: "Both jobs covered: hinge (single-leg RDL, deadlift) and knee flexion (Nordic).",
  Calves: "Straight-knee raises three days a week. That grows the soleus too; the bent-knee version is a swap, not a requirement.",
  Tibialis: "Direct once a week plus rest-day work and ankle rocks. Light but present.",
  Cardio: "Two runs plus conditioning finishers. Aerobic base, tempo, and VO2 work all have a slot.",
};

const AUDIT_NOTES_V2: Record<string, string> = {
  ...AUDIT_NOTES,
  "Side delts": "Lateral raises in the Press and Deadlift finishers in Build weeks. Direct work now, not just pressing help.",
  Biceps: "Direct curls all three strength days: EZ-bar, incline, and hammer, plus rows and pull-ups.",
  Triceps: "Direct pushdown and overhead extension, plus bench, dips, incline, and overhead press.",
  "Forearms & grip": "Hammer curl, reverse wrist curl for the extensors, dead hang or farmer's carry, plus deadlift grip.",
  Calves: "Standing calf raise on Squat Day in Build, slow raises on Press and Deadlift Day. Straight-knee first; bent-knee is a swap.",
  Obliques: "Pallof press guaranteed on Press and Deadlift Day, plus side planks, chops, and Copenhagen. Anti-rotation is dosed, not left to rotation.",
};

function auditStatus(row: AuditRow): string {
  if (row.muscle === "Cardio") return "Covered";
  if (!row.programmedPrimary && row.fractionalSetsPerWeek < 2)
    return "No direct work";
  if (row.directDaysPerWeek === 0) return "Indirect / mobility only";
  if (row.directDaysPerWeek >= 2 || row.fractionalSetsPerWeek >= 5)
    return "Covered";
  return "Light";
}

function ExerciseCatalogSection({ programVersion }: { programVersion: ProgramVersion }) {
  const catalog = useQuery({
    queryKey: ["exercise-catalog"],
    queryFn: () => api.getExerciseCatalog({}),
  });
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState("All muscles");
  const [showList, setShowList] = useState(false);
  const data = catalog.data;
  const filtered = (data?.exercises ?? []).filter((e) => {
    const matchesMuscle =
      muscle === "All muscles" ||
      e.primaryMuscles.includes(muscle) ||
      e.secondaryMuscles.includes(muscle);
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.pattern.toLowerCase().includes(q) ||
      [...e.primaryMuscles, ...e.secondaryMuscles].some((m) =>
        m.toLowerCase().includes(q),
      );
    return matchesMuscle && matchesSearch;
  });
  const listVisible = showList || search.trim() !== "" || muscle !== "All muscles";

  return (
    <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
      <h2 className="font-display text-base font-bold text-[var(--text)]">
        Exercise List & Body-Part Audit
      </h2>
      {catalog.isPending ? (
        <p className="mt-2 text-sm text-[var(--dim)]">Loading the stored exercise list…</p>
      ) : catalog.error || !data || data.exerciseCount === 0 ? (
        <p className="mt-2 text-sm text-[var(--dim)]">
          The exercise list is being stored. Open the Program tab again in a moment.
        </p>
      ) : (
        <>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
            {data.exerciseCount} exercises stored in the local database,{" "}
            {data.occurrenceCount} places they occur across days, blocks,
            warm-ups, cool-downs, rest days, and swaps. Every exercise is
            tagged with the muscle groups it trains. The list is a template
            for every goal block, so it covers 12, 16, and 20-week blocks
            and every block after.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
            {programVersion === 2 ? (
              <>
                Verdict for an athletic body, Version 2: chest, back, front,
                side, and rear delts, biceps, triceps, forearms, core,
                glutes, quads, hamstrings, and calves are hit directly in
                Build weeks, most of them two or three days a week. Neck has
                no direct work, which the research does not call a gap for
                skiing, climbing, or running. Hip flexors, rotator cuff, and
                serratus get mobility and indirect work only. Upper traps
                are indirect only.
              </>
            ) : (
              <>
                Verdict for an athletic body, Version 1: the major groups
                (chest, back, shoulders front and rear, arms, core, glutes,
                quads, hamstrings, calves) are hit directly in Build weeks,
                most of them two or three days a week. The gaps are specific.
                Side delts and neck have no direct work. Hip flexors, rotator
                cuff, and serratus get mobility and indirect work only. Upper
                traps are indirect only.
              </>
            )}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
            How the numbers count: Build Weeks 5–7 averaged, past the
            Rebuild rebound. Programmed exercises only, main blocks, knee
            block, and finisher only. A set counts 1 for each prime mover
            and 0.5 for each secondary muscle. Overlapping compounds count
            for each prime mover, so leg and core totals read high. Compare
            days per week and fractional sets, not raw totals. Warm-ups,
            stretches, conditioning, and swaps are listed as contexts, not
            counted as sets.
          </p>
          <ul className="mt-3 divide-y divide-[var(--border)]">
            {data.audit.map((row) => {
              const status = auditStatus(row);
              return (
                <li key={row.muscle} className="py-2">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-[var(--text)]">
                    <span className="font-semibold">{row.muscle}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        status === "Covered"
                          ? "bg-[var(--done-soft)] text-[var(--done-dim)]"
                          : "bg-[var(--surface-alt)] text-[var(--accent-dim)]"
                      }`}
                    >
                      {status}
                    </span>
                    <span className="text-xs tabular-nums text-[var(--dim)]">
                      {row.muscle === "Cardio"
                        ? `${row.directDaysPerWeek} cardio / conditioning days a week`
                        : `${row.directDaysPerWeek} direct day${row.directDaysPerWeek === 1 ? "" : "s"} a week · ${row.directSetsPerWeek} direct sets · ${row.fractionalSetsPerWeek} fractional sets`}
                    </span>
                  </p>
                  <p className="mt-0.5 text-sm text-[var(--dim)]">
                    {(programVersion === 2 ? AUDIT_NOTES_V2 : AUDIT_NOTES)[row.muscle] ?? ""}
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
            Checked against the science and other published plans. Major
            muscle groups at least twice a week is the ACSM threshold, and
            fractional set counting is the dose model that best fit 67
            studies. Published 3-day full-body plans are mostly squat,
            hinge, push, pull, carry, and core, with no direct arm, calf,
            tibialis, adductor, or rear-delt work. This program already
            covers more than those plans. The gaps above are the extras
            they also leave out.
          </p>
          <p className="mt-1 text-xs text-[var(--dim)]">
            Sources:{" "}
            {[
              ["ACSM resistance training guidelines", "https://acsm.org/resistance-training-guidelines-update-2026/"],
              ["Pelland et al. 2025, dose response", "https://www.fisiologiadelejercicio.com/wp-content/uploads/2025/12/The-Resistance-Training-Dose-Response.pdf"],
              ["3-day full-body plan, compared", "https://theworkoutmag.com/programs/3-day-full-body-strength-routine-program"],
              ["Sports training plan, compared", "https://wellnessdoctorrx.com/sports-training-gym-workout-for-beginners-plan/"],
              ["Side delts and pressing", "https://theworkoutmag.com/training/shoulder-press-side-delt-activation-muscles"],
              ["Hip flexor strength", "https://www.ahumanweb.com/training/how-to-strengthen-your-hip-flexors"],
              ["Standing vs seated calf raises", "https://fitchef.com/shorts/do-standing-and-seated-calf-raises-build-different-calf-muscles/"],
              ["Neck training evidence", "https://pmc.ncbi.nlm.nih.gov/articles/PMC7838928/"],
            ].map(([label, url], i) => (
              <span key={url}>
                {i > 0 ? " · " : ""}
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[var(--accent-dim)] underline"
                >
                  {label} ↗
                </a>
              </span>
            ))}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="catalog-search">
              Search exercises
            </label>
            <input
              id="catalog-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exercises or muscles"
              className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)]"
            />
            <label className="sr-only" htmlFor="catalog-muscle">
              Filter by muscle group
            </label>
            <select
              id="catalog-muscle"
              value={muscle}
              onChange={(e) => setMuscle(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-2 text-sm text-[var(--text)]"
            >
              <option>All muscles</option>
              {MUSCLES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <button
              type="button"
              aria-expanded={listVisible}
              onClick={() => setShowList((v) => !v)}
              className="rounded-full border border-[var(--border)] px-4 py-2 font-display text-sm font-bold text-[var(--text)]"
            >
              {listVisible ? "Hide list" : `Show all ${data.exerciseCount} exercises`}
            </button>
          </div>
          {listVisible && (
            <>
              <p className="mt-2 text-xs font-bold text-[var(--dim)]">
                {filtered.length} exercise{filtered.length === 1 ? "" : "s"}
                {muscle !== "All muscles" ? ` training ${muscle}` : ""}
              </p>
              <ul className="mt-1 divide-y divide-[var(--border)]">
                {filtered.map((e) => (
                  <li key={e.normalizedName} className="py-2">
                    <p className="text-sm text-[var(--text)]">
                      <span className="font-semibold">{e.name}</span>
                      {e.alternativeOnly && (
                        <span className="ml-2 rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[11px] font-bold text-[var(--dim)]">
                          Swap only
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">
                      {e.pattern} · Primary: {e.primaryMuscles.join(", ") || "none"}
                      {e.secondaryMuscles.length > 0
                        ? ` · Secondary: ${e.secondaryMuscles.join(", ")}`
                        : ""}
                      {e.contexts.length > 0
                        ? ` · In: ${e.contexts.join(", ")}`
                        : ""}
                      {e.dayTitles.length > 0
                        ? ` · Days: ${e.dayTitles.join(", ")}`
                        : ""}
                      {e.alternativeOnly && e.alternativeFor.length > 0
                        ? ` · Swap for: ${e.alternativeFor.join(", ")}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}

function ProgramView({
  startDate,
  blockLength,
  programVersion,
  profile = null,
  routine = null,
  onRedoSetup,
}: {
  startDate: string;
  blockLength: BlockLength;
  programVersion: ProgramVersion;
  profile?: Profile | null;
  routine?: Routine | null;
  onRedoSetup?: () => void;
}) {
  const queryClient = useQueryClient();
  const [draftStart, setDraftStart] = useState(startDate);
  useEffect(() => setDraftStart(startDate), [startDate]);
  const setStart = useMutation({
    // Weeks run Sunday to Saturday: a picked date snaps to its Sunday.
    mutationFn: async (d: string) =>
      await api.setStartDate({ startDate: toKey(weekStartOf(parseKey(d))) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["state"] }),
  });
  const week1 = applyRoutine(
    getWeekPlan(1, 1, blockLength, programVersion),
    routine,
  );
  const setVersion = useMutation({
    mutationFn: async (v: ProgramVersion) =>
      await api.setProgramVersion({ programVersion: v }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      queryClient.invalidateQueries({ queryKey: ["exercise-catalog"] });
    },
  });
  const setBlock = useMutation({
    mutationFn: async (n: BlockLength) => await api.setBlockLength({ blockLength: n }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["state"] }),
  });
  const [confirmClearRoutine, setConfirmClearRoutine] = useState(false);
  const clearRoutine = useMutation({
    mutationFn: async () => await api.clearPersonalRoutine({}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      setConfirmClearRoutine(false);
    },
  });
  const personalised = !!profile && !profile.legacy;
  const schedule = profile?.schedule ?? [...LEGACY_SCHEDULE];
  const milestones =
    personalised && profile
      ? personalMilestones(profile, blockLength)
      : goalMilestones(blockLength);

  return (
    <div>
      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Your Setup
        </h2>
        {personalised && profile ? (
          <>
            <dl className="mt-2 space-y-1.5 text-sm leading-relaxed text-[var(--text)]">
              {profile.displayName && (
                <div>
                  <dt className="inline font-bold">Name: </dt>
                  <dd className="inline">{profile.displayName}</dd>
                </div>
              )}
              <div>
                <dt className="inline font-bold">Goals: </dt>
                <dd className="inline">
                  {[...goalLabels(profile), profile.goalNote]
                    .filter(Boolean)
                    .join(" · ") || "Not set"}
                </dd>
              </div>
              <div>
                <dt className="inline font-bold">Training around: </dt>
                <dd className="inline">
                  {profile.issues.some((i) => i !== "none")
                    ? [...issueLabels(profile), profile.issueNote]
                        .filter(Boolean)
                        .join(" · ")
                    : "Nothing flagged"}
                </dd>
              </div>
              <div>
                <dt className="inline font-bold">Training days: </dt>
                <dd className="inline">
                  {profile.trainingDays
                    .map((d) => WEEKDAYS[d]?.slice(0, 3) ?? "")
                    .join(", ")}
                </dd>
              </div>
              <div>
                <dt className="inline font-bold">Experience: </dt>
                <dd className="inline">
                  {labelFor(EXPERIENCE_LEVELS, profile.experience)}
                </dd>
              </div>
              <div>
                <dt className="inline font-bold">Music: </dt>
                <dd className="inline">
                  {[
                    ...musicLabels(profile),
                    profile.musicNote,
                    profile.playlistUrl ? "your own playlist" : "",
                  ]
                    .filter(Boolean)
                    .join(" · ") || "No music picks"}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-sm text-[var(--dim)]">
              Redoing setup changes which session sits on each weekday and your
              music picks. Logged sessions stay as logged.
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
            This tracker was set up before personal setup existed, so your
            current program, schedule, and music are unchanged. Answer a few
            questions — goals, issues, training days, experience, music — and
            the week tailors itself to you instead.
          </p>
        )}
        {onRedoSetup && (
          <button
            type="button"
            onClick={onRedoSetup}
            className="mt-3 rounded-full bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-ink)]"
          >
            {personalised ? "Redo setup" : "Set up my preferences"}
          </button>
        )}
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Your Routine
        </h2>
        {routine ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
              <span className="font-bold">{routine.name}</span>
              {routine.rationale ? ` — ${routine.rationale}` : ""}
            </p>
            <ul className="mt-2 divide-y divide-[var(--border)]">
              {[0, 1, 2, 3, 4].map((t) => {
                const daySlots = routine.slots.filter(
                  (x) => x.templateIndex === t,
                );
                if (daySlots.length === 0) return null;
                return (
                  <li key={t} className="py-2 text-sm text-[var(--text)]">
                    <span className="font-semibold">
                      {daySlots[0]?.dayTitle || TEMPLATE_TITLES[t]}
                    </span>{" "}
                    <span className="text-[var(--dim)]">
                      · {daySlots.length} exercises
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-sm text-[var(--dim)]">
              Built for you from the exercise database and the research in
              docs/research/ in the repo. Ask Muse to adjust it any time —
              a goal changes, an issue flares, a lift stalls.
            </p>
            {confirmClearRoutine ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={clearRoutine.isPending}
                  onClick={() => clearRoutine.mutate()}
                  className="rounded-full bg-[var(--danger)] px-4 py-2.5 font-display text-sm font-bold text-white disabled:opacity-50"
                >
                  {clearRoutine.isPending ? "Removing…" : "Yes, back to defaults"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearRoutine(false)}
                  className="rounded-full border border-[var(--border)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
                >
                  Keep my routine
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearRoutine(true)}
                className="mt-3 rounded-full border border-[var(--border)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]"
              >
                Back to base defaults
              </button>
            )}
            {clearRoutine.isError && (
              <p className="mt-2 text-sm text-[var(--danger)]" role="alert">
                Could not remove the routine. Try again in a moment.
              </p>
            )}
          </>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
            You are on the base default sessions. The repo ships the exercise
            database, the full research (docs/research/), and this base UI —
            your routine is built for you, not shipped hard-coded. Ask Muse
            to build it from the database for your goals and issues, and it
            replaces the defaults day by day.
          </p>
        )}
      </section>
      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Program Version
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
          The program is versioned. Version 2 applies the comprehensive
          full-body research to the workouts. Version 1 is the previous day
          design, kept whole. Switch any time: logged sessions, set logs,
          checklists, swaps, and adhoc entries do not change.
        </p>
        <div className="mt-3 flex flex-col gap-2" role="group" aria-label="Program version">
          {PROGRAM_VERSIONS.map((v) => (
            <button
              key={v.version}
              type="button"
              aria-pressed={programVersion === v.version}
              disabled={setVersion.isPending}
              onClick={() => setVersion.mutate(v.version)}
              className={`rounded-xl px-4 py-3 text-left disabled:opacity-50 ${
                programVersion === v.version
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--border)] text-[var(--text)]"
              }`}
            >
              <span className="font-display text-sm font-bold">
                {v.label}
                {programVersion === v.version ? " · Current" : ""}
              </span>
              <span
                className={`mt-0.5 block text-sm ${
                  programVersion === v.version ? "" : "text-[var(--dim)]"
                }`}
              >
                {v.detail}
              </span>
            </button>
          ))}
        </div>
        {setVersion.isError && (
          <p className="mt-2 text-sm text-[var(--danger)]">
            Could not switch versions. Try again in a moment.
          </p>
        )}
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Goal Blocks, No End Date
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
          Training runs in goal blocks, then the next block starts. A block
          can be 12, 16, or 20 weeks depending on the goal. Week{" "}
          {blockLength} is a taper into the next block, not a finish line.
          Later blocks open at Base volume with heavier loads. Only the
          first block opens with Rebuild, the rebound after a break.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Goal block length">
          <span className="text-sm font-semibold text-[var(--text)]">Block length</span>
          {([12, 16, 20] as BlockLength[]).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={blockLength === n}
              disabled={setBlock.isPending}
              onClick={() => setBlock.mutate(n)}
              className={`rounded-full px-4 py-2 font-display text-sm font-bold disabled:opacity-50 ${
                blockLength === n
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--border)] text-[var(--text)]"
              }`}
            >
              {n} weeks
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-[var(--dim)]">
          Changing the length moves the peak, test, and taper weeks inside
          every block.
          {personalised
            ? " Your milestones below follow your own goals."
            : " Ski readiness stays first in this block either way."}
        </p>
        {[1, 5, blockLength - 2].map((w) => {
          const phase = phaseForWeek(w, 1, blockLength);
          return (
            <div key={phase.name} className="mt-3">
              <p className="font-semibold text-[var(--text)]">
                {phase.name} <span className="font-normal text-[var(--dim)]">· {phase.weeks}</span>
              </p>
              <p className="text-sm text-[var(--dim)]">
                {personalised && profile
                  ? personalPhaseGuidance(phase.name, profile)
                  : phase.guidance}
              </p>
            </div>
          );
        })}
        <h3 className="mt-4 font-display text-sm font-bold text-[var(--text)]">
          Milestones, in order
        </h3>
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {milestones.map((m) => (
            <li key={m.title} className="py-2">
              <p className="text-sm text-[var(--text)]">
                <span className="font-semibold">{m.title}</span>{" "}
                <span className="text-[var(--dim)]">· {m.when}</span>
              </p>
              <p className="mt-0.5 text-sm text-[var(--dim)]">{m.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <ExerciseCatalogSection programVersion={programVersion} />

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Weekly Template
        </h2>
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {WEEKDAYS.map((day, weekday) => {
            const template = schedule[weekday] ?? 5;
            const plan = template <= 4 ? week1[template] : undefined;
            return (
              <li key={day} className="py-2">
                <p className="font-semibold text-[var(--text)]">
                  {day.slice(0, 3)}: {plan ? plan.title : "Rest — Mobility & Recovery"}
                </p>
                <p className="text-sm text-[var(--dim)]">
                  {plan
                    ? plan.focus
                    : `Optional. ${REST_DAY_NOTE} There's a short sheet for rest days: a mobility flow with hamstring, back, and knee work folded in.`}
                </p>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-sm text-[var(--dim)]">
          Weeks run Sunday to Saturday
          {personalised && profile
            ? `: ${profile.trainingDays.length} training days on the days you chose, rest on the others.`
            : ": five training days, two rest days."}{" "}
          Drag a day in the This week card or the Week view to move it —
          the day it trades with takes its place, rest days included.
        </p>
        <p className="mt-2 text-sm text-[var(--dim)]">
          Big supersets: 3–4 rounds, 90 sec rest. Smaller blocks: 3 rounds,
          60 sec rest. Finishers carry direct arm work plus core on
          strength days. Barbell staples never swap.
          Everything else has a swap one tap away.
        </p>
        <p className="mt-2 text-sm text-[var(--dim)]">
          About 90 minutes a day. Hard work first, stretches last. Running
          long? Trim conditioning, never the heavy lifts.
        </p>
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Why This Program Is Built This Way
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
          Built on NSCA and ACSM guidance, checked against research in
          November and December 2026. Each point names its source and keeps
          its caveats. The full research reports — full-body plan
          comparisons, volume science, ski strength and dryland, workout
          psychology, HCI/UX, exercise videos, and more — live in
          docs/research/ in the repo, for you and your Muse to build from.
        </p>
        {SCIENCE_BASIS.map((p) => (
          <div key={p.title} className="mt-4">
            <h3 className="font-semibold text-[var(--text)]">{p.title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--text)]">{p.body}</p>
            <p className="mt-1 text-xs text-[var(--dim)]">
              Sources:{" "}
              {p.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 ? " · " : ""}
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[var(--accent-dim)] underline"
                  >
                    {s.label} ↗
                  </a>
                </span>
              ))}
            </p>
          </div>
        ))}
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          What Helps: Every Workout, Checked
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
          Every workout type from the November 2026 research sweep. Each has
          an evidence tier, a dose, and where it sits in your week.{" "}
          <strong>A</strong> = meta-analysis or RCT. <strong>B</strong> =
          smaller trials or strong mechanism. <strong>C</strong> = coaching
          or EMG consensus.
        </p>
        {HELP_LIST.map((g) => (
          <div key={g.title} className="mt-5">
            <h3 className="font-display text-sm font-bold text-[var(--text)]">
              {g.title}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{g.intro}</p>
            <ul className="mt-2 divide-y divide-[var(--border)]">
              {g.items.map((it) => (
                <li key={it.name} className="py-2">
                  <p className="text-sm text-[var(--text)]">
                    <span className="font-semibold">{it.name}</span>{" "}
                    <span className="ml-1 rounded-full border border-[var(--border)] bg-[var(--surface-alt)] px-2 py-0.5 align-middle text-xs font-bold text-[var(--accent-dim)]">
                      {it.tier}
                    </span>
                  </p>
                  <p className="mt-0.5 text-sm text-[var(--dim)]">Helps: {it.helps}</p>
                  <p className="mt-0.5 text-sm text-[var(--dim)]">Dose: {it.dose}</p>
                  <p className="mt-0.5 text-sm text-[var(--dim)]">
                    In your week: {it.where}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-[var(--dim)]">
              Sources:{" "}
              {g.sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 ? " · " : ""}
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[var(--accent-dim)] underline"
                  >
                    {s.label} ↗
                  </a>
                </span>
              ))}
            </p>
          </div>
        ))}
        <div className="mt-5">
          <h3 className="font-display text-sm font-bold text-[var(--text)]">
            Not now, and why
          </h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-[var(--text)]">
            {HELP_NOT_NOW.map((n) => (
              <li key={n.name}>
                <span className="font-semibold">{n.name}.</span> {n.why}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-5">
          <h3 className="font-display text-sm font-bold text-[var(--text)]">
            Read the caveats
          </h3>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-[var(--text)]">
            {HELP_CAVEATS.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Weekly Anchors & Upper Chest
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-[var(--text)]">
          <li>
            One barbell anchor per day: press Monday, squat Wednesday,
            deadlift Friday. All three run every week. Never two bench
            variations on one day. Anchors never swap.
          </li>
          <li>
            Dips and pull-ups are staples, both on Wednesday. Assistance
            comes from bands and cables, not machines.
          </li>
          <li>
            No machines by default. Barbells, dumbbells, kettlebells,
            cables, sleds, bodyweight.
          </li>
          <li>
            Upper chest twice a week, split across days. Cable fly and
            feet-elevated push-ups on Monday. Incline dumbbell press with
            dips on Wednesday. Bench at about 30°.
          </li>
          <li>
            Exercises and swaps carry a video. Tap Video on an exercise
            to watch it in the sheet.
          </li>
        </ul>
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Training Style: Athletic, Eastside-Inspired
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
          Borrowed from{" "}
          <a
            href="https://www.eastside-athletics.com/"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--accent-dim)] underline"
          >
            Eastside Athletics in Bellevue
          </a>
          . Train hard, move well, move often. That is why sled pushes,
          carries, swings, med-ball throws, and box jumps (always step
          down) sit next to the barbell work.
        </p>
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Variety & Mobility, Built In
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-[var(--text)]">
          <li>
            Every session opens with mobility. The drill sets rotate
            through three variants, week to week.
          </li>
          <li>
            Core and conditioning rotate weekly. The knee work sits in
            its own block right after Block A. Grip work sits in Wednesday's Block C:
            dead hangs, with easy hangboard holds in the swap list from
            Week 4. Tendon work has no block of its own. It lives in the
            holds, the calf-raise pauses, and the pogo hops.
          </li>
          <li>
            Every non-barbell exercise has 3–6 swaps. Runs can move to the
            bike, rower, elliptical, or incline walk.
          </li>
          <li>
            Tap "How to do it" on any exercise for form cues.
          </li>
        </ul>
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Hamstrings & Lower Back
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
          Hamstring strength at length and trunk endurance are trained
          together: hinges and Nordics for strength, short stretches to
          close.
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-[var(--text)]">
          <li>
            Stretches close every session, while you're warm, aimed at
            that day's exercises with the staple lift first — hamstrings
            and back on squat, deadlift and run days. The set rotates
            weekly. Comfortable pull only, never forced.
          </li>
          <li>
            Four stretches, about five minutes, inside the same closing
            block every day — no separate section.
          </li>
          <li>
            Hinges do the strengthening: RDLs Friday, single-leg RDLs
            Wednesday. Back flat, load in the hamstrings. Stop when your
            hips stop moving back. Back rounding or aching? Shorter range,
            lighter load.
          </li>
          <li>
            Back pain with pain below the knee, numbness, leg weakness,
            bladder or bowel changes, a fall, fever, or unexplained weight
            loss: get checked promptly. Do not train through it.
          </li>
        </ul>
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Rules That Make It Long-Term
        </h2>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-[var(--text)]">
          {programRulesFor(programVersion).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Designed to Keep You Going
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
          Built on the HCI and psychology research, not streak mechanics.
          Autonomy, competence, connection. Guilt and pressure predict
          dropout.
        </p>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-[var(--text)]">
          <li>
            <strong>The week is the unit, never the day.</strong> A full week
            is 3 of 5 sessions. No daily streak exists here. The soft streak
            counts weeks with 3+ sessions. A lighter week pauses it. It
            never resets. Showing a streak as broken demotivates on its own
            (Silverman &amp; Barasch, 2023). One missed day did not disturb
            habit formation (Lally et al., 2010).
          </li>
          <li>
            <strong>Fewer sections, fewer chances to quit.</strong> No knee
            or hamstring sections. No group labels. Knee moves sit inside
            the main blocks. Day-targeted stretches sit in the closing block.
            Work framed as an optional extra gets skipped, so nothing here
            is framed that way. Every prehab item offers Swap, never a way
            to drop it.
          </li>
          <li>
            <strong>The full session is the default.</strong> Short and
            low-impact versions sit behind a small link at the bottom of
            the sheet. Both count in full. Rebuild weeks (1–3) are the one
            exception: the sheet opens on the Short version while the
            base comes back, with the full session one tap away.
          </li>
          <li>
            <strong>Return bests, not old ghosts.</strong> The Return best
            is the number that can move this week. The All-time best sits
            in grey, as history. Feedback is specific: “New return best:
            145 lb, up from 135 lb”. No badges. No points.
          </li>
          <li>
            <strong>Progress you can see.</strong> Last session's numbers sit
            on every set row. The session bar fills as you go. Bars only ever
            fill; a quiet day leaves a gap, it never empties anything.
          </li>
          <li>
            <strong>Your call, always.</strong> Swap any non-anchor exercise,
            move days around, or skip without penalty. Nothing nags.
          </li>
          <li>
            <strong>Warm light by default.</strong> Light mode reads better
            at small sizes. Dark mode is one tap away in the header.
          </li>
        </ul>
        <p className="mt-2 text-xs text-[var(--dim)]">
          Sources:{" "}
          <a
            href="https://selfdeterminationtheory.org/SDT/documents/2000_RyanDeci_SDT.pdf"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--accent-dim)] underline"
          >
            Ryan &amp; Deci, self-determination theory ↗
          </a>{" "}
          ·{" "}
          <a
            href="https://www.bps.org.uk/research-digest/how-form-habit"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--accent-dim)] underline"
          >
            Lally et al., habit formation ↗
          </a>{" "}
          ·{" "}
          <a
            href="https://lerner.udel.edu/seeing-opportunity/lerner-professor-researches-how-streaks-motivate-us/"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--accent-dim)] underline"
          >
            Silverman &amp; Barasch, streaks on/off track ↗
          </a>{" "}
          ·{" "}
          <a
            href="https://business.columbia.edu/faculty/research/goal-gradient-hypothesis-resurrected-purchase-acceleration-illusionary-goal"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--accent-dim)] underline"
          >
            Kivetz et al., goal-gradient ↗
          </a>{" "}
          ·{" "}
          <a
            href="https://www.nngroup.com/articles/dark-mode/"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--accent-dim)] underline"
          >
            NN/g, dark mode vs light mode ↗
          </a>{" "}
          ·{" "}
          <a
            href="https://www.nngroup.com/articles/ten-usability-heuristics/"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--accent-dim)] underline"
          >
            Nielsen's usability heuristics ↗
          </a>
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">
          Program Start
        </h2>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Week 1 starts on a Sunday. Weeks run Sunday to Saturday; phases and run distances are counted from here. Picking another day snaps to that week's Sunday.
        </p>
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="start-date" className="sr-only">
            Program start date
          </label>
          <input
            id="start-date"
            {...FIELDS.setStartDate.startDate}
            type="date"
            value={draftStart}
            onChange={(e) => setDraftStart(e.target.value)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-2 text-sm text-[var(--text)]"
          />
          <button
            type="button"
            disabled={!draftStart || toKey(weekStartOf(parseKey(draftStart))) === startDate}
            onClick={() => setStart.mutate(draftStart)}
            className="rounded-full bg-[var(--accent)] px-4 py-2 font-display text-sm font-bold text-[var(--accent-ink)] disabled:opacity-40"
          >
            Save
          </button>
        </div>
        {setStart.isSuccess && draftStart === startDate && (
          <p className="mt-2 text-sm text-[var(--accent-dim)]">Start date saved.</p>
        )}
      </section>
    </div>
  );
}

// ---------- this week (weekly, not daily, success) ----------

function WeekProgressCard({
  weekStart,
  weekDays,
  sessions,
  selectedKey,
  assignments,
  startDate,
  blockLength,
  onPick,
  schedule = LEGACY_SCHEDULE,
  routine = null,
}: {
  weekStart: Date;
  // All seven days of the Sun–Sat week, Sunday first and Saturday last:
  // the five training days wherever swaps have placed them, plus the
  // two rest days, labelled Rest — never hidden, so a session can be
  // dragged onto a rest day and the rest day takes its place. Tapping
  // a slot opens that day below; dragging a slot onto another swaps
  // the two days (same exchange as the Week view).
  weekDays: {
    key: string;
    d: Date;
    assigned: number;
    dayPlan: DayPlan;
    kind: "Strength" | "Run" | "Rest";
  }[];
  sessions: Session[];
  selectedKey: string;
  assignments: AssignmentMap;
  startDate: string;
  blockLength: BlockLength;
  onPick: (key: string) => void;
  schedule?: readonly number[];
  routine?: Routine | null;
}) {
  const today = todayKey();
  const slots = weekDays.map((s) => ({
    ...s,
    done: sessions.find((x) => x.date === s.key)?.status === "completed",
    isToday: s.key === today,
    isSelected: s.key === selectedKey,
  }));
  const trainingSlots = slots.filter((s) => s.kind !== "Rest");
  const total = trainingSlots.length;
  const doneCount = trainingSlots.filter((s) => s.done).length;
  const isCurrentWeek = slots.some((s) => s.isToday) || toKey(weekStart) === toKey(weekStartOf(new Date()));
  const nextUp = trainingSlots.find((s) => !s.done && s.key >= today) ?? trainingSlots.find((s) => !s.done);
  const lastCompleted = [...sessions]
    .filter((s) => s.status === "completed")
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  const gapDays = lastCompleted
    ? Math.round((parseKey(today).getTime() - parseKey(lastCompleted.date).getTime()) / 86400000)
    : null;
  const welcomeBack =
    isCurrentWeek && doneCount === 0 && gapDays !== null && gapDays >= 4;

  // Moving days from this card: drag a slot onto another day, or tap
  // Move and then tap a day and its target. Both run the shared
  // exchange (useDaySwap), warning included.
  const [moveMode, setMoveMode] = useState(false);
  const [sourceKey, setSourceKey] = useState<string | null>(null);
  const { attemptSwap, pending, swapError, isSwapping, confirmPending, cancelPending } =
    useDaySwap(assignments, startDate, blockLength, () => setSourceKey(null), schedule, routine);
  const sourceSlot = slots.find((s) => s.key === sourceKey);

  const slotRefs = useRef(new Map<string, HTMLButtonElement>());
  const dragRef = useRef<{
    pointerId: number;
    key: string;
    startX: number;
    startY: number;
    active: boolean;
    overKey: string | null;
  } | null>(null);
  const suppressSlotClick = useRef(false);
  const [drag, setDrag] = useState<{
    key: string;
    title: string;
    x: number;
    y: number;
    overKey: string | null;
  } | null>(null);

  function slotKeyAtPoint(clientX: number, clientY: number): string | null {
    for (const [key, el] of slotRefs.current) {
      const r = el.getBoundingClientRect();
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top - 10 && clientY <= r.bottom + 10) {
        return key;
      }
    }
    return null;
  }

  function onSlotPointerDown(
    e: ReactPointerEvent<HTMLButtonElement>,
    s: (typeof slots)[number],
  ) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (pending || isSwapping) return;
    dragRef.current = {
      pointerId: e.pointerId,
      key: s.key,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      overKey: null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onSlotPointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const st = dragRef.current;
    if (!st || e.pointerId !== st.pointerId) return;
    if (!st.active) {
      if (Math.hypot(e.clientX - st.startX, e.clientY - st.startY) < 9) return;
      st.active = true;
      st.overKey = st.key;
      setSourceKey(null); // the drag supersedes any tap-picked source
      const s = slots.find((x) => x.key === st.key);
      setDrag({
        key: st.key,
        title: s?.dayPlan.title ?? "Session",
        x: e.clientX,
        y: e.clientY,
        overKey: st.key,
      });
      return;
    }
    st.overKey = slotKeyAtPoint(e.clientX, e.clientY);
    const overKey = st.overKey;
    setDrag((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY, overKey } : prev));
  }

  function endSlotDrag(e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) {
    const st = dragRef.current;
    if (!st || e.pointerId !== st.pointerId) return;
    dragRef.current = null;
    if (!st.active) return; // a plain tap: the click handler decides
    suppressSlotClick.current = true; // the click after a drag must not open the day
    setDrag(null);
    if (!cancelled && st.overKey && st.overKey !== st.key) {
      attemptSwap(st.key, st.overKey);
    }
  }

  function onSlotClick(s: (typeof slots)[number]) {
    if (suppressSlotClick.current) {
      suppressSlotClick.current = false;
      return;
    }
    if (!moveMode) {
      onPick(s.key);
      return;
    }
    if (!sourceKey) {
      setSourceKey(s.key);
    } else if (sourceKey === s.key) {
      setSourceKey(null);
    } else {
      attemptSwap(sourceKey, s.key);
    }
  }

  // The soft streak: weeks with 3+ sessions in a row, counted from today —
  // never days. The current week joins the run once it reaches 3;
  // otherwise the run is measured through last week. One lighter week is
  // a recovery week: the count pauses there and resumes behind it — it
  // does not reset. Two lighter weeks in a row end the run, and the
  // rolling total below keeps counting regardless.
  const countWeekOf = (weekStartDate: Date) => {
    const start = weekStartDate.getTime();
    return sessions.filter((s) => {
      if (s.status !== "completed") return false;
      const t = parseKey(s.date).getTime();
      return t >= start && t < start + 7 * 86400000;
    }).length;
  };
  const softStreak = useMemo(() => {
    const thisWeekStart = weekStartOf(new Date());
    let cursor =
      countWeekOf(thisWeekStart) >= 3 ? thisWeekStart : addDays(thisWeekStart, -7);
    let streak = 0;
    let recoveryUsed = false;
    for (let i = 0; i < 52; i++) {
      if (countWeekOf(cursor) >= 3) {
        streak += 1;
      } else if (!recoveryUsed) {
        recoveryUsed = true; // recovery week — pause, don't reset
      } else {
        break;
      }
      cursor = addDays(cursor, -7);
    }
    return streak;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions]);

  // Rolling 4-week total: sessions in this week and the three before it.
  // It only ever adds up — a quiet week never subtracts from it.
  const rolling4 = useMemo(() => {
    const thisWeekStart = weekStartOf(new Date());
    return [0, 1, 2, 3].reduce(
      (acc, back) => acc + countWeekOf(addDays(thisWeekStart, -7 * back)),
      0,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessions]);

  // Neutral miss script (shown at the moment it matters, in this card):
  // the most recent planned training day this week with nothing logged.
  const missedSlot = isCurrentWeek
    ? [...trainingSlots]
        .filter((s) => s.key < today && !sessions.find((x) => x.date === s.key))
        .pop()
    : undefined;

  return (
    <section
      aria-label="This week's progress"
      className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-bold text-[var(--text)]">This week</h2>
        <p className="font-display text-xl font-extrabold tabular-nums text-[var(--text)]">
          {doneCount} <span className="text-sm font-bold text-[var(--dim)]">of {total} sessions</span>
        </p>
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-[var(--dim)]">
          {moveMode
            ? sourceSlot
              ? `${weekdayLong(sourceSlot.key).slice(0, 3)} · ${sourceSlot.dayPlan.title} → tap target day`
              : "Tap a day, then tap where it should go"
            : "Drag a day to swap · tap to open"}
        </p>
        <button
          type="button"
          onClick={() => {
            setMoveMode(!moveMode);
            setSourceKey(null);
          }}
          aria-pressed={moveMode}
          aria-label={moveMode ? "Done moving days" : "Move days in this week"}
          className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            moveMode
              ? "bg-[var(--accent)] text-[var(--accent-ink)]"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--accent-dim)]"
          }`}
        >
          <SwapIcon /> {moveMode ? "Done" : "Move"}
        </button>
      </div>
      {pending && (
        <div className="mt-3">
          <SwapWarning
            warning={pending.warning}
            isSwapping={isSwapping}
            onConfirm={confirmPending}
            onCancel={() => {
              cancelPending();
              setSourceKey(null);
            }}
          />
        </div>
      )}
      {swapError && <p className="mt-3 rounded-xl border border-[var(--danger)] px-3 py-2 text-sm text-[var(--danger)]">{swapError}</p>}
      <div
        className="mt-3 grid grid-cols-7 gap-1.5"
        role="group"
        aria-label="Days this week, Sunday to Saturday"
      >
        {slots.map((s, i) => {
          // The date rides under the weekday so other days are
          // identifiable at a glance. Where the week crosses a month
          // boundary, both sides of the change carry the short month
          // (Nov 29 → Dec 1); the rest of the week is number-only.
          const prev = slots[i - 1];
          const next = slots[i + 1];
          const showMonth =
            (prev !== undefined && prev.d.getMonth() !== s.d.getMonth()) ||
            (next !== undefined && next.d.getMonth() !== s.d.getMonth());
          const isRest = s.kind === "Rest";
          const isSource = sourceKey === s.key;
          const isDragSource = drag?.key === s.key;
          const isDropTarget = !!drag && drag.overKey === s.key && !isDragSource;
          return (
          <button
            key={s.key}
            ref={(el) => {
              if (el) slotRefs.current.set(s.key, el);
              else slotRefs.current.delete(s.key);
            }}
            type="button"
            onClick={() => onSlotClick(s)}
            onPointerDown={(e) => onSlotPointerDown(e, s)}
            onPointerMove={onSlotPointerMove}
            onPointerUp={(e) => endSlotDrag(e, false)}
            onPointerCancel={(e) => endSlotDrag(e, true)}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
            aria-pressed={moveMode ? isSource : s.isSelected}
            aria-label={`${s.d.toLocaleDateString("en-US", { weekday: "long" })}, ${fmtShort(s.key)} — ${s.dayPlan.title}, ${isRest ? "rest day" : s.kind}${s.done ? ", done" : s.isToday ? ", today" : ", planned"}${s.isSelected ? ", showing below" : ""}${moveMode ? (isSource ? ", picked to move, tap a target day" : sourceKey ? ", tap to swap with the picked day" : ", tap to pick this day to move") : ", drag to swap with another day"}`}
            className={`flex min-h-[72px] touch-none flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1.5 text-center select-none ${
              s.done
                ? "bg-[var(--done)] text-[var(--done-ink)]"
                : isSource || isDropTarget
                  ? "border-2 border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]"
                  : s.isToday
                    ? "border-2 border-[var(--accent)] bg-[var(--surface)] text-[var(--text)]"
                    : isRest
                      ? "border border-dashed border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"
                      : "border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)]"
            } ${s.isSelected && !isSource ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--surface)]" : ""} ${isDragSource ? "opacity-50" : ""}}`}
          >
            <span className={`text-[10px] font-bold uppercase tracking-wide ${s.done ? "" : "text-[var(--dim)]"}`}>
              {s.d.toLocaleDateString("en-US", { weekday: "short" })}
            </span>
            <span
              aria-hidden="true"
              className={`font-display leading-none font-extrabold tabular-nums ${showMonth ? "text-[9px] whitespace-nowrap" : "text-[13px]"}`}
            >
              {showMonth
                ? `${s.d.toLocaleDateString("en-US", { month: "short" })} ${s.d.getDate()}`
                : s.d.getDate()}
            </span>
            <span
              aria-hidden="true"
              className="leading-none"
              style={s.done ? undefined : { color: isRest ? "var(--dim)" : s.kind === "Strength" ? "var(--accent)" : "var(--run)" }}
            >
              {isRest ? <MoonSmallIcon size={16} /> : s.kind === "Strength" ? <DumbbellIcon size={17} /> : <RunIcon size={17} />}
            </span>
            {isRest ? (
              <span aria-hidden="true" className="flex h-3.5 items-center justify-center text-[9px] font-extrabold tracking-wide uppercase">
                Rest
              </span>
            ) : (
              <span aria-hidden="true" className="flex h-3.5 items-center justify-center">
                {s.done ? (
                  <CheckIcon size={11} />
                ) : s.isToday ? (
                  <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                ) : (
                  <span className="h-2 w-2 rounded-full border-[1.5px] border-[var(--dim)] opacity-60" />
                )}
              </span>
            )}
          </button>
          );
        })}
      </div>
      {drag && (
        <>
          <p className="sr-only" role="status">
            {drag.overKey && drag.overKey !== drag.key
              ? `Release to swap ${drag.title} with ${weekdayLong(drag.overKey)}`
              : `Dragging ${drag.title} — move onto another day to swap`}
          </p>
          <div aria-hidden="true" className="pointer-events-none fixed z-50 flex items-center gap-2 rounded-full border-2 border-[var(--accent)] bg-[var(--surface)] py-2 pr-3.5 pl-3 shadow-lg" style={{ left: drag.x, top: drag.y, transform: "translate(-50%, -150%)" }}>
            <span className="text-[var(--accent)]"><SwapIcon /></span>
            <span className="text-[13px] font-bold whitespace-nowrap text-[var(--text)]">
              {weekdayLong(drag.key).slice(0, 3)} · {drag.title}
              {drag.overKey && drag.overKey !== drag.key && (
                <span className="font-semibold text-[var(--accent-dim)]"> → {weekdayLong(drag.overKey).slice(0, 3)}</span>
              )}
            </span>
          </div>
        </>
      )}
      <div
        className="mt-3 flex gap-1.5"
        role="img"
        aria-label={`${doneCount} of ${total} sessions completed this week`}
      >
        {trainingSlots.map((s) => (
          <span
            key={s.key}
            className="h-2.5 flex-1 rounded-full"
            style={{
              background: s.done
                ? s.kind === "Strength"
                  ? "var(--accent)"
                  : "var(--run)"
                : "var(--surface-alt)",
              boxShadow: s.done ? undefined : "inset 0 0 0 1px var(--border)",
            }}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {doneCount === total && total > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--done-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--done-dim)]">
            <CheckIcon size={11} /> Week complete
          </span>
        ) : isCurrentWeek && nextUp ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)]">
            <span style={{ color: nextUp.kind === "Strength" ? "var(--accent)" : "var(--run)" }}>
              {nextUp.kind === "Strength" ? <DumbbellIcon size={12} /> : <RunIcon size={12} />}
            </span>
            Next · {nextUp.dayPlan.title} ·{" "}
            {nextUp.d.toLocaleDateString("en-US", { weekday: "short" })}{" "}
            {fmtShort(nextUp.key)}
          </span>
        ) : null}
        {softStreak >= 2 && (
          <span
            className="inline-flex items-baseline gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)]"
            title="Weeks in a row with 3+ sessions. One lighter week is a recovery week: the count pauses, it doesn't reset."
          >
            <span className="font-display text-sm leading-none font-extrabold tabular-nums">
              {softStreak}
            </span>
            good weeks in a row
          </span>
        )}
        {rolling4 > 0 && (
          <span
            className="inline-flex items-baseline gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)]"
            title="Sessions in the last 4 weeks. It only adds up."
          >
            <span className="font-display text-sm leading-none font-extrabold tabular-nums">
              {rolling4}
            </span>
            sessions · last 4 weeks
          </span>
        )}
      </div>
      {welcomeBack && (
        <p className="mt-2 text-sm font-semibold text-[var(--text)]">
          Welcome back. A gap changes nothing.
        </p>
      )}
      {missedSlot && doneCount < total && (
        <p className="mt-2 flex items-center gap-2 rounded-xl bg-[var(--surface-alt)] px-3 py-2 text-sm text-[var(--text)]">
          <span
            aria-hidden="true"
            className="h-2 w-2 shrink-0 rounded-full border-2 border-[var(--dim)]"
          />
          <span>
            <b>
              {missedSlot.d.toLocaleDateString("en-US", { weekday: "long" })}
            </b>{" "}
            · no session logged. One miss doesn't change your total.
          </span>
        </p>
      )}
    </section>
  );
}
// ---------- zoom levels: week and program ----------
// The tracker is navigated by zoom, not by a calendar strip. Day is the
// default. One step back is the Week view (seven day cards, tap to open
// a day, swap days from here). One more step back is the Program view
// (the 12 weeks of the cycle). A day swap exchanges two days' sessions:
// nothing is dropped or duplicated, so no session is ever lost. The
// two days can be in the same week or in different weeks — a session
// that slips past Saturday rolls over by swapping with a day (often the
// rest day) in the next week, and a sore Monday can trade with a later
// day in its own week or beyond. Across the weeks involved the program
// still holds its 3 strength days per week; a single week can sit at 2
// or 4 while a session is rolled. The only warning is a pairing one:
// squat day and deadlift day are the two heavy lower days, and putting
// them back to back (including across a Saturday–Sunday boundary) is
// flagged before the swap goes through.

type AssignmentMap = Map<string, number>;

// The template a date runs: its swap row if one exists, otherwise
// the person's own schedule for that weekday (their chosen training
// days from setup; the standard Mon–Fri week for a legacy profile).
function assignedIndexFor(
  map: AssignmentMap,
  dateKey: string,
  schedule: readonly number[] = LEGACY_SCHEDULE,
): number {
  return map.get(dateKey) ?? schedule[parseKey(dateKey).getDay()] ?? dayIndexOf(parseKey(dateKey));
}

function defaultIndexFor(dateKey: string, schedule: readonly number[]): number {
  return schedule[parseKey(dateKey).getDay()] ?? dayIndexOf(parseKey(dateKey));
}

// A personalised routine day, built by the person's agent from the
// exercise database, replaces the base default template for that
// template index. Days the routine does not cover keep defaults.
function routineDayPlan(
  routine: Routine | null,
  templateIndex: number,
  base: DayPlan,
): DayPlan {
  if (!routine) return base;
  const slots = routine.slots
    .filter((x) => x.templateIndex === templateIndex)
    .sort((a, b) => a.position - b.position);
  if (slots.length === 0) return base;
  const blocks: Block[] = [];
  for (const slot of slots) {
    const item: Slot = {
      id: slot.slotId,
      name: slot.exerciseName,
      prescription: slot.prescription,
      ...(slot.note ? { note: slot.note } : {}),
      ...(slot.kind === "run" ? { kind: "run" as const } : {}),
      ...(slot.alternatives.length > 0
        ? { alternatives: slot.alternatives }
        : {}),
    };
    const existing = blocks.find((b) => b.id === slot.blockId);
    if (existing) {
      if (existing.kind === "superset") existing.slots.push(item);
      else existing.items.push(item);
    } else if (slot.blockKind === "checklist") {
      blocks.push({
        id: slot.blockId,
        title: slot.blockTitle,
        kind: "checklist",
        ...(slot.blockNote ? { note: slot.blockNote } : {}),
        items: [item],
      });
    } else {
      blocks.push({
        id: slot.blockId,
        title: slot.blockTitle,
        kind: "superset",
        rounds: slot.blockRounds,
        restNote: slot.blockNote,
        slots: [item],
      });
    }
  }
  const first = slots[0];
  return {
    dayIndex: templateIndex,
    short: base.short,
    title: first?.dayTitle || base.title,
    focus: first?.dayFocus || base.focus,
    blocks,
  };
}

function applyRoutine(
  weekPlan: DayPlan[],
  routine: Routine | null,
): DayPlan[] {
  if (!routine) return weekPlan;
  return weekPlan.map((plan) => routineDayPlan(routine, plan.dayIndex, plan));
}

function isStrengthTemplate(dayIndex: number): boolean {
  return dayIndex === 0 || dayIndex === 2 || dayIndex === 4;
}

function isHeavyLowerTemplate(dayIndex: number): boolean {
  return dayIndex === 2 || dayIndex === 4; // squat day, deadlift day
}

// The session title that runs on a date when it carries the given
// template day: the title comes from that date's own week plan, so a
// session rolled into next week takes next week's version of the day.
function planTitleFor(
  dateKey: string,
  templateIdx: number,
  startDate: string,
  blockLength: BlockLength = 12,
  routine: Routine | null = null,
): string {
  if (templateIdx > 4) return "Mobility & Recovery";
  const routineTitle = routine?.slots.find(
    (x) => x.templateIndex === templateIdx,
  )?.dayTitle;
  if (routineTitle) return routineTitle;
  const pos = positionFor(dateKey, startDate, blockLength);
  const wp = getWeekPlan(pos.week, pos.cycle, blockLength);
  return wp[templateIdx]?.title ?? "Workout";
}

// Adjacent pairs whose assigned template days are both heavy lower
// days (squat / deadlift back to back). Checks the Sun–Sat week plus
// the Saturday → next Sunday boundary, since cross-week swaps and
// rollovers can put the pair across it.
function heavyPairs(
  weekStart: Date,
  map: AssignmentMap,
  startDate: string,
  blockLength: BlockLength = 12,
  schedule: readonly number[] = LEGACY_SCHEDULE,
  routine: Routine | null = null,
): { aKey: string; bKey: string; aTitle: string; bTitle: string }[] {
  const pairs: { aKey: string; bKey: string; aTitle: string; bTitle: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const aKey = toKey(addDays(weekStart, i));
    const bKey = toKey(addDays(weekStart, i + 1));
    const aIdx = assignedIndexFor(map, aKey, schedule);
    const bIdx = assignedIndexFor(map, bKey, schedule);
    if (isHeavyLowerTemplate(aIdx) && isHeavyLowerTemplate(bIdx)) {
      pairs.push({
        aKey,
        bKey,
        aTitle: planTitleFor(aKey, aIdx, startDate, blockLength, routine),
        bTitle: planTitleFor(bKey, bIdx, startDate, blockLength, routine),
      });
    }
  }
  return pairs;
}

function weekdayLong(key: string): string {
  return parseKey(key).toLocaleDateString("en-US", { weekday: "long" });
}

// One shared day-exchange path for every surface that moves days: the
// Week view rows and the day view's "This week" card slots both call
// attemptSwap, so the swapDays action, the session retitling, and the
// squat/deadlift back-to-back warning behave identically in both.
function useDaySwap(
  assignments: AssignmentMap,
  startDate: string,
  blockLength: BlockLength,
  onSwapped?: () => void,
  schedule: readonly number[] = LEGACY_SCHEDULE,
  routine: Routine | null = null,
) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<{
    aKey: string;
    bKey: string;
    warning: string;
  } | null>(null);
  const [swapError, setSwapError] = useState<string | null>(null);

  const swap = useMutation({
    mutationFn: async (p: { dateA: string; dateB: string; titleA: string; titleB: string }) =>
      await api.swapDays(p),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      setPending(null);
      setSwapError(null);
      onSwapped?.();
    },
    onError: (e) => setSwapError(e instanceof Error ? e.message : "Swap failed. Try again."),
  });

  function doSwap(aKey: string, bKey: string) {
    // Titles are what each date will run after the exchange, taken
    // from each date's own week plan (a rolled session takes the
    // receiving week's version of the day).
    const aIdx = assignedIndexFor(assignments, aKey, schedule);
    const bIdx = assignedIndexFor(assignments, bKey, schedule);
    swap.mutate({
      dateA: aKey,
      dateB: bKey,
      titleA: planTitleFor(aKey, bIdx, startDate, blockLength, routine),
      titleB: planTitleFor(bKey, aIdx, startDate, blockLength, routine),
    });
  }

  // If the exchange would put squat and deadlift back to back in
  // either Sun–Sat week it touches (boundary included), it pauses on
  // the warning instead of saving.
  function attemptSwap(srcKey: string, targetKey: string) {
    if (srcKey === targetKey) return;
    const next = new Map(assignments);
    const srcIdx = assignedIndexFor(next, srcKey, schedule);
    const tgtIdx = assignedIndexFor(next, targetKey, schedule);
    next.set(srcKey, tgtIdx);
    next.set(targetKey, srcIdx);
    const seenPairs = new Set<string>();
    const pairs = [
      ...heavyPairs(weekStartOf(parseKey(srcKey)), next, startDate, blockLength, schedule, routine),
      ...heavyPairs(weekStartOf(parseKey(targetKey)), next, startDate, blockLength, schedule, routine),
    ].filter((p) => {
      const id = `${p.aKey}|${p.bKey}`;
      if (seenPairs.has(id)) return false;
      seenPairs.add(id);
      return true;
    });
    const p = pairs[0];
    if (p) {
      setPending({
        aKey: srcKey,
        bKey: targetKey,
        warning: `That puts ${p.aTitle} on ${weekdayLong(p.aKey)} and ${p.bTitle} on ${weekdayLong(p.bKey)}: two heavy lower days in a row, no day between. Hard on the legs with no recovery day.`,
      });
      return;
    }
    doSwap(srcKey, targetKey);
  }

  return {
    attemptSwap,
    pending,
    swapError,
    isSwapping: swap.isPending,
    confirmPending: () => {
      if (pending) doSwap(pending.aKey, pending.bKey);
    },
    cancelPending: () => setPending(null),
    setSwapError,
  };
}

function SwapWarning({
  warning,
  isSwapping,
  onConfirm,
  onCancel,
}: {
  warning: string;
  isSwapping: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="mb-3 rounded-2xl border-2 border-[var(--accent)] bg-[var(--surface)] p-3 shadow-sm">
      <p className="flex items-center gap-2 text-sm font-bold text-[var(--text)]"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">!</span> Back-to-back heavies</p>
      <p className="mt-1.5 text-[13px] leading-snug text-[var(--dim)]">{warning}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onConfirm} disabled={isSwapping} className="flex-1 rounded-full bg-[var(--accent)] px-4 py-2.5 font-display text-sm font-bold text-[var(--accent-ink)] disabled:opacity-50">Swap anyway</button>
        <button type="button" onClick={onCancel} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-display text-sm font-bold text-[var(--text)]">Cancel</button>
      </div>
    </div>
  );
}

// ---------- week stats ----------
// What the week added up to, from the logs the user already records.
// Done sets carry weight x reps for lifts. The run slots (tue-run,
// thu-run) carry distance in miles and time in minutes instead. A run
// slot swapped to a bike session keeps its run slot id, so bike
// distance is the distance logged under a bike name. Training time is
// derived, not estimated: a completed session spans from the first
// thing logged in it to the Finish tap (createdAt to completedAt).
// Spans under a minute (a stray tap) or over 8 hours (a session left
// open) are left out of the time total.

const RUN_SLOT_IDS: ReadonlySet<string> = new Set(["tue-run", "thu-run"]);

const ANCHOR_LIFTS: { slotId: string; label: string; short: string }[] = [
  { slotId: "mon-press", label: "Barbell Bench Press", short: "bench" },
  { slotId: "wed-squat", label: "Front / Zercher Squat", short: "squat" },
  { slotId: "fri-deadlift", label: "Conventional Deadlift", short: "deadlift" },
];

function fmtMi(n: number): string {
  return String(Math.round(n * 10) / 10);
}

function fmtMinutes(total: number): string {
  const m = Math.round(total);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest > 0 ? `${h} h ${rest} min` : `${h} h`;
}

interface WeekStats {
  hasData: boolean;
  sessionsDone: number;
  sessionsPlanned: number;
  strengthDone: number;
  strengthPlanned: number;
  runDone: number;
  runPlanned: number;
  sets: number;
  volume: number;
  runMiles: number;
  bikeMiles: number;
  longestRun: number;
  trainingMinutes: number;
  anchors: { label: string; best: number; lastWeekBest: number | null }[];
  pbs: { name: string; best: number; prev: number }[];
  targets: string[];
  prevHasData: boolean;
  prev: { sessionsDone: number; volume: number; distance: number };
}

function computeWeekStats(
  sessions: Session[],
  weekStart: Date,
  assignments: AssignmentMap,
  schedule: readonly number[] = LEGACY_SCHEDULE,
): WeekStats {
  const startKey = toKey(weekStart);
  const endKey = toKey(addDays(weekStart, 7));
  const prevStartKey = toKey(addDays(weekStart, -7));
  const inRange = (date: string, from: string, to: string) =>
    date >= from && date < to;

  let strengthPlanned = 0;
  let runPlanned = 0;
  for (let i = 0; i < 7; i++) {
    const idx = assignedIndexFor(assignments, toKey(addDays(weekStart, i)), schedule);
    if (isStrengthTemplate(idx)) strengthPlanned += 1;
    else if (idx <= 4) runPlanned += 1;
  }

  const weekSessions = sessions.filter((s) => inRange(s.date, startKey, endKey));
  const prevSessions = sessions.filter((s) =>
    inRange(s.date, prevStartKey, startKey),
  );

  let strengthDone = 0;
  let runDone = 0;
  let sessionsDone = 0;
  let trainingMinutes = 0;
  for (const s of weekSessions) {
    if (s.status !== "completed") continue;
    if (s.completedAt) {
      const spanMin =
        (new Date(s.completedAt).getTime() - new Date(s.createdAt).getTime()) /
        60000;
      if (spanMin >= 1 && spanMin <= 480) trainingMinutes += spanMin;
    }
    const idx = assignedIndexFor(assignments, s.date, schedule);
    if (idx > 4) continue;
    sessionsDone += 1;
    if (isStrengthTemplate(idx)) strengthDone += 1;
    else runDone += 1;
  }

  // Work totals come from every set logged in the week, whether or not
  // the session was marked finished: logged work is logged work.
  let sets = 0;
  let volume = 0;
  let runMiles = 0;
  let bikeMiles = 0;
  let longestRun = 0;
  const weekBest = new Map<string, number>();
  const anchorBest = new Map<string, number>();
  for (const s of weekSessions) {
    for (const l of s.logs) {
      const isBike = l.name.toLowerCase().includes("bike");
      for (const x of l.setsData) {
        if (!x.d) continue;
        const w = parseFloat(x.w);
        if (RUN_SLOT_IDS.has(l.slotId)) {
          if (Number.isFinite(w) && w > 0) {
            if (isBike) {
              bikeMiles += w;
            } else {
              runMiles += w;
              if (w > longestRun) longestRun = w;
            }
          }
          continue;
        }
        sets += 1;
        if (!Number.isFinite(w) || w <= 0) continue;
        const r = parseFloat(x.r);
        if (Number.isFinite(r) && r > 0) volume += w * r;
        if (w > (weekBest.get(l.name) ?? 0)) weekBest.set(l.name, w);
        if (w > (anchorBest.get(l.slotId) ?? 0)) anchorBest.set(l.slotId, w);
      }
    }
  }

  let prevDone = 0;
  let prevVolume = 0;
  let prevDistance = 0;
  const prevAnchorBest = new Map<string, number>();
  for (const s of prevSessions) {
    if (s.status === "completed" && assignedIndexFor(assignments, s.date, schedule) <= 4)
      prevDone += 1;
    for (const l of s.logs) {
      for (const x of l.setsData) {
        if (!x.d) continue;
        const w = parseFloat(x.w);
        if (!Number.isFinite(w) || w <= 0) continue;
        if (RUN_SLOT_IDS.has(l.slotId)) {
          prevDistance += w;
          continue;
        }
        const r = parseFloat(x.r);
        if (Number.isFinite(r) && r > 0) prevVolume += w * r;
        if (w > (prevAnchorBest.get(l.slotId) ?? 0))
          prevAnchorBest.set(l.slotId, w);
      }
    }
  }

  // A new best: this week's heaviest set for an exercise beats every
  // set logged for it before this week. A first-ever lift is not a
  // best, there is nothing it beat.
  const priorBest = new Map<string, number>();
  for (const s of sessions) {
    if (s.date >= startKey) continue;
    for (const l of s.logs) {
      if (RUN_SLOT_IDS.has(l.slotId)) continue;
      for (const x of l.setsData) {
        if (!x.d) continue;
        const w = parseFloat(x.w);
        if (Number.isFinite(w) && w > (priorBest.get(l.name) ?? 0))
          priorBest.set(l.name, w);
      }
    }
  }
  const pbs = [...weekBest.entries()]
    .filter(([name, best]) => {
      const prev = priorBest.get(name);
      return prev !== undefined && best > prev;
    })
    .map(([name, best]) => ({ name, best, prev: priorBest.get(name) ?? 0 }))
    .sort((a, b) => b.best - a.best);

  const anchors = ANCHOR_LIFTS.flatMap((a) => {
    const best = anchorBest.get(a.slotId);
    if (best === undefined) return [];
    return [
      {
        label: a.label,
        best,
        lastWeekBest: prevAnchorBest.get(a.slotId) ?? null,
      },
    ];
  });

  // Next week's targets are this week's numbers, stated plainly: the
  // anchor bests and the longest run, to beat.
  const targets = ANCHOR_LIFTS.flatMap((a) => {
    const best = anchorBest.get(a.slotId);
    return best === undefined ? [] : [`${a.short} ${best} lb`];
  });
  if (longestRun > 0) targets.push(`long run ${fmtMi(longestRun)} mi`);

  return {
    hasData:
      sessionsDone > 0 || sets > 0 || volume > 0 || runMiles + bikeMiles > 0,
    sessionsDone,
    sessionsPlanned: strengthPlanned + runPlanned,
    strengthDone,
    strengthPlanned,
    runDone,
    runPlanned,
    sets,
    volume,
    runMiles,
    bikeMiles,
    longestRun,
    trainingMinutes,
    anchors,
    pbs,
    targets,
    prevHasData: prevDone > 0 || prevVolume > 0 || prevDistance > 0,
    prev: {
      sessionsDone: prevDone,
      volume: prevVolume,
      distance: prevDistance,
    },
  };
}

function WeekStatsView({
  stats,
  remaining,
  isCurrentWeek,
  weekComplete,
}: {
  stats: WeekStats;
  remaining: { key: string; weekday: string; title: string }[];
  isCurrentWeek: boolean;
  weekComplete: boolean;
}) {
  const distance = stats.runMiles + stats.bikeMiles;
  const planned = Math.max(1, stats.sessionsPlanned);
  const maxAnchor = Math.max(1, ...stats.anchors.map((a) => a.best));
  const maxVol = Math.max(1, stats.volume, stats.prev.volume);
  const maxDist = Math.max(0.1, distance, stats.prev.distance);
  const pct = (n: number, m: number) => n <= 0 ? "0%" : `${Math.min(100, (n / m) * 100)}%`;
  const dir = (now: number, prev: number): "up" | "down" | "flat" => now > prev ? "up" : now < prev ? "down" : "flat";

  // Segment model: counts by type (not chronological) — filled = done.
  // No Mon/Sun axis: order is strength segments then run segments.
  const segments = [
    ...Array.from({ length: stats.strengthPlanned }, (_, i) => ({ kind: "strength" as const, done: i < stats.strengthDone })),
    ...Array.from({ length: stats.runPlanned }, (_, i) => ({ kind: "run" as const, done: i < stats.runDone })),
  ];

  if (!stats.hasData && !isCurrentWeek) {
    return (
      <div className="mb-4 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-5" aria-label="No data this week">
        <div className="flex gap-1.5" aria-hidden="true">{Array.from({ length: planned }).map((_, i) => <span key={i} className="h-2.5 flex-1 rounded-full bg-[var(--surface-alt)]" />)}</div>
        <p className="mt-3 text-center text-xs font-semibold tracking-wide text-[var(--dim)] uppercase">No sessions logged</p>
      </div>
    );
  }

  return (
    <div className="mb-4 space-y-3">
      {/* ——— Infographic: week at a glance ——— */}
      <section aria-label="Week at a glance" className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        {/* Sessions segmented bar */}
        <div className="p-4 pb-3">
          <div className="flex items-end justify-between gap-3">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-[34px] leading-none font-extrabold tabular-nums text-[var(--text)]">{stats.sessionsDone}</span>
              <span className="font-display text-lg font-bold text-[var(--dim)]">/ {stats.sessionsPlanned}</span>
              <span className="ml-1 text-[11px] font-bold tracking-widest text-[var(--dim)] uppercase">Sessions</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--dim)]">
              <span className="flex items-center gap-1"><span className="text-[var(--accent)]"><DumbbellIcon size={14} /></span>{stats.strengthDone}/{stats.strengthPlanned}</span>
              <span className="flex items-center gap-1"><span className="text-[var(--run)]"><RunIcon size={14} /></span>{stats.runDone}/{stats.runPlanned}</span>
              {stats.trainingMinutes > 0 && <span className="tabular-nums">{fmtMinutes(stats.trainingMinutes)}</span>}
            </div>
          </div>
          <div className="mt-3 flex gap-1.5" role="img" aria-label={`${stats.sessionsDone} of ${stats.sessionsPlanned} sessions done`}>
            {segments.length > 0 ? segments.map((s, i) => (
              <span key={i} className="h-3 flex-1 rounded-full" style={{ background: s.done ? (s.kind === "strength" ? "var(--accent)" : "var(--run)") : "var(--surface-alt)", boxShadow: s.done ? undefined : "inset 0 0 0 1px var(--border)" }} />
            )) : Array.from({ length: planned }).map((_, i) => <span key={i} className="h-3 flex-1 rounded-full bg-[var(--surface-alt)]" />)}
          </div>
          <div className="mt-2 flex gap-3 text-[10px] font-semibold tracking-wide text-[var(--dim)] uppercase"><span className="flex items-center gap-1"><span className="h-2 w-3 rounded-full bg-[var(--accent)]" /> Strength</span><span className="flex items-center gap-1"><span className="h-2 w-3 rounded-full bg-[var(--run)]" /> Run</span><span className="ml-auto normal-case tracking-normal">filled = done</span></div>
        </div>

        {/* Distance split bar + key numbers as visual tiles */}
        <div className="grid grid-cols-3 divide-x divide-[var(--border)] border-t border-[var(--border)]">
          <div className="px-3 py-3 text-center">
            <p className="font-display text-lg leading-none font-extrabold tabular-nums text-[var(--text)]">{Math.round(stats.volume).toLocaleString("en-US")}<span className="ml-0.5 text-[10px] font-bold text-[var(--dim)]">lb</span></p>
            <p className="mt-1 text-[10px] font-bold tracking-widest text-[var(--dim)] uppercase">Volume</p>
            <div className="mx-auto mt-2 h-1.5 w-full max-w-[72px] overflow-hidden rounded-full bg-[var(--surface-alt)]"><div className="h-full rounded-full bg-[var(--accent)]" style={{ width: pct(stats.volume, maxVol) }} /></div>
          </div>
          <div className="px-3 py-3 text-center">
            <p className="font-display text-lg leading-none font-extrabold tabular-nums text-[var(--text)]">{distance > 0 ? fmtMi(distance) : "—"}<span className="ml-0.5 text-[10px] font-bold text-[var(--dim)]">mi</span></p>
            <p className="mt-1 text-[10px] font-bold tracking-widest text-[var(--dim)] uppercase">Distance</p>
            {distance > 0 ? (
              <div className="mx-auto mt-2 flex h-1.5 w-full max-w-[72px] overflow-hidden rounded-full bg-[var(--surface-alt)]" role="img" aria-label={`Run ${fmtMi(stats.runMiles)} miles, bike ${fmtMi(stats.bikeMiles)} miles`}>
                {stats.runMiles > 0 && <div className="h-full bg-[var(--run)]" style={{ width: `${(stats.runMiles / distance) * 100}%` }} />}
                {stats.bikeMiles > 0 && <div className="h-full bg-[var(--accent)]" style={{ width: `${(stats.bikeMiles / distance) * 100}%` }} />}
              </div>
            ) : <div className="mx-auto mt-2 h-1.5 w-full max-w-[72px] rounded-full bg-[var(--surface-alt)]" />}
            {(stats.runMiles > 0 || stats.bikeMiles > 0) && <p className="mt-1.5 flex items-center justify-center gap-2 text-[10px] font-semibold text-[var(--dim)]"><span className="flex items-center gap-0.5"><RunIcon size={11} />{fmtMi(stats.runMiles)}</span><span className="flex items-center gap-0.5"><BikeIcon size={11} />{fmtMi(stats.bikeMiles)}</span>{stats.longestRun > 0 && <span>★ {fmtMi(stats.longestRun)}</span>}</p>}
          </div>
          <div className="px-3 py-3 text-center">
            <p className="font-display text-lg leading-none font-extrabold tabular-nums text-[var(--text)]">{stats.sets}</p>
            <p className="mt-1 text-[10px] font-bold tracking-widest text-[var(--dim)] uppercase">Sets</p>
            <div className="mt-2 flex min-h-[6px] justify-center gap-[3px]" aria-hidden="true">{stats.sets > 0 ? Array.from({ length: Math.min(10, Math.ceil(stats.sets / 8)) }).map((_, i) => <span key={i} className="h-1.5 w-1.5 rounded-full bg-[var(--done)]" />) : <span className="h-1.5 w-full max-w-[72px] rounded-full bg-[var(--surface-alt)]" />}</div>
          </div>
        </div>

        {/* Vs last week — paired bars, no sentences */}
        {stats.prevHasData && (
          <div className="space-y-2.5 border-t border-[var(--border)] bg-[var(--surface-alt)]/50 px-4 py-3" aria-label="Compared to last week">
            {[
              { label: "Sessions", now: stats.sessionsDone, prev: stats.prev.sessionsDone, max: Math.max(5, stats.sessionsDone, stats.prev.sessionsDone), fmt: (n: number) => `${n}` },
              { label: "Volume", now: stats.volume, prev: stats.prev.volume, max: maxVol, fmt: (n: number) => `${Math.round(n).toLocaleString("en-US")}` },
              { label: "Distance", now: distance, prev: stats.prev.distance, max: maxDist, fmt: (n: number) => `${fmtMi(n)} mi` },
            ].map((r) => (
              <div key={r.label} className="flex items-center gap-2">
                <span className="w-[62px] shrink-0 text-[10px] font-bold tracking-widest text-[var(--dim)] uppercase">{r.label}</span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5"><div className="h-[7px] rounded-full bg-[var(--accent)]" style={{ width: pct(r.now, r.max) }} /><span className="text-[11px] font-bold tabular-nums text-[var(--text)]">{r.fmt(r.now)}</span></div>
                  <div className="flex items-center gap-1.5"><div className="h-[7px] rounded-full bg-[var(--dim)] opacity-35" style={{ width: pct(r.prev, r.max) }} /><span className="text-[11px] tabular-nums text-[var(--dim)]">{r.fmt(r.prev)}</span></div>
                </div>
                <span className={`flex w-5 shrink-0 items-center justify-center ${dir(r.now, r.prev) === "up" ? "text-[var(--done)]" : dir(r.now, r.prev) === "down" ? "text-[var(--dim)]" : "text-[var(--dim)]"}`} aria-label={dir(r.now, r.prev) === "up" ? "Up from last week" : dir(r.now, r.prev) === "down" ? "Down from last week" : "Same as last week"}><ArrowDelta dir={dir(r.now, r.prev)} /></span>
              </div>
            ))}
            <p className="flex gap-4 pt-0.5 text-[10px] font-semibold text-[var(--dim)]"><span className="flex items-center gap-1"><span className="h-2 w-4 rounded-full bg-[var(--accent)]" /> This week</span><span className="flex items-center gap-1"><span className="h-2 w-4 rounded-full bg-[var(--dim)] opacity-35" /> Last week</span></p>
          </div>
        )}
      </section>

      {/* Top lifts — horizontal bars */}
      {stats.anchors.length > 0 && (
        <section aria-label="Top lifts" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-[var(--text)]"><DumbbellIcon size={15} /> Top lifts</h2><span className="text-[10px] font-bold tracking-widest text-[var(--dim)] uppercase">lb</span></div>
          <div className="mt-3 space-y-3">
            {stats.anchors.map((a) => {
              const d = a.lastWeekBest === null ? null : dir(a.best, a.lastWeekBest);
              const short = a.label.includes("Bench") ? "Bench" : a.label.includes("Squat") ? "Squat" : "Deadlift";
              return (
                <div key={a.label}>
                  <div className="flex items-baseline justify-between gap-2"><span className="text-sm font-semibold text-[var(--text)]">{short}</span><span className="flex items-center gap-1.5"><span className="font-display text-base font-extrabold tabular-nums text-[var(--text)]">{a.best}</span>{d && <span className={d === "up" ? "text-[var(--done)]" : "text-[var(--dim)]"}><ArrowDelta dir={d} /></span>}{a.lastWeekBest !== null && <span className="text-[11px] tabular-nums text-[var(--dim)]">was {a.lastWeekBest}</span>}</span></div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[var(--surface-alt)]"><div className="h-full rounded-full bg-[var(--text)]" style={{ width: pct(a.best, maxAnchor) }} /></div>
                </div>
              );
            })}
          </div>
          {stats.pbs.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border)] pt-3" aria-label="New bests">
              <span className="flex items-center rounded-full bg-[var(--done-soft)] px-2 py-1 text-[11px] font-bold text-[var(--done-dim)]">★ New bests</span>
              {stats.pbs.map((p) => <span key={p.name} className="flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-1 text-[11px] font-semibold text-[var(--text)]">{p.name} <b className="tabular-nums">{p.best} lb</b><span className="text-[var(--done)]"><ArrowDelta dir="up" /></span><span className="tabular-nums text-[var(--dim)]">{p.prev}</span></span>)}
            </div>
          )}
        </section>
      )}

      {/* Still to come — timeline dots, not a list */}
      {isCurrentWeek && (
        <section aria-label="Still to come" className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-sm">
          {weekComplete ? (
            <div className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--done)] text-white"><CheckIcon size={18} /></span><div><p className="font-display text-sm font-bold text-[var(--text)]">Week complete</p><p className="text-xs text-[var(--dim)]">{stats.sessionsDone}/{stats.sessionsPlanned} done</p></div><div className="ml-auto flex gap-1" aria-hidden="true">{segments.map((s, i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: s.kind === "strength" ? "var(--accent)" : "var(--run)" }} />)}</div></div>
          ) : remaining.length > 0 ? (
            <div>
              <p className="text-[10px] font-bold tracking-widest text-[var(--dim)] uppercase">Still to come · {remaining.length}</p>
              <div className="relative mt-3 flex justify-between px-1" role="list" aria-label={`${remaining.length} sessions left`}>
                <span className="absolute top-[13px] right-4 left-4 h-[2px] bg-[var(--border)]" aria-hidden="true" />
                {remaining.map((r) => (
                  <div key={r.key} role="listitem" className="relative flex w-14 flex-col items-center text-center">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--border)] bg-[var(--surface)] font-display text-[11px] font-extrabold text-[var(--text)]">{r.weekday.slice(0, 1)}</span>
                    <span className="mt-1.5 line-clamp-2 text-[10px] leading-tight font-semibold text-[var(--dim)]">{r.title}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <p className="text-center text-xs font-semibold text-[var(--dim)]">Nothing left this week</p>}
          {stats.targets.length > 0 && !weekComplete && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[var(--border)] pt-3"><span className="text-[10px] font-bold tracking-widest text-[var(--dim)] uppercase">Beat next week →</span>{stats.targets.map((t) => <span key={t} className="rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[var(--text)]">{t}</span>)}</div>
          )}
        </section>
      )}
    </div>
  );
}

function WeekView({
  weekStart,
  pos,
  weekPlan,
  sessions,
  adhoc,
  assignments,
  startDate,
  blockLength,
  onOpenDay,
  onShiftWeek,
  schedule = LEGACY_SCHEDULE,
  routine = null,
}: {
  weekStart: Date;
  pos: Pos;
  weekPlan: DayPlan[];
  sessions: Session[];
  adhoc: Adhoc[];
  assignments: AssignmentMap;
  startDate: string;
  blockLength: BlockLength;
  onOpenDay: (key: string) => void;
  onShiftWeek: (dir: 1 | -1) => void;
  schedule?: readonly number[];
  routine?: Routine | null;
}) {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["state"] });
  const today = todayKey();
  const phase = phaseForWeek(pos.week, pos.cycle, blockLength);

  // Sunday first, Saturday last. calendarIndex is the person's own
  // schedule for that weekday (their training days from setup);
  // assigned is what actually runs there after swaps.
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    const key = toKey(date);
    const calendarIndex = defaultIndexFor(key, schedule);
    const assigned = assignedIndexFor(assignments, key, schedule);
    const isRest = assigned > 4;
    const plan = isRest ? getRestDayPlan(assigned) : (weekPlan[assigned] ?? weekPlan[calendarIndex]);
    return {
      key,
      date,
      calendarIndex,
      assigned,
      isRest,
      swapped: assigned !== calendarIndex,
      plan,
      adhoc: adhoc.filter((a) => a.date === key),
      done: sessions.find((s) => s.date === key)?.status === "completed",
      started: sessions.some((s) => s.date === key),
      isToday: key === today,
    };
  });
  const strengthCount = days.filter((d) => d.plan && isStrengthTemplate(d.assigned)).length;
  const expectedStrength = schedule.filter((t) => isStrengthTemplate(t)).length;
  const anySwapped = days.some((d) => d.swapped);
  const pairsNow = heavyPairs(weekStart, assignments, startDate, blockLength, schedule, routine);

  // The week's numbers: what was logged, the top lifts, new bests, how
  // it compares to last week, and (for the current week) what is left.
  const stats = useMemo(
    () => computeWeekStats(sessions, weekStart, assignments, schedule),
    [sessions, weekStart, assignments, schedule],
  );
  const isCurrentWeek = toKey(weekStart) === toKey(weekStartOf(new Date()));
  const remaining = isCurrentWeek
    ? days
        .filter((d) => !d.isRest && !d.done && d.key >= today)
        .map((d) => ({
          key: d.key,
          weekday: weekdayLong(d.key),
          title: d.plan?.title ?? "Session",
        }))
    : [];
  const weekComplete =
    stats.sessionsPlanned > 0 && stats.sessionsDone >= stats.sessionsPlanned;

  // Swap flows: drag a day onto another day in this week, or pick a
  // source day then tap a target. The pick is a snapshot, so it
  // survives shifting weeks with ‹ › — that is how a tap-picked swap
  // reaches into another week (rollover). If the exchange would
  // put squat and deadlift back to back in either week it touches, it
  // pauses on a warning with Swap anyway / Cancel before saving.
  const [source, setSource] = useState<{
    key: string;
    title: string;
    assigned: number;
  } | null>(null);
  const { attemptSwap, pending, swapError, isSwapping, confirmPending, cancelPending, setSwapError } =
    useDaySwap(assignments, startDate, blockLength, () => setSource(null), schedule, routine);

  const clearSwaps = useMutation({
    mutationFn: async () => {
      const entries = days.map((d) => ({
        date: d.key,
        dayIndex: d.calendarIndex,
        title: planTitleFor(d.key, d.calendarIndex, startDate, blockLength, routine),
      }));
      // Cross-week exchanges have a counterpart date in another week;
      // reset it too, or the exchange would be half-undone and a
      // session would end up duplicated. A counterpart holds this
      // date's calendar template while this date holds its.
      const inWeek = new Set(days.map((d) => d.key));
      const seen = new Set(entries.map((e) => e.date));
      for (const d of days) {
        if (!d.swapped) continue;
        for (const [otherKey, otherIdx] of assignments) {
          if (inWeek.has(otherKey) || seen.has(otherKey)) continue;
          const otherCal = defaultIndexFor(otherKey, schedule);
          if (otherIdx === d.calendarIndex && d.assigned === otherCal) {
            seen.add(otherKey);
            entries.push({
              date: otherKey,
              dayIndex: otherCal,
              title: planTitleFor(otherKey, otherCal, startDate, blockLength, routine),
            });
          }
        }
      }
      return await api.clearWeekSwaps({ entries });
    },
    onSuccess: () => {
      invalidate();
      setSource(null);
      cancelPending();
      setSwapError(null);
    },
    onError: (e) => setSwapError(e instanceof Error ? e.message : "Could not reset the week. Try again."),
  });


  function pickTarget(targetKey: string) {
    if (!source) return;
    if (source.key === targetKey) {
      setSource(null);
      return;
    }
    attemptSwap(source.key, targetKey);
  }

  // Drag-and-drop swap: press a day's grip handle and drag the day
  // onto another day in this week; letting go runs the same exchange
  // as the tap flow, warning included. The grip captures the pointer,
  // so the row under the finger is found from the row rects, not from
  // hit-testing (the floating drag chip would intercept that). A tap
  // on the grip (no real movement) still picks the day, which is how
  // cross-week swaps and keyboard use keep working.
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const dragRef = useRef<{
    pointerId: number;
    key: string;
    startX: number;
    startY: number;
    active: boolean;
    overKey: string | null;
  } | null>(null);
  const suppressGripClick = useRef(false);
  const [drag, setDrag] = useState<{
    key: string;
    title: string;
    x: number;
    y: number;
    overKey: string | null;
  } | null>(null);

  function dayKeyAtY(clientY: number): string | null {
    for (const [key, el] of rowRefs.current) {
      const r = el.getBoundingClientRect();
      if (clientY >= r.top && clientY <= r.bottom) return key;
    }
    return null;
  }

  function onGripPointerDown(
    e: ReactPointerEvent<HTMLButtonElement>,
    d: (typeof days)[number],
  ) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (pending || isSwapping) return;
    dragRef.current = {
      pointerId: e.pointerId,
      key: d.key,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      overKey: null,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onGripPointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const st = dragRef.current;
    if (!st || e.pointerId !== st.pointerId) return;
    if (!st.active) {
      if (Math.hypot(e.clientX - st.startX, e.clientY - st.startY) < 9) return;
      st.active = true;
      st.overKey = st.key;
      setSource(null); // the drag supersedes any tap-picked source
      const d = days.find((x) => x.key === st.key);
      setDrag({
        key: st.key,
        title: d?.plan?.title ?? "Session",
        x: e.clientX,
        y: e.clientY,
        overKey: st.key,
      });
      return;
    }
    st.overKey = dayKeyAtY(e.clientY);
    const overKey = st.overKey;
    setDrag((prev) =>
      prev ? { ...prev, x: e.clientX, y: e.clientY, overKey } : prev,
    );
  }

  function endGripDrag(e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) {
    const st = dragRef.current;
    if (!st || e.pointerId !== st.pointerId) return;
    dragRef.current = null;
    if (!st.active) return; // a plain tap: the click handler picks the day
    suppressGripClick.current = true; // the click after a drag must not re-pick
    setDrag(null);
    if (!cancelled && st.overKey && st.overKey !== st.key) {
      attemptSwap(st.key, st.overKey);
    }
  }

  return (
    <div>
      {/* Header — visual week picker */}
      <div className="mb-3 flex items-center gap-2">
        <button type="button" onClick={() => onShiftWeek(-1)} aria-label="Previous week" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--text)]">‹</button>
        <div className="flex flex-1 items-center justify-center gap-2">
          <span className="font-display text-sm font-extrabold tracking-wide text-[var(--text)] uppercase">Week {pos.week}</span>
          <span className="rounded-full bg-[var(--surface-alt)] px-2 py-0.5 text-[11px] font-bold text-[var(--dim)]">{phase.name}</span>
          {isDeloadWeek(pos.week) && <span className="rounded-full bg-[var(--done-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--done-dim)]">Deload</span>}
          <span className="hidden text-[11px] font-semibold text-[var(--dim)] sm:inline">C{pos.cycle}</span>
        </div>
        <button type="button" onClick={() => onShiftWeek(1)} aria-label="Next week" className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-lg font-bold text-[var(--text)]">›</button>
      </div>

      {/* How swaps work — 3 icon pills, one line, no paragraph */}
      <div className="mb-3 flex flex-wrap items-center gap-1.5" aria-label="How to use this view">
        <span className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text)]"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-[var(--text)] text-[9px] text-[var(--surface)]">→</span> Tap day to open</span>
        <span className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text)]"><span className="text-[var(--accent)]"><GripIcon /></span> Drag a day to swap</span>
        <span className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--text)]"><span className="font-display text-sm leading-none font-extrabold">‹ ›</span> Other week</span>
        <span className="flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-2 py-1.5 text-[11px] font-semibold text-[var(--dim)]"><MoonSmallIcon size={12} /> Sun–Sat week</span>
        {strengthCount !== expectedStrength && (
          <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1.5 text-[11px] font-bold text-amber-900 dark:bg-amber-900/30 dark:text-amber-200" role="status">
            <DumbbellIcon size={12} /> {strengthCount} {strengthCount < expectedStrength ? `· ${expectedStrength - strengthCount} rolled out →` : `· ${strengthCount - expectedStrength} rolled in ←`}
          </span>
        )}
      </div>

      <WeekStatsView stats={stats} remaining={remaining} isCurrentWeek={isCurrentWeek} weekComplete={weekComplete} />

      {source && !pending && (
        <div className="mb-3 flex items-center gap-2 rounded-full border-2 border-[var(--accent)] bg-[var(--surface)] py-2 pr-2 pl-3 shadow-sm" role="status" aria-live="polite">
          <span className="text-[var(--accent)]"><SwapIcon /></span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-[var(--text)]">{weekdayLong(source.key).slice(0, 3)} · {source.title} <span className="font-normal text-[var(--dim)]">→ tap target</span></span>
          <span className="hidden shrink-0 items-center gap-0.5 text-[11px] font-bold text-[var(--dim)] sm:flex"><span className="rounded border border-[var(--border)] px-1">‹</span><span className="rounded border border-[var(--border)] px-1">›</span> week</span>
          <button type="button" onClick={() => setSource(null)} aria-label="Cancel swap" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-sm font-bold text-[var(--text)]">×</button>
        </div>
      )}

      {pending && (
        <SwapWarning
          warning={pending.warning}
          isSwapping={isSwapping}
          onConfirm={confirmPending}
          onCancel={() => {
            cancelPending();
            setSource(null);
          }}
        />
      )}

      {swapError && <p className="mb-3 rounded-xl border border-[var(--danger)] px-3 py-2 text-sm text-[var(--danger)]">{swapError}</p>}

      {!pending && pairsNow.length > 0 && (
        <div className="mb-3 flex items-center gap-2 rounded-full bg-[var(--surface-alt)] px-3 py-2" role="status">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--text)] text-[11px] font-bold text-[var(--surface)]">!</span>
          <span className="truncate text-[12px] font-semibold text-[var(--text)]">{pairsNow[0]?.aTitle} ↔ {pairsNow[0]?.bTitle} — back-to-back</span>
        </div>
      )}

      {/* Days — infographic strip: colour = type, bubble = date, dot = status */}
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm" role="list" aria-label="Days this week">
        {days.map((d, idx) => {
          const isStrength = !d.isRest && isStrengthTemplate(d.assigned);
          const typeColor = d.isRest ? "var(--dim)" : isStrength ? "var(--accent)" : "var(--run)";
          const isSource = source?.key === d.key;
          const isTargetMode = !!source && !isSource;
          const isDragSource = drag?.key === d.key;
          const isDropTarget = !!drag && drag.overKey === d.key && !isDragSource;
          return (
            <div key={d.key} role="listitem" ref={(el) => { if (el) rowRefs.current.set(d.key, el); else rowRefs.current.delete(d.key); }} className={`flex items-center gap-3 px-3 py-2.5 ${idx !== 0 ? "border-t border-[var(--border)]" : ""} ${isDropTarget ? "bg-[var(--accent)]/15 shadow-[inset_0_0_0_2px_var(--accent)]" : isSource || isDragSource ? "bg-[var(--accent)]/10" : d.isToday ? "bg-[var(--surface-alt)]/60" : ""} ${isDragSource ? "opacity-50" : ""}`}>
              {/* Date bubble */}
              <button type="button" onClick={() => onOpenDay(d.key)} aria-label={`Open ${weekdayLong(d.key)}: ${d.plan?.title ?? "Session"}${d.done ? ", done" : d.isToday ? ", today" : ""}`} className="flex shrink-0 items-center gap-3 text-left">
                <span className="flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 bg-[var(--surface)]" style={{ borderColor: isSource ? "var(--accent)" : d.done ? "var(--done)" : d.isToday ? "var(--accent)" : "var(--border)" }}>
                  <span className="text-[9px] leading-none font-extrabold tracking-widest uppercase" style={{ color: typeColor }}>{d.date.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 3)}</span>
                  <span className="font-display text-[15px] leading-none font-extrabold tabular-nums text-[var(--text)]">{d.date.getDate()}</span>
                </span>
              </button>
              {/* Title + type icon */}
              <button type="button" onClick={() => onOpenDay(d.key)} aria-hidden="true" tabIndex={-1} className="min-w-0 flex-1 text-left">
                <span className="flex items-center gap-1.5">
                  <span style={{ color: typeColor }}>{d.isRest ? <MoonSmallIcon size={15} /> : isStrength ? <DumbbellIcon size={15} /> : <RunIcon size={15} />}</span>
                  <span className="truncate text-[15px] font-bold text-[var(--text)]">{d.plan?.title ?? "Session"}</span>
                  {d.swapped && <span className="shrink-0 rounded-full bg-[var(--surface-alt)] px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-[var(--dim)] uppercase">Moved</span>}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--dim)]">
                  <span>{d.isRest ? "Rest" : isStrength ? "Strength" : "Run"}</span>
                  {d.plan?.focus && <><span aria-hidden="true">·</span><span className="truncate">{d.plan.focus.split("·")[0]?.trim()}</span></>}
                </span>
                {d.adhoc.length > 0 && (
                  <span className="mt-0.5 block truncate text-[11px] font-bold text-[var(--run)]">
                    + {d.adhoc.map((a) => (a.detail ? `${a.name} · ${a.detail}` : a.name)).join(", ")}
                  </span>
                )}
              </button>
              {/* Status dot + drag grip (tap = pick for a swap) */}
              <span className="flex shrink-0 items-center gap-2">
                {d.done ? <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--done)] text-white" aria-label="Done"><CheckIcon size={12} /></span> : d.isToday ? <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)] ring-4 ring-[var(--accent)]/20" aria-label="Today" /> : d.started ? <span className="h-2.5 w-2.5 rounded-full border-2 border-[var(--accent)] bg-[var(--surface)]" aria-label="Started" /> : <span className="h-2 w-2 rounded-full bg-[var(--border)]" aria-hidden="true" />}
                <button type="button"
                  onPointerDown={(e) => onGripPointerDown(e, d)}
                  onPointerMove={onGripPointerMove}
                  onPointerUp={(e) => endGripDrag(e, false)}
                  onPointerCancel={(e) => endGripDrag(e, true)}
                  onClick={() => {
                    if (suppressGripClick.current) { suppressGripClick.current = false; return; }
                    if (source) pickTarget(d.key);
                    else setSource({ key: d.key, title: d.plan?.title ?? "Session", assigned: d.assigned });
                  }}
                  aria-label={source && source.key !== d.key ? `Swap ${source.title} with ${d.plan?.title ?? "this day"}` : `Swap ${d.plan?.title ?? "this day"} with another day: drag it onto a day in this week, or tap to pick it, then tap a target day`} aria-pressed={isSource} className={`flex h-10 w-9 touch-none items-center justify-center rounded-full transition-colors select-none ${isSource ? "bg-[var(--accent)] text-[var(--accent-ink)]" : isTargetMode ? "animate-pulse border-2 border-[var(--accent)] text-[var(--accent)]" : "cursor-grab border border-[var(--border)] text-[var(--accent-dim)] active:cursor-grabbing"}`}>
                  <GripIcon />
                </button>
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-center gap-4 text-[10px] font-semibold text-[var(--dim)]" aria-hidden="true">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--accent)]" /> Strength</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--run)]" /> Run</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[var(--border)]" /> Rest</span>
        <span className="flex items-center gap-1"><span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--done)] text-white"><CheckIcon size={8} /></span> Done</span>
      </div>

      {/* Drag chip: follows the finger while a day is being dragged;
          names the drop target once the drag is over another day. */}
      {drag && (
        <>
          <p className="sr-only" role="status">
            {drag.overKey && drag.overKey !== drag.key
              ? `Release to swap ${drag.title} with ${weekdayLong(drag.overKey)}`
              : `Dragging ${drag.title} — move onto another day to swap`}
          </p>
          <div aria-hidden="true" className="pointer-events-none fixed z-50 flex items-center gap-2 rounded-full border-2 border-[var(--accent)] bg-[var(--surface)] py-2 pr-3.5 pl-3 shadow-lg" style={{ left: drag.x, top: drag.y, transform: "translate(-50%, -150%)" }}>
            <span className="text-[var(--accent)]"><SwapIcon /></span>
            <span className="text-[13px] font-bold whitespace-nowrap text-[var(--text)]">
              {weekdayLong(drag.key).slice(0, 3)} · {drag.title}
              {drag.overKey && drag.overKey !== drag.key && (
                <span className="font-semibold text-[var(--accent-dim)]"> → {weekdayLong(drag.overKey).slice(0, 3)}</span>
              )}
            </span>
          </div>
        </>
      )}

      {anySwapped && (
        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--dim)]"><SwapIcon /> Swapped</p>
          <button type="button" onClick={() => clearSwaps.mutate()} disabled={clearSwaps.isPending} className="py-1 text-sm font-semibold text-[var(--accent-dim)] underline disabled:opacity-50">Reset week</button>
        </div>
      )}
    </div>
  );
}

function ProgramZoomView({
  startDate,
  currentPos,
  sessions,
  blockLength,
  onOpenWeek,
  plannedPerWeek = 5,
}: {
  startDate: string;
  currentPos: Pos;
  sessions: Session[];
  blockLength: BlockLength;
  onOpenWeek: (weekStartKey: string) => void;
  plannedPerWeek?: number;
}) {
  // The weeks of the goal block the user is currently in, Sundays
  // counted from the program start. Blocks repeat and progress,
  // unbounded; this is one block of 12, 16, or 20 weeks.
  const cycleWeekStart = addDays(
    weekStartOf(parseKey(startDate)),
    (currentPos.cycle - 1) * blockLength * 7,
  );
  const weeks = Array.from({ length: blockLength }, (_, i) => {
    const weekStart = addDays(cycleWeekStart, i * 7);
    const saturday = addDays(weekStart, 6);
    const doneCount = sessions.filter((s) => {
      if (s.status !== "completed" || s.dayIndex > 4) return false;
      const t = parseKey(s.date).getTime();
      return t >= weekStart.getTime() && t <= saturday.getTime();
    }).length;
    return {
      week: i + 1,
      weekStart,
      weekStartKey: toKey(weekStart),
      saturday,
      phase: phaseForWeek(i + 1, currentPos.cycle, blockLength),
      deload: isDeloadWeek(i + 1, blockLength),
      isCurrent: currentPos.week === i + 1,
      doneCount,
    };
  });
  const phases: { name: string; range: [number, number]; guidance: string }[] = [
    {
      name: currentPos.cycle <= 1 ? "Rebuild" : "Base",
      range: [1, 3],
      guidance: phaseForWeek(1, currentPos.cycle, blockLength).guidance,
    },
    {
      name: "Build",
      range: [4, blockLength - 4],
      guidance: phaseForWeek(5, currentPos.cycle, blockLength).guidance,
    },
    {
      name: "Peak & Test",
      range: [blockLength - 3, blockLength],
      guidance: phaseForWeek(blockLength - 2, currentPos.cycle, blockLength).guidance,
    },
  ];

  return (
    <div>
      <div className="mb-4 flex items-center gap-2" aria-label={`Block ${currentPos.cycle}, ${blockLength} weeks, then the next block`}>
        <span className="font-display text-sm font-extrabold tracking-wide uppercase">Block {currentPos.cycle} · {blockLength} weeks</span>
        <span className="flex gap-1" aria-hidden="true">{phases.map((p) => <span key={p.name} className="rounded-full bg-[var(--surface-alt)] px-2 py-1 text-[10px] font-bold text-[var(--dim)]">{p.name} {p.range[0]}–{p.range[1]}</span>)}</span>
        <span className="ml-auto rounded-full bg-[var(--done-soft)] px-2 py-1 text-[10px] font-bold text-[var(--done-dim)]">Deload every 4th</span>
      </div>
      {phases.map((ph) => (
        <section key={ph.name} className="mb-4">
          <h2 className="flex items-baseline gap-2 font-display text-sm font-extrabold tracking-wide uppercase"><span>{ph.name}</span><span className="text-[11px] font-bold text-[var(--dim)]">{ph.range[0]}–{ph.range[1]}</span><span className="h-px flex-1 bg-[var(--border)]" aria-hidden="true" /></h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {weeks.filter((w) => w.week >= ph.range[0] && w.week <= ph.range[1]).map((w) => (
              <button key={w.week} type="button" onClick={() => onOpenWeek(w.weekStartKey)} aria-label={`Open week ${w.week}${w.isCurrent ? ", this week" : ""}${w.deload ? ", deload week" : ""}, ${w.doneCount} of ${plannedPerWeek} sessions done`} className={`rounded-2xl border bg-[var(--surface)] p-3 text-left shadow-sm ${w.isCurrent ? "border-2 border-[var(--accent)]" : "border-[var(--border)]"}`}>
                <span className="flex items-start justify-between"><span className="font-display text-[28px] leading-none font-extrabold tabular-nums text-[var(--text)]">{w.week}</span>{w.isCurrent ? <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)] ring-4 ring-[var(--accent)]/20" aria-hidden="true" /> : w.deload ? <span className="rounded-full bg-[var(--done-soft)] px-1.5 py-0.5 text-[9px] font-extrabold text-[var(--done-dim)] uppercase">Deload</span> : null}</span>
                <span className="mt-2 block text-[11px] font-semibold text-[var(--dim)]">{fmtShort(w.weekStartKey)} – {fmtShort(toKey(w.saturday))}</span>
                <span className="mt-2 flex gap-1" aria-hidden="true">{Array.from({ length: plannedPerWeek }).map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < w.doneCount ? "bg-[var(--done)]" : "bg-[var(--surface-alt)]"}`} />)}</span>
                <span className="mt-1 block text-[11px] font-bold tabular-nums text-[var(--text)]">{w.doneCount}/{plannedPerWeek}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// ---------- coach ----------
// Trainer view: what to lift next (auto-progression + RPE), what to
// do when life happens, and how the tests are moving. The numbers
// here are always recomputed from the person's own logged sessions,
// RPE, and tests — never invented, and the rule behind each
// suggestion is shown in plain words (see client/src/coaching.ts).

function CoachView({
  sessions,
  coaching,
  startDate,
  blockLength,
  profile,
}: {
  sessions: Session[];
  coaching: CoachingState | null;
  startDate: string;
  blockLength: BlockLength;
  profile: Profile | null;
}) {
  const queryClient = useQueryClient();
  const invalidateCoaching = () =>
    queryClient.invalidateQueries({ queryKey: ["coaching"] });
  const invalidateState = () =>
    queryClient.invalidateQueries({ queryKey: ["state"] });

  // --- next loads: one suggestion per exercise, most recent first ---
  const progressions = useMemo(() => {
    // Prescriptions come from the program template (slot IDs are
    // stable across weeks), so the suggestion can apply double
    // progression against the real rep range instead of guessing.
    const cycle = positionFor(todayKey(), startDate, blockLength).cycle;
    const prescriptionBySlot = new Map<string, string>();
    for (let w = 1; w <= blockLength; w++) {
      for (const p of getWeekPlan(w, cycle, blockLength, 2)) {
        for (const b of p.blocks) {
          if (b.kind !== "superset") continue;
          for (const s of b.slots) {
            if (!prescriptionBySlot.has(s.id)) prescriptionBySlot.set(s.id, s.prescription);
          }
        }
      }
    }
    const byName = new Map<string, { date: string; log: Log }[]>();
    for (const s of [...sessions].sort((a, b) => b.date.localeCompare(a.date))) {
      for (const l of s.logs) {
        const arr = byName.get(l.name) ?? [];
        arr.push({ date: s.date, log: l });
        byName.set(l.name, arr);
      }
    }
    const out: {
      name: string;
      suggestion: string;
      stalled: boolean;
      lastDate: string;
    }[] = [];
    for (const [name, entries] of byName) {
      const latest = entries[0];
      if (!latest) continue;
      const lastRpe =
        coaching?.rpe
          .filter((r) => r.exerciseName === name)
          .sort((a, b) => b.date.localeCompare(a.date))[0]?.rpe ?? null;
      const estimates = entries
        .slice(0, 3)
        .map(({ log }) => {
          const done = log.setsData.filter((x) => x.d);
          return done.reduce(
            (m, x) => Math.max(m, estimate1Rm(parseFloat(x.w), parseFloat(x.r))),
            0,
          );
        })
        .filter((n) => n > 0)
        .reverse();
      const s = suggestNext({
        exerciseName: name,
        prescription: prescriptionBySlot.get(latest.log.slotId) ?? "",
        lastSets: latest.log.setsData,
        lastRpe,
        recentEstimates: estimates,
      });
      out.push({
        name,
        suggestion: s.reason,
        stalled: s.stalled,
        lastDate: latest.date,
      });
    }
    return out.slice(0, 8);
  }, [sessions, coaching]);

  // --- fitness tests ---
  const [testKind, setTestKind] = useState<FitnessTestKind>("bench-5rm");
  const [testValue, setTestValue] = useState("");
  const [testError, setTestError] = useState<string | null>(null);
  const saveTest = useMutation({
    mutationFn: async () => {
      const value = parseTestValue(testKind, testValue);
      if (value === null) throw new Error("That value does not parse — 5K as minutes:seconds, the rest as a number.");
      return await api.saveFitnessTest({
        date: todayKey(),
        kind: testKind,
        value,
        unit: testUnit(testKind),
        note: "",
      });
    },
    onSuccess: () => {
      setTestValue("");
      setTestError(null);
      invalidateCoaching();
    },
    onError: (e) => setTestError(e instanceof Error ? e.message : "Could not save the test."),
  });
  const testsByKind = useMemo(() => {
    const map = new Map<string, NonNullable<CoachingState>["tests"]>();
    for (const t of coaching?.tests ?? []) {
      const arr = map.get(t.kind) ?? [];
      arr.push(t);
      map.set(t.kind, arr);
    }
    return map;
  }, [coaching]);

  // --- life-happens ---
  const [lifeKind, setLifeKind] = useState<LifeKind>("missed");
  const [missedTitle, setMissedTitle] = useState("");
  const [lifeReason, setLifeReason] = useState("");
  const [savedPlanId, setSavedPlanId] = useState<number | null>(null);
  const todayPos = positionFor(todayKey(), startDate, blockLength);
  const weekPlans = useMemo(
    () => getWeekPlan(todayPos.week, todayPos.cycle, blockLength, 2),
    [todayPos.week, todayPos.cycle, blockLength],
  );
  const weekStart = weekStartOf(parseKey(todayKey()));
  const weekSessions = weekPlans.map((p) => ({
    date: toKey(addDays(weekStart, p.dayIndex + 1)),
    title: p.title,
  }));
  const restDates = useMemo(() => {
    // schedule[weekday] is the dayIndex template for that weekday
    // (Sunday first); 5 and 6 are the rest-day markers.
    const schedule = profile?.schedule ?? LEGACY_SCHEDULE;
    const dates: string[] = [];
    for (let wd = 0; wd < 7; wd++) {
      if ((schedule[wd] ?? 5) >= 5) dates.push(toKey(addDays(weekStart, wd)));
    }
    return dates;
  }, [profile, weekStart]);
  const completedTitles = sessions
    .filter((s) => s.status === "completed" && parseKey(s.date) >= weekStart)
    .map((s) => s.title);
  const missedSession = weekSessions.find((s) => s.title === missedTitle);
  const lifePlan: LifePlan | null = useMemo(() => {
    if (lifeKind === "missed" && !missedSession) return null;
    return planLifeAdjustment({
      kind: lifeKind,
      weekSessions,
      restDates,
      completedTitles,
      missedDate: missedSession?.date,
      missedTitle: missedSession?.title,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lifeKind, missedSession, weekSessions, restDates, completedTitles]);
  const savePlan = useMutation({
    mutationFn: async (plan: LifePlan) =>
      await api.createWeekAdjustment({
        weekStart: toKey(weekStart),
        kind: lifeKind,
        reason: lifeReason.trim(),
        planJson: JSON.stringify(plan),
      }),
    onSuccess: (r) => {
      setSavedPlanId(r.id);
      invalidateCoaching();
    },
  });
  const applySwap = useMutation({
    mutationFn: async (sw: { fromDate: string; toDate: string; sessionTitle: string }) =>
      await api.swapDays({
        dateA: sw.fromDate,
        dateB: sw.toDate,
        titleA: sw.sessionTitle,
        titleB: "Rest",
      }),
    onSuccess: () => {
      invalidateState();
      invalidateCoaching();
    },
  });
  const dismissAdjustment = useMutation({
    mutationFn: async (id: number) =>
      await api.updateWeekAdjustment({ id, status: "dismissed" }),
    onSuccess: invalidateCoaching,
  });
  const activeAdjustments = (coaching?.adjustments ?? []).filter(
    (a) => a.status === "active",
  );

  return (
    <div>
      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">What to lift next</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          Double progression: add weight only when you hit the top of the rep range with a
          couple of reps left (RPE 7 or less). Otherwise hold the load and add a rep.
          The rule behind each suggestion is shown — nothing here is a black box.
        </p>
        {progressions.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--dim)]">
            Log a session first — suggestions appear after your first logged sets, with an RPE.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {progressions.map((p) => (
              <li key={p.name} className="border-b border-[var(--border)] pb-3 last:border-b-0 last:pb-0">
                <p className="text-sm font-semibold text-[var(--text)]">
                  {p.name}{" "}
                  <span className="font-normal text-[var(--dim)]">· last logged {fmtShort(p.lastDate)}</span>
                </p>
                <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{p.suggestion}</p>
                {p.stalled && (
                  <p className="mt-1 text-sm font-semibold text-[var(--accent-dim)]">{stallAdvice(p.name)}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">Life happens</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          One revised week, not a redesign. Pick what happened and the plan below is the
          whole adjustment — no manual day-swapping needed.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {LIFE_KINDS.map((k) => (
            <button
              key={k.kind}
              type="button"
              onClick={() => {
                setLifeKind(k.kind);
                setSavedPlanId(null);
              }}
              aria-pressed={lifeKind === k.kind}
              className={`rounded-full px-3 py-2 text-sm font-bold ${
                lifeKind === k.kind
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
              }`}
            >
              {k.label}
            </button>
          ))}
        </div>
        <label className="mt-3 block text-xs font-bold tracking-wide text-[var(--dim)] uppercase" htmlFor="coach-reason">
          What happened? (optional)
          <input
            id="coach-reason"
            value={lifeReason}
            onChange={(e) => setLifeReason(e.target.value)}
            placeholder="e.g. flew home late, fever since Tuesday"
            className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-sm font-semibold text-[var(--text)] normal-case"
          />
        </label>
        {lifeKind === "missed" && (
          <label className="mt-3 block text-xs font-bold tracking-wide text-[var(--dim)] uppercase" htmlFor="coach-missed">
            Which session did you miss?
            <select
              id="coach-missed"
              value={missedTitle}
              onChange={(e) => setMissedTitle(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-sm font-semibold text-[var(--text)] normal-case"
            >
              <option value="">Pick a session…</option>
              {weekSessions.map((s) => (
                <option key={s.date} value={s.title}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
        )}
        {lifePlan && (
          <div className="mt-3 rounded-xl bg-[var(--surface-alt)] px-3 py-3">
            <p className="font-display text-base font-bold text-[var(--text)]">{lifePlan.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{lifePlan.summary}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-[var(--text)]">
              {lifePlan.actions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs font-semibold text-[var(--dim)]">
              Revised week: about {lifePlan.volumePct}% of a normal week. {lifePlan.nextWeek}
            </p>
            {lifePlan.swaps.map((sw) => (
              <button
                key={`${sw.fromDate}-${sw.toDate}`}
                type="button"
                onClick={() => applySwap.mutate(sw)}
                className="mt-2 rounded-full bg-[var(--accent)] px-3 py-2 text-sm font-bold text-[var(--accent-ink)]"
              >
                Move {sw.sessionTitle} to {fmtShort(sw.toDate)}
              </button>
            ))}
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => savePlan.mutate(lifePlan)}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]"
              >
                {savedPlanId ? "Plan saved" : "Save this plan for the week"}
              </button>
            </div>
          </div>
        )}
        {activeAdjustments.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-bold tracking-widest text-[var(--dim)] uppercase">Active plans this block</p>
            {activeAdjustments.map((a) => {
              let title = a.kind;
              try {
                title = (JSON.parse(a.planJson) as { title?: string }).title ?? a.kind;
              } catch {
                title = a.kind;
              }
              return (
                <div key={a.id} className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-alt)] px-3 py-2">
                  <p className="text-sm font-semibold text-[var(--text)]">
                    {title} <span className="font-normal text-[var(--dim)]">· week of {fmtShort(a.weekStart)}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => dismissAdjustment.mutate(a.id)}
                    className="shrink-0 px-2 py-1 text-sm font-bold text-[var(--dim)]"
                  >
                    Dismiss
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="mb-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-sm">
        <h2 className="font-display text-base font-bold text-[var(--text)]">Tests — baseline, then re-test</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          Log each test once to set your baseline, then re-test every 4–6 weeks. The change
          against baseline — not the absolute number — sets the next block.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-xs font-bold tracking-wide text-[var(--dim)] uppercase" htmlFor="coach-test-kind">
            Test
            <select
              id="coach-test-kind"
              value={testKind}
              onChange={(e) => {
                // A result is only valid for the kind it was typed
                // under (e.g. a 5K "28:30" is not a Bench 5RM), so
                // changing kind clears the field and any error and
                // re-validates from empty for the new kind.
                setTestKind(e.target.value as FitnessTestKind);
                setTestValue("");
                setTestError(null);
              }}
              className="mt-1 block rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-sm font-semibold text-[var(--text)] normal-case"
            >
              {FITNESS_TESTS.map((t) => (
                <option key={t.kind} value={t.kind}>
                  {t.label} ({t.unit})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold tracking-wide text-[var(--dim)] uppercase" htmlFor="coach-test-value">
            Result
            <input
              id="coach-test-value"
              value={testValue}
              onChange={(e) => {
                setTestValue(e.target.value);
                if (testError) setTestError(null);
              }}
              placeholder={testKind === "run-5k" ? "24:30" : "e.g. 135"}
              inputMode="decimal"
              className="mt-1 block w-28 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-3 py-2 text-sm tabular-nums text-[var(--text)] normal-case"
            />
          </label>
          <button
            type="button"
            onClick={() => saveTest.mutate()}
            className="rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--accent-ink)]"
          >
            Log test
          </button>
        </div>
        {testError && (
          <p className="mt-2 text-sm font-semibold text-[var(--danger)]" role="alert">{testError}</p>
        )}
        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
          {FITNESS_TESTS.find((t) => t.kind === testKind)?.how}
        </p>
        {FITNESS_TESTS.map((t) => {
          const rows = testsByKind.get(t.kind) ?? [];
          if (rows.length === 0) return null;
          const baseline = rows[0]!;
          const latest = rows[rows.length - 1]!;
          const delta = rows.length > 1 ? testDeltaPct(t.kind, baseline.value, latest.value) : null;
          const due = testDue(latest.date, todayKey());
          return (
            <div key={t.kind} className="mt-3 border-t border-[var(--border)] pt-3">
              <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm font-semibold text-[var(--text)]">
                <span>{t.label}</span>
                <span className="tabular-nums">
                  {formatTestValue(t.kind, latest.value)} {t.unit}
                  {delta !== null && (
                    <span className="ml-2 text-[var(--dim)]">
                      {delta >= 0 ? "+" : ""}{delta}% vs baseline ({formatTestValue(t.kind, baseline.value)})
                    </span>
                  )}
                </span>
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">
                {nextBlockAdvice(t.kind, baseline.value, latest.value)}
                {due ? " Re-test due — it has been over 5 weeks." : ""}
              </p>
            </div>
          );
        })}
        {[...testsByKind.keys()].length === 0 && (
          <p className="mt-3 text-sm text-[var(--dim)]">No tests logged yet. Start with one — the 5K or a main-lift 5RM.</p>
        )}
      </section>
    </div>
  );
}

// ---------- app ----------

type Tab = "train" | "history" | "program" | "coach";
type Zoom = "day" | "week" | "program";

export function App() {
  const state = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const coachingQuery = useQuery({
    queryKey: ["coaching"],
    queryFn: () => api.getCoachingState({}),
  });
  const coaching = coachingQuery.data ?? null;
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("train");
  const [setupOpen, setSetupOpen] = useState(false);
  // Zoom level inside the Train tab: day is the default view, week is
  // one step back, program (12 weeks) is one more step back.
  const [zoom, setZoom] = useState<Zoom>("day");
  // Warm light is the default (see theme.css); dark is an opt-in the user
  // controls, remembered across visits.
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      return window.localStorage.getItem("workout-tracker-theme") === "dark"
        ? "dark"
        : "light";
    } catch {
      return "light";
    }
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("workout-tracker-theme", theme);
    } catch {
      // Storage unavailable — the toggle still applies for this visit.
    }
  }, [theme]);

  const startDate = state.data?.startDate ?? todayKey();
  const profile: Profile | null = state.data?.profile ?? null;
  const routine: Routine | null = state.data?.routine ?? null;
  const schedule: readonly number[] = profile?.schedule ?? LEGACY_SCHEDULE;
  const plannedPerWeek = profile?.trainingDays.length ?? 5;
  // A new person (no profile yet) gets the conversational setup
  // first. An existing install carries a legacy profile and goes
  // straight to its program, untouched.
  const needsSetup = !!state.data && (!profile || !profile.onboarded);
  const blockLength: BlockLength =
    state.data?.blockLength === 16 || state.data?.blockLength === 20
      ? state.data.blockLength
      : 12;
  const programVersion: ProgramVersion =
    state.data?.programVersion === 1 ? 1 : 2;

  // Keep the stored comprehensive exercise list in step with the
  // program template: rebuild it from program.ts and sync it to the
  // local database whenever its hash differs from the stored one.
  const queryClient = useQueryClient();
  const catalogPayload = useMemo(
    () => buildExerciseCatalog(programVersion),
    [programVersion],
  );
  const catalogState = useQuery({
    queryKey: ["exercise-catalog"],
    queryFn: () => api.getExerciseCatalog({}),
  });
  const syncCatalog = useMutation({
    mutationFn: async () => await api.syncExerciseCatalog(catalogPayload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["exercise-catalog"] }),
  });
  const syncCatalogRef = useRef(syncCatalog.mutate);
  syncCatalogRef.current = syncCatalog.mutate;
  useEffect(() => {
    if (catalogState.data && catalogState.data.hash !== catalogPayload.hash) {
      syncCatalogRef.current();
    }
  }, [catalogState.data, catalogPayload.hash]);

  useEffect(() => {
    if (state.data && selected === null) {
      const t = todayKey();
      setSelected(t >= state.data.startDate ? t : state.data.startDate);
    }
  }, [state.data, selected]);

  const sessions = state.data?.sessions ?? [];
  const adhoc = state.data?.adhoc ?? [];
  const assignments: AssignmentMap = useMemo(
    () => new Map((state.data?.assignments ?? []).map((a) => [a.date, a.dayIndex])),
    [state.data?.assignments],
  );
  const sel = selected ?? todayKey();

  // Swipe left / right in the day view moves to the next / previous
  // day, so checking another day's workout never needs the Week view.
  // The sheet itself never moves. An earlier version dragged the
  // whole sheet with the finger: the page underneath fought the drag
  // (no touch-action, so the browser scrolled while JS translated),
  // and the sheet sliding sideways pushed the document into
  // horizontal overflow, panning the webview and exposing a dark
  // strip beside the sheet. Now the gesture area is touch-action:
  // pan-y (vertical scrolling stays native, horizontal drags are
  // delivered cleanly) and the app root clips horizontal overflow,
  // so nothing but the indicator can move sideways. The indicator is
  // an edge tag that slides in from the side the finger is heading
  // toward as the drag progresses, names the day it will open, and
  // turns accent-coloured past the release point; let go early and
  // it slides back out, nothing changed. On release past the point
  // the day changes and the incoming sheet fades/slides in a short
  // distance. A clear horizontal drag only: mostly-vertical movement
  // is a scroll, and a touch that starts in a text field is editing.
  // The tag is anchored to the viewport (position: fixed at the top
  // of the screen, aligned to the content column), never to the
  // sheet: it used to sit at the top of the sheet, so once the user
  // had scrolled down, a swipe started with the tag off-screen above
  // and the note never showed. Fixed anchoring keeps it in exactly
  // the same place at any scroll depth.
  const SWIPE_MIN = 64;
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const tagRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLParagraphElement | null>(null);
  const tagTimerRef = useRef<number | null>(null);
  const touchRef = useRef<{
    x: number;
    y: number;
    dx: number;
    locked: boolean;
  } | null>(null);
  const [dragDir, setDragDir] = useState<0 | 1 | -1>(0);
  const [dragHot, setDragHot] = useState(false);
  const navDirRef = useRef(1);
  const prevSelRef = useRef<string | null>(null);
  const nudgedRef = useRef(false);

  const goToDay = (key: string) => {
    navDirRef.current = key > sel ? 1 : -1;
    setSelected(key);
  };

  // Ends a drag. Committing clears the tag at once (the day change
  // brings its own slide-in); letting go early animates the tag back
  // off its edge first, then unmounts it.
  const endDrag = (commit: boolean) => {
    touchRef.current = null;
    if (tagTimerRef.current !== null) {
      window.clearTimeout(tagTimerRef.current);
      tagTimerRef.current = null;
    }
    const el = tagRef.current;
    if (
      !commit &&
      el &&
      dragDir !== 0 &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const off = dragDir === 1 ? 120 : -120;
      el.animate(
        [
          { transform: el.style.transform || "translateX(0%)", opacity: el.style.opacity || "1" },
          { transform: `translateX(${off}%)`, opacity: "0" },
        ],
        { duration: 180, easing: "ease-out" },
      );
      tagTimerRef.current = window.setTimeout(() => {
        tagTimerRef.current = null;
        setDragDir(0);
        setDragHot(false);
      }, 190);
      return;
    }
    setDragDir(0);
    setDragHot(false);
  };

  const onDayTouchStart = (e: ReactTouchEvent) => {
    // A new touch supersedes a tag still sliding out from the last one.
    if (tagTimerRef.current !== null) {
      window.clearTimeout(tagTimerRef.current);
      tagTimerRef.current = null;
      setDragDir(0);
      setDragHot(false);
    }
    tagRef.current?.getAnimations().forEach((a) => a.cancel());
    const target = e.target as HTMLElement | null;
    if (target?.closest("input, textarea, select")) {
      touchRef.current = null;
      return;
    }
    const t = e.touches[0];
    touchRef.current = t
      ? { x: t.clientX, y: t.clientY, dx: 0, locked: false }
      : null;
  };
  const onDayTouchMove = (e: ReactTouchEvent) => {
    const s = touchRef.current;
    const t = e.touches[0];
    if (!s || !t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (!s.locked) {
      // Not clearly horizontal yet: stay out of the way of scrolling.
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      s.locked = true;
    }
    s.dx = dx;
    const dir: 0 | 1 | -1 = dx < 0 ? 1 : dx > 0 ? -1 : 0;
    if (dir !== dragDir) setDragDir(dir);
    const hot = Math.abs(dx) >= SWIPE_MIN;
    if (hot !== dragHot) setDragHot(hot);
    // The tag tracks the finger directly on the element, so dragging
    // never waits on a React re-render.
    const el = tagRef.current;
    if (el && dir !== 0) {
      const p = Math.min(1, Math.abs(dx) / SWIPE_MIN);
      el.style.transform = `translateX(${dir === 1 ? (1 - p) * 120 : -(1 - p) * 120}%)`;
      el.style.opacity = String(0.35 + 0.65 * p);
    }
  };
  const onDayTouchEnd = (e: ReactTouchEvent) => {
    const s = touchRef.current;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t ? t.clientX - s.x : s.dx;
    const dy = t ? t.clientY - s.y : 0;
    const go =
      s.locked &&
      Math.abs(dx) >= SWIPE_MIN &&
      Math.abs(dx) >= Math.abs(dy) * 1.2;
    if (go) {
      navDirRef.current = dx < 0 ? 1 : -1;
      endDrag(true);
      setSelected(toKey(addDays(parseKey(sel), dx < 0 ? 1 : -1)));
    } else {
      endDrag(false);
    }
  };
  const onDayTouchCancel = () => endDrag(false);

  // When the shown day changes, the new sheet fades in with a short
  // slide from the side it came from (next day from the right,
  // previous from the left). On the first show, the hint line under
  // the sheet gives one small left-right wiggle instead: the hint is
  // what moves now, never the sheet.
  useEffect(() => {
    if (tab !== "train" || zoom !== "day") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (prevSelRef.current === null) {
      prevSelRef.current = sel;
      if (!nudgedRef.current) {
        nudgedRef.current = true;
        const timer = window.setTimeout(() => {
          hintRef.current?.animate(
            [
              { transform: "translateX(0px)" },
              { transform: "translateX(-7px)", offset: 0.35 },
              { transform: "translateX(0px)", offset: 0.65 },
              { transform: "translateX(5px)", offset: 0.85 },
              { transform: "translateX(0px)" },
            ],
            { duration: 650, easing: "ease-in-out" },
          );
        }, 700);
        return () => window.clearTimeout(timer);
      }
      return;
    }
    if (prevSelRef.current === sel) return;
    prevSelRef.current = sel;
    const el = sheetRef.current;
    if (!el) return;
    el.animate(
      [
        {
          transform: `translateX(${navDirRef.current * 28}px)`,
          opacity: "0.25",
        },
        { transform: "translateX(0px)", opacity: "1" },
      ],
      { duration: 260, easing: "ease-out" },
    );
  }, [sel, tab, zoom]);
  const calPos = positionFor(sel, startDate, blockLength);
  const weekPlan = applyRoutine(
    getWeekPlan(calPos.week, calPos.cycle, blockLength, programVersion),
    routine,
  );
  const weekStart = weekStartOf(parseKey(sel));
  // Day swaps: the template day that actually runs on the selected date
  // (its own weekday unless a swap moved another day onto it). Sessions
  // are saved against that template day, so a swap moves the workout,
  // logs included, not just the label.
  const assigned = assignedIndexFor(assignments, sel, schedule);
  const pos: Pos = { ...calPos, dayIndex: assigned };
  const plan =
    assigned <= 4 ? (weekPlan[assigned] ?? null) : getRestDayPlan(assigned);
  const session = sessions.find((s) => s.date === sel);
  const phase = phaseForWeek(calPos.week, calPos.cycle, blockLength);
  // The This Week card shows all seven days of the Sun–Sat week,
  // Sunday first: training days wherever swaps have placed them, and
  // the two rest days labelled Rest.
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const key = toKey(addDays(weekStart, i));
    const a = assignedIndexFor(assignments, key, schedule);
    return {
      key,
      d: addDays(weekStart, i),
      assigned: a,
      dayPlan: a <= 4 ? (weekPlan[a] ?? getRestDayPlan(a)) : getRestDayPlan(a),
      kind: (a > 4 ? "Rest" : isStrengthTemplate(a) ? "Strength" : "Run") as
        | "Strength"
        | "Run"
        | "Rest",
    };
  });
  const swappedFromShort =
    assigned !== defaultIndexFor(sel, schedule)
      ? assigned <= 4
        ? (weekPlan[assigned]?.short ?? null)
        : "a rest day"
      : null;

  // The day a swipe in progress is heading to, for the edge tag that
  // names it while the finger is still down.
  const dragKey =
    dragDir === 1
      ? toKey(addDays(parseKey(sel), 1))
      : dragDir === -1
        ? toKey(addDays(parseKey(sel), -1))
        : null;
  const dragTitle = dragKey
    ? planTitleFor(dragKey, assignedIndexFor(assignments, dragKey, schedule), startDate, blockLength, routine)
    : "";

  const headerTitle =
    tab === "train" && zoom === "week"
      ? `Week ${calPos.week}`
      : tab === "train" && zoom === "program"
        ? "Goal Blocks"
        : plan
          ? plan.title
          : "Rest Day";
  const headerSub =
    tab === "train" && zoom === "week"
      ? `${fmtShort(toKey(weekStart))} – ${fmtShort(toKey(addDays(weekStart, 6)))}`
      : tab === "train" && zoom === "program"
        ? `Block ${calPos.cycle} · ${blockLength} weeks, then the next block`
        : `${fmtDate(sel)}${plan ? ` · ${plan.focus}` : ""}${swappedFromShort ? ` · Swapped from ${swappedFromShort}` : ""}`;

  return (
    <div className="min-h-screen overflow-x-clip bg-[var(--bg)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-2xl px-4 pb-10">
        {state.isPending || selected === null ? (
          <p className="py-16 text-center text-sm text-[var(--dim)]">Loading your program…</p>
        ) : state.error ? (
          <p className="py-16 text-center text-sm text-[var(--danger)]">
            Couldn't load your workouts. Pull to retry in a moment.
          </p>
        ) : needsSetup || setupOpen ? (
          <OnboardingChat
            profile={profile}
            firstRun={needsSetup}
            onDone={() => {
              setSetupOpen(false);
              setTab("train");
              setZoom("day");
              setSelected(todayKey());
            }}
            onCancel={needsSetup ? undefined : () => setSetupOpen(false)}
          />
        ) : (
          <>
            <header className="pb-3 pt-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--dim)]">
                  Block {pos.cycle} · Week {pos.week} of {blockLength} · {phase.name}
                  {isDeloadWeek(pos.week, blockLength) ? " · Deload" : ""}
                </p>
                <button
                  type="button"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  aria-pressed={theme === "dark"}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--text)]"
                >
                  {theme === "dark" ? <SunIcon /> : <MoonIcon />}
                  {theme === "dark" ? "Light" : "Dark"}
                </button>
              </div>
              <div className="mt-1 flex items-start justify-between gap-3">
                <h1 className="font-display min-w-0 text-3xl font-extrabold leading-tight text-[var(--text)]">
                  {headerTitle}
                </h1>
                {tab === "train" && zoom === "day" && plan && assigned <= 4 && (
                  <PlaylistButtons
                    dayIndex={plan.dayIndex}
                    week={pos.week}
                    cycle={pos.cycle}
                    dateKey={sel}
                    profile={profile}
                  />
                )}
              </div>
              {tab === "train" && zoom === "day" ? (
                <>
                  <p className="mt-1 text-base text-[var(--dim)]">{fmtDate(sel)}</p>
                  {(plan || swappedFromShort) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {assigned > 4 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--done-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--done-dim)]">
                          <MoonSmallIcon size={11} /> Rest day
                        </span>
                      )}
                      {plan?.focus
                        .split("·")
                        .map((part) => part.trim())
                        .filter(Boolean)
                        .map((part, i) => (
                          <span
                            key={`${part}-${i}`}
                            className="rounded-full bg-[var(--surface-alt)] px-2.5 py-1 text-[11px] font-bold text-[var(--text)]"
                          >
                            {part}
                          </span>
                        ))}
                      {swappedFromShort && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-dim)]">
                          <SwapIcon /> from {swappedFromShort}
                        </span>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p className="mt-1 text-base text-[var(--dim)]">{headerSub}</p>
              )}
            </header>

            <nav className="mb-4 flex gap-1 rounded-full bg-[var(--surface-alt)] p-1" aria-label="Views">
              {(
                [
                  ["train", "Train"],
                  ["history", "History"],
                  ["program", "Program"],
                  ["coach", "Coach"],
                ] as [Tab, string][]
              ).map(([t, label]) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  aria-pressed={tab === t}
                  className={`flex-1 rounded-full px-4 py-2 font-display text-sm font-bold ${
                    tab === t
                      ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                      : "text-[var(--dim)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            {tab === "train" && zoom === "day" && (
              <>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom("week")}
                    aria-label="Zoom out to this week"
                    className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]"
                  >
                    <BackIcon /> Week
                  </button>
                  {sel !== todayKey() && (
                    <button
                      type="button"
                      onClick={() => goToDay(todayKey())}
                      className="px-3 py-2 text-sm font-bold text-[var(--accent-dim)]"
                    >
                      Back to today
                    </button>
                  )}
                </div>

                <div
                  ref={sheetRef}
                  className="relative [touch-action:pan-y]"
                  onTouchStart={onDayTouchStart}
                  onTouchMove={onDayTouchMove}
                  onTouchEnd={onDayTouchEnd}
                  onTouchCancel={onDayTouchCancel}
                >
                  {dragKey && (
                    // Viewport-anchored shell: fixed to the top of the
                    // screen and centred on the content column, so the
                    // tag shows in the same place no matter how far
                    // the sheet is scrolled. The tag itself still
                    // slides in from its edge with the drag.
                    <div className="pointer-events-none fixed inset-x-0 top-0 z-50">
                      <div className="relative mx-auto w-full max-w-2xl">
                        <div
                          ref={tagRef}
                          aria-hidden="true"
                          style={(() => {
                            const p = Math.min(
                              1,
                              Math.abs(touchRef.current?.dx ?? 0) / SWIPE_MIN,
                            );
                            return {
                              top: "max(0.75rem, env(safe-area-inset-top, 0px))",
                              transform: `translateX(${dragDir === 1 ? (1 - p) * 120 : -(1 - p) * 120}%)`,
                              opacity: 0.35 + 0.65 * p,
                            };
                          })()}
                          className={`pointer-events-none absolute max-w-[70%] rounded-xl px-3 py-2 text-xs font-bold shadow-md ${
                            dragDir === 1 ? "right-4 text-right" : "left-4"
                          } ${
                            dragHot
                              ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                              : "bg-[var(--text)] text-[var(--bg)]"
                          }`}
                        >
                          {dragDir === 1 ? "Next day ›" : "‹ Previous day"}
                          <span className="block font-semibold opacity-80">
                            {weekdayLong(dragKey)}, {fmtShort(dragKey)} · {dragTitle}
                          </span>
                          {dragHot && <span className="block">Release to open</span>}
                        </div>
                      </div>
                    </div>
                  )}
                  <WeekProgressCard
                    weekStart={weekStart}
                    weekDays={weekDays}
                    sessions={sessions}
                    selectedKey={sel}
                    assignments={assignments}
                    startDate={startDate}
                    blockLength={blockLength}
                    onPick={goToDay}
                    schedule={schedule}
                    routine={routine}
                  />

                  <DaySheet
                    dateKey={sel}
                    pos={pos}
                    plan={plan}
                    session={session}
                    sessions={sessions}
                    adhoc={adhoc.filter((a) => a.date === sel)}
                    beforeStart={sel < startDate}
                    startDate={startDate}
                    profile={profile}
                    plannedPerWeek={plannedPerWeek}
                    coaching={coaching}
                  />
                </div>
                <p
                  ref={hintRef}
                  className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--dim)]"
                >
                  <BackIcon /> Swipe for the day before or after <ForwardIcon />
                </p>
              </>
            )}

            {tab === "train" && zoom === "week" && (
              <>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom("program")}
                    aria-label="Zoom out to all weeks in this goal block"
                    className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]"
                  >
                    <BackIcon /> All weeks
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom("day")}
                    aria-label="Zoom in to the day view"
                    className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]"
                  >
                    Day <ForwardIcon />
                  </button>
                </div>
                <WeekView
                  weekStart={weekStart}
                  pos={calPos}
                  weekPlan={weekPlan}
                  sessions={sessions}
                  adhoc={adhoc}
                  assignments={assignments}
                  startDate={startDate}
                  blockLength={blockLength}
                  onOpenDay={(key) => {
                    goToDay(key);
                    setZoom("day");
                  }}
                  onShiftWeek={(dir) =>
                    setSelected(toKey(addDays(parseKey(sel), dir * 7)))
                  }
                  schedule={schedule}
                  routine={routine}
                />
              </>
            )}

            {tab === "train" && zoom === "program" && (
              <>
                <div className="mb-4 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom("week")}
                    aria-label="Zoom in to the week view"
                    className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--text)]"
                  >
                    Week <ForwardIcon />
                  </button>
                </div>
                <ProgramZoomView
                  startDate={startDate}
                  currentPos={calPos}
                  sessions={sessions}
                  blockLength={blockLength}
                  plannedPerWeek={plannedPerWeek}
                  onOpenWeek={(weekStartKey) => {
                    setSelected(weekStartKey);
                    setZoom("week");
                  }}
                />
              </>
            )}

            {tab === "coach" && (
              <CoachView
                sessions={sessions}
                coaching={coaching}
                startDate={startDate}
                blockLength={blockLength}
                profile={profile}
              />
            )}
            {tab === "history" && <HistoryView sessions={sessions} adhoc={adhoc} startDate={startDate} />}
            {tab === "program" && (
              <ProgramView
                startDate={startDate}
                blockLength={blockLength}
                programVersion={programVersion}
                profile={profile}
                routine={routine}
                onRedoSetup={() => setSetupOpen(true)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
