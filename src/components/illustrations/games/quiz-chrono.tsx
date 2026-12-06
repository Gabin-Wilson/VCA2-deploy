import { Illustration } from "../illustration";

/** Timed quiz: a stopwatch above four answer cards. */
export function QuizChronoIllustration() {
  return (
    <Illustration>
      <rect x="10" y="10" width="140" height="6" rx="2" className="fill-border-strong" />
      <rect x="10" y="10" width="86" height="6" rx="2" className="fill-answer-a-key" />
      <rect x="62" y="19" width="36" height="3" rx="1" className="fill-border-strong" />
      <circle cx="80" cy="46" r="17" className="fill-answer-a-key" />
      <circle cx="80" cy="46" r="12" className="fill-card" />
      <rect x="79" y="37" width="2" height="10" rx="1" className="fill-foreground" />
      <rect x="80" y="45" width="7" height="2" rx="1" className="fill-foreground" />
      <rect x="76" y="26" width="8" height="3" className="fill-answer-a-key" />
      <rect x="10" y="72" width="66" height="18" rx="4" className="fill-answer-a" />
      <rect x="84" y="72" width="66" height="18" rx="4" className="fill-answer-b" />
      <rect x="10" y="95" width="66" height="18" rx="4" className="fill-answer-c" />
      <rect x="84" y="95" width="66" height="18" rx="4" className="fill-answer-d" />
      <circle cx="21" cy="81" r="3.5" className="fill-card" />
      <circle cx="95" cy="81" r="3.5" className="fill-card" />
      <circle cx="21" cy="104" r="3.5" className="fill-card" />
      <circle cx="95" cy="104" r="3.5" className="fill-card" />
    </Illustration>
  );
}
