"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DifficultyPicker } from "@/components/ui/difficulty-picker";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { useTabs } from "@/components/ui/tabs";
import {
  ANSWER_FORMAT_TARGET_LABELS,
  ANSWER_FORMAT_TARGETS,
  DEFAULT_ANSWER_FORMAT_TARGET,
  type AnswerFormatTarget,
} from "@/lib/config/answers";
import {
  DEFAULT_QUESTIONS_PER_GENERATION,
  MAX_DOCUMENT_SIZE_BYTES,
  MAX_DOCUMENTS_PER_COURSE,
  MAX_PASTED_TEXT_CHARS,
  DIFFICULTY_LEVELS,
  MAX_QUESTIONS_PER_GENERATION,
  MAX_TOPIC_CHARS,
} from "@/lib/config/generation";
import type { Difficulty } from "@/lib/config/game";
import { DOCUMENTS_BUCKET } from "@/lib/config/storage";
import { adminAccessHeaders, type AdminAccess } from "@/lib/courses/admin-access";
import {
  DOCUMENTS_API_PATH,
  GENERATE_API_PATH,
  type ApiErrorBody,
  type DocumentSummary,
  type DocumentUpload,
  type GenerationResult,
} from "@/lib/generation/api";
import { DOCUMENT_ACCEPT_ATTRIBUTE, resolveDocumentType } from "@/lib/generation/document-types";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { CourseRow } from "@/lib/supabase/types";

/** Props of `GenerationPanel`. */
export interface GenerationPanelProps {
  /** How the teacher manages the course: admin link or owner account. */
  access: AdminAccess;
  /** Documents already attached to the course (`listDocumentsForPanel`). */
  initialDocuments: DocumentSummary[];
  /** Whether the course is published: generated questions are then live for students at once. */
  courseStatus: CourseRow["status"];
  /** Starting value of the topic field: the course title, subject and level. */
  defaultTopic: string;
  /** Id of the tab listing the questions, when the panel sits in {@link Tabs}: a link to it follows a generation. */
  questionsTabId?: string;
  /** Id of the tab listing the lesson sheets, linked when a generation added some. */
  lessonsTabId?: string;
}

type Status =
  | { kind: "idle" }
  | { kind: "uploading" }
  | { kind: "generating" }
  | { kind: "success"; message: string; questions: number; lessons: number }
  | { kind: "error"; message: string };

const BYTES_PER_KILOBYTE = 1024;

function formatSize(bytes: number): string {
  if (bytes < BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE) {
    return `${Math.max(1, Math.round(bytes / BYTES_PER_KILOBYTE))} Ko`;
  }
  return `${(bytes / (BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE)).toFixed(1)} Mo`;
}

/**
 * Teacher panel to attach course documents and generate questions with the
 * AI. Files go straight from the browser to Supabase Storage through signed
 * upload URLs created by the server; every database write goes through the
 * admin API routes.
 */
export function GenerationPanel({
  access,
  initialDocuments,
  courseStatus,
  defaultTopic,
  questionsTabId,
  lessonsTabId,
}: GenerationPanelProps) {
  const router = useRouter();
  const tabs = useTabs();
  const fieldId = useId();
  const [documents, setDocuments] = useState<DocumentSummary[]>(initialDocuments);
  const [pastedText, setPastedText] = useState("");
  const [topic, setTopic] = useState(defaultTopic.slice(0, MAX_TOPIC_CHARS));
  const [count, setCount] = useState(DEFAULT_QUESTIONS_PER_GENERATION);
  const [answerFormatTarget, setAnswerFormatTarget] = useState<AnswerFormatTarget>(
    DEFAULT_ANSWER_FORMAT_TARGET,
  );
  const [difficulties, setDifficulties] = useState<Difficulty[]>([...DIFFICULTY_LEVELS]);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [fileErrors, setFileErrors] = useState<string[]>([]);

  const busy = status.kind === "uploading" || status.kind === "generating";

  /** Calls an admin route and returns its JSON, or throws its French error message. */
  async function callApi<T>(path: string, method: string, body: unknown): Promise<T> {
    const response = await fetch(path, {
      method,
      headers: { "content-type": "application/json", ...adminAccessHeaders(access) },
      body: JSON.stringify(body),
    });
    const data = (await response.json().catch(() => null)) as T | ApiErrorBody | null;
    if (!response.ok) {
      const message =
        data && typeof data === "object" && "error" in data
          ? data.error
          : "Le serveur n'a pas répondu correctement. Réessayer.";
      throw new Error(message);
    }
    return data as T;
  }

  async function uploadFile(file: File): Promise<DocumentSummary> {
    const type = resolveDocumentType(file.name, file.type);
    if (!type) throw new Error(`« ${file.name} » : format non accepté.`);
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      throw new Error(`« ${file.name} » : fichier trop volumineux.`);
    }
    const info = { fileName: file.name, mimeType: type.mimeType, size: file.size };
    const upload = await callApi<DocumentUpload>(DOCUMENTS_API_PATH, "POST", info);
    const { error } = await getSupabaseBrowser()
      .storage.from(DOCUMENTS_BUCKET)
      .uploadToSignedUrl(upload.path, upload.token, file, { contentType: upload.mimeType });
    if (error) throw new Error(`« ${file.name} » : l'envoi du fichier a échoué.`);
    const { document } = await callApi<{ document: DocumentSummary }>(DOCUMENTS_API_PATH, "PUT", {
      ...info,
      path: upload.path,
    });
    return document;
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length === 0) return;

    setStatus({ kind: "uploading" });
    setFileErrors([]);
    const errors: string[] = [];
    // One at a time: the server checks the per-course cap on each upload.
    for (const file of files) {
      try {
        const document = await uploadFile(file);
        setDocuments((current) => [...current, document]);
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error));
      }
    }
    setFileErrors(errors);
    setStatus({ kind: "idle" });
  }

  async function handleDelete(document: DocumentSummary) {
    setStatus({ kind: "uploading" });
    setFileErrors([]);
    try {
      await callApi(DOCUMENTS_API_PATH, "DELETE", { documentId: document.id });
      setDocuments((current) => current.filter((item) => item.id !== document.id));
      setStatus({ kind: "idle" });
    } catch (error) {
      setStatus({ kind: "error", message: (error as Error).message });
    }
  }

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus({ kind: "generating" });
    try {
      const text = pastedText.trim();
      const result = await callApi<GenerationResult>(GENERATE_API_PATH, "POST", {
        count,
        answerFormatTarget,
        difficulties,
        ...(text ? { pastedText: text } : {}),
        ...(topic.trim() ? { topic: topic.trim() } : {}),
      });
      // Questions have no draft flag: they are live as soon as the course is published.
      const added = `${result.inserted} question${result.inserted > 1 ? "s" : ""} ajoutée${result.inserted > 1 ? "s" : ""}.`;
      const parts = [
        courseStatus === "published"
          ? `${added} Le cours est publié : elles sont déjà visibles par les élèves, relis-les vite.`
          : added,
      ];
      if (result.lessonsInserted > 0) {
        parts.push(
          `${result.lessonsInserted} fiche${result.lessonsInserted > 1 ? "s" : ""} de cours ajoutée${result.lessonsInserted > 1 ? "s" : ""}.`,
        );
      }
      if (result.overviewSaved) parts.push("Synthèse du cours rédigée.");
      if (result.rejected > 0)
        parts.push(`${result.rejected} écartée(s) car invalides ou en double.`);
      if (result.truncated.length > 0) {
        parts.push(`Texte tronqué pour : ${result.truncated.join(", ")}.`);
      }
      setStatus({
        kind: "success",
        message: parts.join(" "),
        questions: result.inserted,
        lessons: result.lessonsInserted,
      });
      router.refresh();
    } catch (error) {
      setStatus({ kind: "error", message: (error as Error).message });
    }
  }

  // A topic alone is enough: the model then writes from established knowledge (ADR 0017).
  const canGenerate =
    !busy && (documents.length > 0 || pastedText.trim().length > 0 || topic.trim().length > 0);
  const roomLeft = documents.length < MAX_DOCUMENTS_PER_COURSE;

  return (
    <Card className="flex flex-col gap-6">
      <h2 className="font-display text-xl font-semibold">Générer des questions avec l&apos;IA</h2>

      <Field
        label="Thème du cours"
        htmlFor={`${fieldId}-topic`}
        hint="Matière, thème et niveau. Il suffit seul : sans document, l'IA rédige les questions d'après le programme. Avec des documents, il oriente les questions."
      >
        <Input
          id={`${fieldId}-topic`}
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          maxLength={MAX_TOPIC_CHARS}
          disabled={busy}
          placeholder="Ex. La photosynthèse, SVT, 5e"
        />
      </Field>

      <div className="flex flex-col gap-3">
        <Field
          label={`Documents du cours (facultatif, ${documents.length}/${MAX_DOCUMENTS_PER_COURSE})`}
          htmlFor={`${fieldId}-files`}
          hint={`PDF, Word, PowerPoint, texte, Markdown ou image, jusqu'à ${formatSize(MAX_DOCUMENT_SIZE_BYTES)} par fichier.`}
        >
          <input
            id={`${fieldId}-files`}
            type="file"
            multiple
            accept={DOCUMENT_ACCEPT_ATTRIBUTE}
            disabled={busy || !roomLeft}
            onChange={handleFiles}
            className="block w-full text-sm text-foreground file:mr-3 file:min-h-11 file:rounded-md file:border-0 file:bg-muted file:px-4 file:font-semibold file:text-foreground disabled:opacity-50"
          />
        </Field>
        {status.kind === "uploading" && (
          <p className="text-sm text-muted-foreground" role="status">
            Envoi en cours…
          </p>
        )}
        {fileErrors.length > 0 && (
          <ul className="text-sm text-danger" role="alert">
            {fileErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
        {documents.length > 0 && (
          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {documents.map((document) => (
              <li key={document.id} className="flex items-center justify-between gap-3 px-3 py-1">
                <span className="min-w-0 truncate">
                  {document.fileName}{" "}
                  <span className="text-sm text-muted-foreground">
                    ({formatSize(document.sizeBytes)})
                  </span>
                </span>
                <Button
                  variant="ghost"
                  onClick={() => handleDelete(document)}
                  disabled={busy}
                  className="shrink-0 text-danger"
                >
                  Supprimer
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={handleGenerate} className="flex flex-col gap-4">
        <Field
          label="Texte du cours (facultatif)"
          htmlFor={`${fieldId}-text`}
          hint="En plus ou à la place des documents."
        >
          <Textarea
            id={`${fieldId}-text`}
            value={pastedText}
            onChange={(event) => setPastedText(event.target.value)}
            maxLength={MAX_PASTED_TEXT_CHARS}
            rows={6}
            disabled={busy}
            placeholder="Coller ici un extrait de cours."
          />
        </Field>

        <Field
          label={`Nombre de questions (1 à ${MAX_QUESTIONS_PER_GENERATION})`}
          htmlFor={`${fieldId}-count`}
        >
          <Input
            id={`${fieldId}-count`}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_QUESTIONS_PER_GENERATION}
            value={count}
            disabled={busy}
            onChange={(event) => {
              const value = Number.parseInt(event.target.value, 10);
              if (Number.isNaN(value)) return;
              setCount(Math.min(MAX_QUESTIONS_PER_GENERATION, Math.max(1, value)));
            }}
            className="max-w-28"
          />
        </Field>

        <Field
          label="Type de réponses visé"
          htmlFor={`${fieldId}-format`}
          hint="Les mini-jeux à réponse tapée n'utilisent que les questions numériques ou en un mot."
        >
          <Select
            id={`${fieldId}-format`}
            value={answerFormatTarget}
            disabled={busy}
            onChange={(event) => setAnswerFormatTarget(event.target.value as AnswerFormatTarget)}
          >
            {ANSWER_FORMAT_TARGETS.map((target) => (
              <option key={target} value={target}>
                {ANSWER_FORMAT_TARGET_LABELS[target]}
              </option>
            ))}
          </Select>
        </Field>

        <DifficultyPicker
          legend="Difficulté des questions"
          hint="Les questions sont réparties à parts égales entre les niveaux choisis."
          value={difficulties}
          onChange={setDifficulties}
          disabled={busy}
        />

        <Button type="submit" size="lg" fullWidth disabled={!canGenerate}>
          {status.kind === "generating" ? "Génération en cours…" : "Générer les questions"}
        </Button>

        {status.kind === "generating" && (
          <p className="text-sm text-muted-foreground" role="status">
            Génération en cours, cela peut prendre jusqu&apos;à une minute…
          </p>
        )}
        {status.kind === "success" && (
          <div className="flex flex-col gap-3" role="status">
            <p className="text-sm text-success">{status.message}</p>
            {tabs && (status.questions > 0 || status.lessons > 0) && (
              <div className="flex flex-wrap gap-3">
                {questionsTabId && status.questions > 0 && (
                  <Button onClick={() => tabs.select(questionsTabId)}>Voir les questions</Button>
                )}
                {lessonsTabId && status.lessons > 0 && (
                  <Button variant="secondary" onClick={() => tabs.select(lessonsTabId)}>
                    Voir les notions
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
        {status.kind === "error" && (
          <p className="text-sm text-danger" role="alert">
            {status.message}
          </p>
        )}
      </form>
    </Card>
  );
}
