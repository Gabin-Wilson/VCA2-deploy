import type { ReactNode } from "react";

/**
 * Display state of one answer button:
 * - `idle`: the question is open, the answer can be picked;
 * - `pending`: the student picked it and the server has not answered yet;
 * - `correct`: the right answer, once the server revealed it (its own colour, vivid);
 * - `wrong`: the answer the student picked when it was wrong (solid red);
 * - `dimmed`: any other answer once the question is closed.
 */
export type AnswerState = "idle" | "pending" | "correct" | "wrong" | "dimmed";

/** What a game knows about the current question, enough to derive every answer's state. */
export interface AnswerPhase {
  /** Set once the server answered: the student's choice and the right one. */
  revealed?: { choice: number; correctIndex: number };
  /** The choice sent to the server, while waiting for its verdict. */
  pendingChoice?: number;
  /** True when the question closed without a verdict (time out, error). */
  closed?: boolean;
}

/** Letters shown in the chip of each answer, by position. */
export const ANSWER_LETTERS = ["A", "B", "C", "D"] as const;

/**
 * Returns the display state of the answer at `index`. The right answer is only
 * known from `phase.revealed`, which the server sends after the student answered.
 */
export function answerState(index: number, phase: AnswerPhase): AnswerState {
  if (phase.revealed) {
    if (index === phase.revealed.correctIndex) return "correct";
    if (index === phase.revealed.choice) return "wrong";
    return "dimmed";
  }
  if (phase.pendingChoice !== undefined) {
    return index === phase.pendingChoice ? "pending" : "dimmed";
  }
  return phase.closed ? "dimmed" : "idle";
}

// Class lists are written out in full so Tailwind can see them. Position 3 (C) is light
// in both themes, so its text and letter use the dark `on-accent` ink.
const FILL = [
  "border-transparent bg-answer-a text-on-answer",
  "border-transparent bg-answer-b text-on-answer",
  "border-transparent bg-answer-c text-on-answer",
  "border-transparent bg-answer-d text-on-answer",
] as const;
const HOVER = [
  "hover:border-answer-a-key",
  "hover:border-answer-b-key",
  "hover:border-answer-c-key",
  "hover:border-answer-d-key",
] as const;
const KEY = [
  "bg-answer-a-key text-on-answer-key",
  "bg-answer-b-key text-on-answer-key",
  "bg-answer-c-key text-on-accent",
  "bg-answer-d-key text-on-answer-key",
] as const;
const VIVID = [
  "border-answer-a-vivid bg-answer-a-vivid text-on-answer-vivid",
  "border-answer-b-vivid bg-answer-b-vivid text-on-answer-vivid",
  "border-answer-c-vivid bg-answer-c-vivid text-on-accent",
  "border-answer-d-vivid bg-answer-d-vivid text-on-answer-vivid",
] as const;
const VIVID_KEY = [
  "bg-on-answer-vivid text-answer-a-vivid",
  "bg-on-answer-vivid text-answer-b-vivid",
  "bg-on-accent text-answer-c-vivid",
  "bg-on-answer-vivid text-answer-d-vivid",
] as const;

/**
 * Returns the colour classes of an answer button for its position and state.
 * Layout (size, position, padding) stays with the game; pair it with
 * `border-2 rounded-md` and {@link AnswerContent} inside.
 */
export function answerClasses(index: number, state: AnswerState): string {
  const i = index % 4;
  switch (state) {
    case "correct":
      return VIVID[i];
    case "wrong":
      return "border-danger bg-danger text-on-danger";
    case "dimmed":
      return `${FILL[i]} opacity-40`;
    case "pending":
      return FILL[i];
    default:
      return `${FILL[i]} ${HOVER[i]}`;
  }
}

function keyClasses(index: number, state: AnswerState): string {
  const i = index % 4;
  if (state === "correct") return VIVID_KEY[i];
  if (state === "wrong") return "bg-on-danger text-danger";
  return KEY[i];
}

/** Props of {@link AnswerContent}. */
export interface AnswerContentProps {
  index: number;
  state: AnswerState;
  children: ReactNode;
}

/**
 * Inside of an answer button: the letter chip, the text, and a check or a cross
 * once revealed. The verdict is also given in words for screen readers.
 */
export function AnswerContent({ index, state, children }: AnswerContentProps) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`grid size-8 shrink-0 place-items-center rounded-full font-display text-base font-semibold ${keyClasses(index, state)}`}
      >
        {ANSWER_LETTERS[index % 4]}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
      {state === "correct" ? (
        <>
          <CheckIcon />
          <span className="sr-only">(bonne réponse)</span>
        </>
      ) : null}
      {state === "wrong" ? (
        <>
          <CrossIcon />
          <span className="sr-only">(ta réponse, fausse)</span>
        </>
      ) : null}
    </>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}
