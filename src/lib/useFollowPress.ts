import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import type { XbpmClient } from "./client";
import { errorText, type T } from "./i18n";
import { pilotStore, type PressEntry } from "./pilot";

export const POLL_MS = 2000;
export const WAITING_POLL_MS = 6000;
const FAILURES = 5;

/** Follows the process or the agent a press started until it ends. Only while the screen is in front. */
export function useFollowPress(client: XbpmClient | null, entry: PressEntry, t: T): void {
  const runId = entry.press?.run_id ?? entry.press?.agent_run_id;
  const kind = entry.press?.run_id ? "process" : "agent";
  const live = Boolean(runId) && (entry.status === "working" || entry.status === "waiting");
  const failures = useRef(0);
  const n = entry.n;
  useFocusEffect(
    useCallback(() => {
      if (!client || !live || !runId) return;
      let alive = true;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const tick = async () => {
        let delay = POLL_MS;
        try {
          const activity = await client.pilotActivity(kind, runId);
          if (!alive) return;
          failures.current = 0;
          const status = activity.finished ? (activity.status === "succeeded" ? "ok" : "error") : activity.waiting_for_human ? "waiting" : "working";
          pilotStore.update(n, { activity, status, error: activity.error ?? undefined });
          if (activity.finished) return;
          if (status === "waiting") delay = WAITING_POLL_MS;
        } catch (err) {
          if (!alive) return;
          if (++failures.current >= FAILURES) {
            pilotStore.update(n, { status: "error", error: errorText(t, err) });
            return;
          }
        }
        timer = setTimeout(() => void tick(), delay);
      };
      void tick();
      return () => {
        alive = false;
        clearTimeout(timer);
      };
      // t changes only with the language
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [client, live, runId, kind, n]),
  );
}
