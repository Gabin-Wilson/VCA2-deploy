"use client";

import { useEffect, useId, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";

/** Rank chip colours of the podium; other ranks sit on the muted surface. */
const PODIUM: Record<number, string> = {
  1: "bg-accent text-on-accent",
  2: "bg-podium-silver text-on-accent",
  3: "bg-podium-bronze text-on-accent",
};
import { GAME_IDS, type GameId } from "@/lib/config/game";
import {
  GAME_LABELS,
  GLOBAL_LABEL,
  LEADERBOARD_SIZE_EMBEDDED,
  LEADERBOARD_SIZE_PROJECTED,
} from "@/lib/config/leaderboard";
import { applyScoreChange, rankScores, type ScoreChange } from "@/lib/leaderboard/rank";
import { getSupabaseBrowser } from "@/lib/supabase/browser";
import type { ScoreRow } from "@/lib/supabase/types";

/** Props of {@link LiveLeaderboard}. */
export interface LiveLeaderboardProps {
  courseId: string;
  /** Player whose line is highlighted. */
  highlightPlayerId?: string;
  /** Lines shown per board; defaults to the size configured for the variant. */
  size?: number;
  /** `embedded` for the player page, `projected` for the large shared screen (no tabs: global board only). */
  variant?: "embedded" | "projected";
  /** Restricts the component to one game's board, without tabs. Used by the projected page columns. */
  gameId?: GameId;
  /** Games that get a tab: the ones the course offers. Every registered game when absent. */
  gameIds?: readonly GameId[];
}

type Tab = "global" | GameId;
type Status = "loading" | "ready" | "error";

/**
 * Source of channel topic suffixes. realtime-js hands back the existing
 * channel for a reused topic, and `on()` after `subscribe()` throws: several
 * boards on one page, or a remount while the previous channel is still
 * leaving (Strict Mode), must each get a topic of their own.
 */
let channelSequence = 0;

const SELECT = "course_id, player_id, nickname, game_id, best_points, updated_at";

/**
 * Leaderboard that loads the course scores once, then follows changes through
 * Supabase Realtime. Reads only: the browser never writes scores.
 */
export function LiveLeaderboard({
  courseId,
  highlightPlayerId,
  size,
  variant = "embedded",
  gameId,
  gameIds = GAME_IDS,
}: LiveLeaderboardProps) {
  const projected = variant === "projected";
  const limit = size ?? (projected ? LEADERBOARD_SIZE_PROJECTED : LEADERBOARD_SIZE_EMBEDDED);
  const [rows, setRows] = useState<ScoreRow[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [live, setLive] = useState(false);
  const [tab, setTab] = useState<Tab>("global");
  // useId returns colons (":r1:"): keep to characters safe in a topic name.
  const instanceId = useId().replace(/[^A-Za-z0-9_-]/g, "");

  useEffect(() => {
    let cancelled = false;
    let supabase: ReturnType<typeof getSupabaseBrowser>;
    try {
      supabase = getSupabaseBrowser();
    } catch {
      // Missing public configuration: report it from a microtask, not the effect body.
      queueMicrotask(() => setStatus("error"));
      return;
    }

    const load = async () => {
      const { data, error } = await supabase
        .from("scores")
        .select(SELECT)
        .eq("course_id", courseId);
      if (cancelled) return;
      if (error) {
        setStatus("error");
        return;
      }
      // Replaces the list: also resynchronises after a realtime reconnection.
      setRows(data);
      setStatus("ready");
    };

    const channel = supabase
      .channel(`scores:${courseId}:${instanceId}:${(channelSequence += 1)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "scores", filter: `course_id=eq.${courseId}` },
        (payload) => {
          setRows((current) => applyScoreChange(current, payload as unknown as ScoreChange));
        },
      )
      .subscribe((state) => {
        if (cancelled) return;
        const subscribed = state === "SUBSCRIBED";
        setLive(subscribed);
        // Load after subscribing so no change falls between the fetch and the channel.
        if (subscribed) void load();
      });

    void load();
    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [courseId, instanceId]);

  const activeGame: GameId | undefined = gameId ?? (tab === "global" ? undefined : tab);
  const ranked = useMemo(() => rankScores(rows, { gameId: activeGame }), [rows, activeGame]);
  const shown = ranked.slice(0, limit);
  const title = gameId ? GAME_LABELS[gameId] : GLOBAL_LABEL;

  return (
    <section aria-label="Classement" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {projected || gameId ? (
          <h2 className={`font-display font-semibold ${projected ? "text-3xl" : "text-lg"}`}>
            {title}
          </h2>
        ) : (
          <div role="tablist" aria-label="Classements" className="grid w-full grid-cols-2 gap-2">
            {(["global", ...gameIds] as Tab[]).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`min-h-11 rounded-md px-2 py-1 text-sm leading-tight font-bold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                  tab === id
                    ? "bg-primary text-on-primary"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {id === "global" ? GLOBAL_LABEL : GAME_LABELS[id]}
              </button>
            ))}
          </div>
        )}
        {live ? (
          <Badge tone="danger">
            <span className="size-2 rounded-full bg-current" aria-hidden="true" />
            En direct
          </Badge>
        ) : null}
      </div>

      {status === "error" ? (
        <p role="alert" className="text-danger">
          Le classement est momentanément indisponible.
        </p>
      ) : status === "loading" ? (
        <p className="text-muted-foreground">Chargement du classement…</p>
      ) : shown.length === 0 ? (
        <p className="text-muted-foreground">Personne n&apos;a encore joué</p>
      ) : (
        <ol className="flex flex-col gap-1.5">
          {shown.map((entry) => {
            const mine = entry.playerId === highlightPlayerId;
            return (
              <li
                key={entry.playerId}
                aria-current={mine ? "true" : undefined}
                className={`flex items-center gap-3 rounded-md border px-3 ${
                  projected ? "py-3 text-2xl" : "py-2"
                } ${mine ? "border-primary bg-primary-soft font-bold" : "border-border bg-card"}`}
              >
                <span
                  className={`grid shrink-0 place-items-center rounded-full font-display font-bold tabular-nums ${
                    projected ? "size-12" : "size-8"
                  } ${PODIUM[entry.rank] ?? "bg-muted text-foreground"}`}
                >
                  {entry.rank}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {entry.nickname}
                  {mine ? <span className="font-semibold text-primary-strong"> (toi)</span> : null}
                </span>
                <span className="font-display font-semibold tabular-nums">{entry.points}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
