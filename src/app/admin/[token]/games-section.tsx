"use client";

import { useActionState } from "react";

import { AdminAccessFields } from "@/components/teacher/admin-access-fields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { AnswerFormat } from "@/lib/config/answers";
import { GAME_IDS, GAME_META } from "@/lib/config/game";
import { GAME_LABELS } from "@/lib/config/leaderboard";
import type { ActionState } from "@/lib/courses/action-state";
import type { AdminAccess } from "@/lib/courses/admin-access";
import { compatibleQuestionCount } from "@/lib/game/availability";

import { updateDisabledGamesAction } from "./actions";

const INITIAL_STATE: ActionState<string[]> = {};

/** Props of {@link GamesSection}. */
export interface GamesSectionProps {
  access: AdminAccess;
  /** Number of questions of the course per answer format. */
  formatCounts: Record<AnswerFormat, number>;
  /** Ids of the games the teacher hid. */
  disabledGames: readonly string[];
}

/**
 * "Jeux proposés aux élèves": one checkbox per mini-game, checked when offered,
 * with how many questions each game can play. A game without enough compatible
 * questions stays hidden from students whatever the checkbox says.
 */
export function GamesSection({ access, formatCounts, disabledGames }: GamesSectionProps) {
  const [state, action, pending] = useActionState(updateDisabledGamesAction, INITIAL_STATE);

  return (
    <section aria-labelledby="games-title" className="flex flex-col gap-4">
      <h2 id="games-title" className="font-display text-xl font-semibold">
        Jeux proposés aux élèves
      </h2>
      <Card>
        {/* The key remounts the checkboxes when the saved choice changes. */}
        <form key={disabledGames.join(",")} action={action} className="flex flex-col gap-4">
          <AdminAccessFields access={access} />
          <ul className="flex flex-col gap-3">
            {GAME_IDS.map((id) => {
              const count = compatibleQuestionCount(id, formatCounts);
              const tooFew = count < GAME_META[id].minQuestions;
              return (
                <li key={id}>
                  <label className="flex min-h-11 items-start gap-3">
                    <input
                      type="checkbox"
                      name="offeredGame"
                      value={id}
                      defaultChecked={!disabledGames.includes(id)}
                      className="mt-1 size-5 shrink-0 accent-primary"
                    />
                    <span className="flex flex-col">
                      <span className="font-medium">{GAME_LABELS[id]}</span>
                      <span className="text-sm text-muted-foreground">
                        {count} question{count > 1 ? "s" : ""} compatible{count > 1 ? "s" : ""}
                        {tooFew ? " · Pas assez de questions compatibles" : null}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {state.error ? (
            <p role="alert" className="text-danger">
              {state.error}
            </p>
          ) : null}
          {state.saved ? (
            <p role="status" className="text-success">
              Jeux enregistrés.
            </p>
          ) : null}
          <Button type="submit" disabled={pending} className="self-start">
            {pending ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </form>
      </Card>
    </section>
  );
}
