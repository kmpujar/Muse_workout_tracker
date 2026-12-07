// Conversational first-run setup. Not a form: one natural question
// at a time, answered with quick-reply chips or their own words,
// building to a summary of the week those answers produce. The same
// answers can be gathered by Muse in conversation and saved with
// the completeProfile action; this is the in-app path for someone
// who opens the tracker first. Nothing is pre-filled with anyone
// else's goals, issues, or music.
//
// These six questions are only the first half. No program is given
// until the analysis is done: after this chat, Muse must ask the
// follow-ups the analysis needs (running baseline, sports,
// facility), analyse the person's goals against docs/research/
// (whole-body audit, science check, gaps and conflicts between
// goals), write that analysis down with its sources, and only then
// build the personalised routine from the exercise database. See
// README.md ("How the program is selected") and RESEARCH.md.

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import {
  EXPERIENCE_LEVELS,
  GOALS,
  ISSUES,
  MUSIC_GENRES,
  TEMPLATE_TITLES,
  WEEKDAYS,
  buildSchedule,
  labelFor,
  type ExperienceId,
  type GoalId,
  type IssueId,
  type MusicGenreId,
  type Profile,
} from "./profile";

const FIELDS = actionFields<typeof Actions>();

interface Answers {
  displayName: string;
  goals: GoalId[];
  goalNote: string;
  issues: IssueId[];
  issueNote: string;
  trainingDays: number[];
  experience: ExperienceId | "";
  musicGenres: MusicGenreId[];
  musicNote: string;
  playlistUrl: string;
}

const EMPTY: Answers = {
  displayName: "",
  goals: [],
  goalNote: "",
  issues: [],
  issueNote: "",
  trainingDays: [],
  experience: "",
  musicGenres: [],
  musicNote: "",
  playlistUrl: "",
};

function answersFrom(profile: Profile | null): Answers {
  if (!profile || profile.legacy) return { ...EMPTY };
  return {
    displayName: profile.displayName,
    goals: profile.goals.filter((g): g is GoalId =>
      GOALS.some((o) => o.id === g),
    ),
    goalNote: profile.goalNote,
    issues: profile.issues.filter((i): i is IssueId =>
      ISSUES.some((o) => o.id === i),
    ),
    issueNote: profile.issueNote,
    trainingDays: [...profile.trainingDays],
    experience: EXPERIENCE_LEVELS.some((o) => o.id === profile.experience)
      ? (profile.experience as ExperienceId)
      : "",
    musicGenres: profile.musicGenres.filter((g): g is MusicGenreId =>
      MUSIC_GENRES.some((o) => o.id === g),
    ),
    musicNote: profile.musicNote,
    playlistUrl: profile.playlistUrl,
  };
}

const QUESTIONS = [
  "Hey — glad you're here. What should I call you?",
  "What are you training for? Pick as many as fit, or tell me in your own words.",
  "Anything I should train around? Knees, back, shoulders — or nothing at all.",
  "Which days can you actually train? Pick 3 to 5. Spread out beats bunched up.",
  "How would you describe where you're starting from?",
  "Last one — what do you want in your ears while you train?",
] as const;

function sundayKeyOfToday(): string {
  const now = new Date();
  const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  sunday.setDate(sunday.getDate() - sunday.getDay());
  const m = String(sunday.getMonth() + 1).padStart(2, "0");
  const d = String(sunday.getDate()).padStart(2, "0");
  return `${sunday.getFullYear()}-${m}-${d}`;
}

function toggle<T extends string>(list: T[], id: T, exclusive?: T): T[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  if (exclusive && id === exclusive) return [exclusive];
  return [...list.filter((x) => x !== exclusive), id];
}

export function OnboardingChat({
  profile,
  firstRun,
  onDone,
  onCancel,
}: {
  profile: Profile | null;
  firstRun: boolean;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<Answers>(() => answersFrom(profile));
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async (a: Answers) =>
      await api.completeProfile({
        displayName: a.displayName.trim(),
        goals: a.goals,
        goalNote: a.goalNote.trim(),
        issues: a.issues,
        issueNote: a.issueNote.trim(),
        trainingDays: a.trainingDays,
        experience: a.experience || "unspecified",
        musicGenres: a.musicGenres,
        musicNote: a.musicNote.trim(),
        playlistUrl: a.playlistUrl.trim(),
        startDate: sundayKeyOfToday(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      onDone();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Could not save. Try again."),
  });

  const schedule = useMemo(
    () => buildSchedule(answers.trainingDays, answers.goals),
    [answers.trainingDays, answers.goals],
  );

  const answerSummary = (i: number): string => {
    switch (i) {
      case 0:
        return answers.displayName.trim() || "No name — that's fine";
      case 1:
        return (
          [
            ...answers.goals.map((g) => labelFor(GOALS, g)),
            answers.goalNote.trim(),
          ]
            .filter(Boolean)
            .join(" · ") || "—"
        );
      case 2:
        return (
          [
            ...answers.issues.map((x) => labelFor(ISSUES, x)),
            answers.issueNote.trim(),
          ]
            .filter(Boolean)
            .join(" · ") || "—"
        );
      case 3:
        return answers.trainingDays
          .map((d) => WEEKDAYS[d]?.slice(0, 3) ?? "")
          .join(", ");
      case 4:
        return labelFor(EXPERIENCE_LEVELS, answers.experience);
      case 5:
        return (
          [
            ...answers.musicGenres.map((g) => labelFor(MUSIC_GENRES, g)),
            answers.musicNote.trim(),
            answers.playlistUrl.trim() ? "My own playlist" : "",
          ]
            .filter(Boolean)
            .join(" · ") || "—"
        );
      default:
        return "";
    }
  };

  const canContinue = (): boolean => {
    switch (step) {
      case 0:
        return true; // name is optional
      case 1:
        return answers.goals.length > 0 || answers.goalNote.trim().length > 0;
      case 2:
        return answers.issues.length > 0;
      case 3:
        return answers.trainingDays.length >= 3 && answers.trainingDays.length <= 5;
      case 4:
        return answers.experience.length > 0;
      case 5:
        return answers.musicGenres.length > 0 || answers.playlistUrl.trim().length > 0;
      default:
        return true;
    }
  };

  const continueHint = (): string | null => {
    if (canContinue()) return null;
    switch (step) {
      case 1:
        return "Pick at least one, or write your own.";
      case 2:
        return "Pick one — “Nothing” counts.";
      case 3:
        return answers.trainingDays.length < 3
          ? `Pick ${3 - answers.trainingDays.length} more day${answers.trainingDays.length === 2 ? "" : "s"}.`
          : "Five is the most this program holds. Drop one.";
      case 4:
        return "Pick the closest one.";
      case 5:
        return "Pick a taste, paste your playlist, or choose No music.";
      default:
        return null;
    }
  };

  const chipClass = (selected: boolean) =>
    `rounded-full px-4 py-2.5 text-sm font-bold ${
      selected
        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
    }`;

  const inputClass =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base text-[var(--text)]";

  const skipSetup = () => {
    setError(null);
    save.mutate({
      ...EMPTY,
      trainingDays: [1, 2, 3, 4, 5],
      issues: ["none"],
      musicGenres: ["none"],
    });
  };

  return (
    <section aria-label="Personal setup" className="py-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-widest text-[var(--dim)] uppercase">
          {step < QUESTIONS.length
            ? `Setting up · question ${step + 1} of ${QUESTIONS.length}`
            : "Setting up · your week"}
        </p>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-2 py-1 text-sm font-bold text-[var(--accent-dim)]"
          >
            Cancel
          </button>
        )}
      </div>
      <div className="mt-2 flex gap-1.5" aria-hidden="true">
        {QUESTIONS.map((_, i) => (
          <span
            key={i}
            className="h-1.5 flex-1 rounded-full"
            style={{
              background:
                i < step || step >= QUESTIONS.length
                  ? "var(--done)"
                  : i === step
                    ? "var(--accent)"
                    : "var(--surface-alt)",
            }}
          />
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {QUESTIONS.slice(0, Math.min(step + 1, QUESTIONS.length)).map((q, i) => (
          <div key={q}>
            <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-[var(--surface)] px-4 py-3 shadow-sm">
              <p className="text-base leading-relaxed text-[var(--text)]">{q}</p>
            </div>
            {i < step && (
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  aria-label={`Change your answer: ${answerSummary(i)}`}
                  className="max-w-[88%] rounded-2xl rounded-br-md bg-[var(--accent)] px-4 py-3 text-left text-base font-semibold text-[var(--accent-ink)]"
                >
                  {answerSummary(i)}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {step < QUESTIONS.length ? (
        <div className="mt-5">
          {step === 0 && (
            <div>
              <label htmlFor="setup-name" className="sr-only">
                What should I call you?
              </label>
              <input
                id="setup-name"
                {...FIELDS.completeProfile.displayName}
                value={answers.displayName}
                onChange={(e) => setAnswers({ ...answers, displayName: e.target.value })}
                placeholder="Your name, or leave it blank"
                autoComplete="given-name"
                className={inputClass}
              />
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Your goals">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={answers.goals.includes(g.id)}
                    onClick={() =>
                      setAnswers({ ...answers, goals: toggle(answers.goals, g.id) })
                    }
                    className={chipClass(answers.goals.includes(g.id))}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <label htmlFor="setup-goal-note" className="sr-only">
                Your goal in your own words
              </label>
              <input
                id="setup-goal-note"
                {...FIELDS.completeProfile.goalNote}
                value={answers.goalNote}
                onChange={(e) => setAnswers({ ...answers, goalNote: e.target.value })}
                placeholder="Or in your own words — e.g. hike bigger mountains"
                className={`${inputClass} mt-3`}
              />
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Issues to train around">
                {ISSUES.map((issue) => (
                  <button
                    key={issue.id}
                    type="button"
                    aria-pressed={answers.issues.includes(issue.id)}
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        issues: toggle(answers.issues, issue.id, "none"),
                      })
                    }
                    className={chipClass(answers.issues.includes(issue.id))}
                  >
                    {issue.label}
                  </button>
                ))}
              </div>
              <label htmlFor="setup-issue-note" className="sr-only">
                Anything else about it
              </label>
              <input
                id="setup-issue-note"
                {...FIELDS.completeProfile.issueNote}
                value={answers.issueNote}
                onChange={(e) => setAnswers({ ...answers, issueNote: e.target.value })}
                placeholder="Anything else Muse should know? (optional)"
                className={`${inputClass} mt-3`}
              />
              <p className="mt-2 text-sm text-[var(--dim)]">
                This shapes your defaults — low-impact versions, swaps, guidance. It is
                not a diagnosis; sharp or worsening pain is a clinician's call.
              </p>
            </div>
          )}

          {step === 3 && (
            <div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Training days">
                {WEEKDAYS.map((day, i) => (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={answers.trainingDays.includes(i)}
                    aria-label={day}
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        trainingDays: answers.trainingDays.includes(i)
                          ? answers.trainingDays.filter((d) => d !== i)
                          : [...answers.trainingDays, i].sort((a, b) => a - b),
                      })
                    }
                    className={chipClass(answers.trainingDays.includes(i))}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
              {answers.trainingDays.length >= 3 && (
                <ul className="mt-4 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-1">
                  {WEEKDAYS.map((day, i) => {
                    const template = schedule[i] ?? 5;
                    return (
                      <li key={day} className="flex items-baseline justify-between gap-3 py-2">
                        <span className="text-sm font-bold text-[var(--text)]">{day}</span>
                        <span
                          className={`text-sm ${template <= 4 ? "font-semibold text-[var(--text)]" : "text-[var(--dim)]"}`}
                        >
                          {template <= 4 ? TEMPLATE_TITLES[template] : "Rest"}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-2" role="group" aria-label="Your experience">
              {EXPERIENCE_LEVELS.map((level) => (
                <button
                  key={level.id}
                  type="button"
                  aria-pressed={answers.experience === level.id}
                  onClick={() => {
                    setAnswers({ ...answers, experience: level.id });
                    setStep(5);
                  }}
                  className={`block w-full rounded-2xl px-4 py-3 text-left ${
                    answers.experience === level.id
                      ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
                  }`}
                >
                  <span className="font-display text-sm font-bold">{level.label}</span>
                  <span
                    className={`mt-0.5 block text-sm ${
                      answers.experience === level.id ? "" : "text-[var(--dim)]"
                    }`}
                  >
                    {level.detail}
                  </span>
                </button>
              ))}
            </div>
          )}

          {step === 5 && (
            <div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Your music taste">
                {MUSIC_GENRES.map((genre) => (
                  <button
                    key={genre.id}
                    type="button"
                    aria-pressed={answers.musicGenres.includes(genre.id)}
                    onClick={() =>
                      setAnswers({
                        ...answers,
                        musicGenres: toggle(answers.musicGenres, genre.id, "none"),
                      })
                    }
                    className={chipClass(answers.musicGenres.includes(genre.id))}
                  >
                    {genre.label}
                  </button>
                ))}
              </div>
              {answers.musicGenres.includes("something-else") && (
                <>
                  <label htmlFor="setup-music-note" className="sr-only">
                    What do you listen to?
                  </label>
                  <input
                    id="setup-music-note"
                    {...FIELDS.completeProfile.musicNote}
                    value={answers.musicNote}
                    onChange={(e) => setAnswers({ ...answers, musicNote: e.target.value })}
                    placeholder="What do you listen to?"
                    className={`${inputClass} mt-3`}
                  />
                </>
              )}
              <label htmlFor="setup-playlist" className="sr-only">
                Your own Spotify or Apple Music playlist link
              </label>
              <input
                id="setup-playlist"
                {...FIELDS.completeProfile.playlistUrl}
                value={answers.playlistUrl}
                onChange={(e) => setAnswers({ ...answers, playlistUrl: e.target.value })}
                placeholder="Your own Spotify / Apple Music playlist link (optional)"
                inputMode="url"
                className={`${inputClass} mt-3`}
              />
              <p className="mt-2 text-sm text-[var(--dim)]">
                Your playlist wins over the built-in picks. Yours, not anyone else's.
              </p>
            </div>
          )}

          {continueHint() && (
            <p className="mt-3 text-sm font-semibold text-[var(--dim)]" role="status">
              {continueHint()}
            </p>
          )}
          <div className="mt-4 flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-3 font-display text-sm font-bold text-[var(--text)]"
              >
                Back
              </button>
            )}
            {step !== 4 && (
              <button
                type="button"
                disabled={!canContinue()}
                onClick={() => setStep(step + 1)}
                className="flex-1 rounded-full bg-[var(--accent)] px-5 py-3 font-display text-base font-bold text-[var(--accent-ink)] disabled:opacity-40"
              >
                Continue
              </button>
            )}
          </div>
          {firstRun && step === 0 && (
            <button
              type="button"
              disabled={save.isPending}
              onClick={skipSetup}
              className="mt-4 w-full py-2 text-sm font-semibold text-[var(--dim)] underline disabled:opacity-50"
            >
              Skip setup — standard Mon–Fri week, no music picks
            </button>
          )}
        </div>
      ) : (
        <div className="mt-5">
          <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-[var(--surface)] px-4 py-3 shadow-sm">
            <p className="text-base leading-relaxed text-[var(--text)]">
              {answers.displayName.trim()
                ? `Here's your week, ${answers.displayName.trim()}.`
                : "Here's your week."}{" "}
              {firstRun
                ? answers.experience === "beginner"
                  ? "A 16-week first block, sessions opening short while the base builds."
                  : "A 12-week first block, then the next — the program has no end date."
                : "Your start date and logged sessions stay as they are."}
            </p>
          </div>
          <ul className="mt-4 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-1">
            {WEEKDAYS.map((day, i) => {
              const template = schedule[i] ?? 5;
              return (
                <li key={day} className="flex items-baseline justify-between gap-3 py-2">
                  <span className="text-sm font-bold text-[var(--text)]">{day}</span>
                  <span
                    className={`text-sm ${template <= 4 ? "font-semibold text-[var(--text)]" : "text-[var(--dim)]"}`}
                  >
                    {template <= 4 ? TEMPLATE_TITLES[template] : "Rest — mobility & recovery"}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
            These are the base sessions on your days — not your
            program yet. Before any program is given, Muse analyses
            your goals against the research (whole-body audit,
            science check, gaps between goals), asks about your
            running baseline, sports, and facility, and writes
            that analysis down with its sources. Then it builds
            your routine from the exercise database — for your
            goals
            {answers.issues.some((i) => i !== "none")
              ? ", training around what you flagged"
              : ""}
            {" "}— and it replaces these defaults day by day. Your music picks ride
            along either way.
          </p>
          {error && (
            <p className="mt-3 text-sm font-semibold text-[var(--danger)]" role="alert">
              {error}
            </p>
          )}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(QUESTIONS.length - 1)}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-3 font-display text-sm font-bold text-[var(--text)]"
            >
              Change something
            </button>
            <button
              type="button"
              disabled={save.isPending}
              onClick={() => {
                setError(null);
                save.mutate(answers);
              }}
              className="flex-1 rounded-full bg-[var(--accent)] px-5 py-3 font-display text-base font-bold text-[var(--accent-ink)] disabled:opacity-50"
            >
              {save.isPending ? "Saving…" : "Start training"}
            </button>
          </div>
        </div>
      )}
      {error && step < QUESTIONS.length && (
        <p className="mt-3 text-sm font-semibold text-[var(--danger)]" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
