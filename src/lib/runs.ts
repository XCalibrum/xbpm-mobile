import type { Mood } from "../components/Octopus";
import type { Key } from "./i18n";
import { SETTLED, type RunBrief } from "./types";

/** The octopus mood for a run: busy until it settles, happy when done, worried when it failed. */
export function moodOf(run: RunBrief | null): Mood {
  if (!run || !SETTLED.has(run.status)) return "busy";
  return run.status === "succeeded" ? "happy" : run.status === "waiting_human" ? "idle" : "oops";
}

const STATUS_KEYS = new Set(["running", "pending", "waiting_human", "waiting_time", "succeeded", "failed", "cancelled"]);

/** Translation key of a run status (an unknown status shows as running). */
export function statusKey(status: string): Key {
  return `status.${STATUS_KEYS.has(status) ? status : "running"}` as Key;
}
