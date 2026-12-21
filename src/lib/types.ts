/** Types of the XBPM external API (`/api/ext/v1`) as the phone app uses them. */

export type Lang = "pl" | "en";

/** What the XBPM administrator turned on for the phone app (Settings, System, External apps, Phone). */
export interface Features {
  tasks: boolean;
  files: boolean;
  agents: boolean;
  push: boolean;
}

export const NO_FEATURES: Features = { tasks: false, files: false, agents: false, push: false };

export interface Account {
  username: string;
  display_name: string;
  features?: Partial<Features>;
  season?: string;
}

export interface FieldOption {
  key: string;
  label: string;
}

/** Process input as the external API describes it. */
export interface ProcessField {
  key: string;
  label: string;
  type: string;
  required: boolean;
  help?: string;
  options?: FieldOption[];
  default?: unknown;
}

/** A process published for the phone channel. */
export interface ChannelProcess {
  id: string;
  name: string;
  description: string;
  /** Input the typed text goes to (empty: the text becomes the run's free text). */
  input_key: string;
  show_result: boolean;
  inputs: ProcessField[];
}

export type RunStatus = "pending" | "running" | "waiting_human" | "waiting_time" | "succeeded" | "failed" | "cancelled" | string;

export interface RunBrief {
  id: string;
  process_id: string | null;
  name: string;
  status: RunStatus;
  summary: string | null;
  waiting_for_human: boolean;
  error: string | null;
  created_at: string;
  finished_at: string | null;
  url: string;
}

export interface RunDetail extends RunBrief {
  result: string;
  artifacts: { name: string; kind: string; size: number }[];
}

/** Statuses after which a run does not change by itself any more (or waits for a person). */
export const SETTLED: ReadonlySet<string> = new Set(["succeeded", "failed", "cancelled", "waiting_human"]);

export interface StartBody {
  process_id: string;
  text: string;
  values: Record<string, unknown>;
  files?: string[];
}
