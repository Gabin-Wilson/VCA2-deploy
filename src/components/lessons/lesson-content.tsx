import type { Lesson } from "@/lib/lessons/types";

/** Props of {@link LessonContent}. */
export interface LessonContentProps {
  lesson: Pick<Lesson, "title" | "summary" | "keyPoints" | "example" | "pitfall">;
  /** Heading level of the title, to fit the page outline. */
  titleAs?: "h1" | "h2" | "h3";
  /** Hides the title when the caller already shows it (a dialog header). */
  hideTitle?: boolean;
}

/**
 * A lesson ("notion") as a revision sheet: summary, key points, example and
 * common pitfall. Plain text only, so content written by the model or the
 * teacher can never inject markup.
 */
export function LessonContent({ lesson, titleAs: Title = "h2", hideTitle }: LessonContentProps) {
  return (
    <article className="flex flex-col gap-4">
      {hideTitle ? null : (
        <Title className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          {lesson.title}
        </Title>
      )}
      <p className="whitespace-pre-line leading-7">{lesson.summary}</p>

      {lesson.keyPoints.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="font-bold">À retenir</p>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-7 marker:text-primary">
            {lesson.keyPoints.map((point, index) => (
              <li key={index}>{point}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {lesson.example ? (
        <div className="flex flex-col gap-1 rounded-md bg-muted p-4">
          <p className="font-bold">Exemple</p>
          <p className="whitespace-pre-line leading-7">{lesson.example}</p>
        </div>
      ) : null}

      {lesson.pitfall ? (
        <div className="flex flex-col gap-1 rounded-md bg-warning-soft p-4">
          <p className="font-bold text-warning">Piège fréquent</p>
          <p className="whitespace-pre-line leading-7">{lesson.pitfall}</p>
        </div>
      ) : null}
    </article>
  );
}
