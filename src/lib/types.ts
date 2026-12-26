/** Types of the XBPM external API (`/api/ext/v1`) as the phone app uses them. */

export type Lang = "pl" | "en";

/** The look of the app: like the phone, or light, or dark. */
export type Theme = "auto" | "light" | "dark";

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

/** An open task in XBPM that the person decides (approval, question from an agent, form to fill in). */
export interface OpenTask {
  id: string;
  kind: string;
  title: string;
  summary?: string;
  process_name: string;
  run_id: string;
  created_at: string;
  /** The task in XBPM, opened in the browser. */
  url: string;
  /** Who took the task, null when free. Missing with an XBPM older than task claims. */
  claim?: TaskClaim | null;
}

/** "I'll take it": who has the task and since when. It lapses after 30 minutes without activity. */
export interface TaskClaim {
  user_id: string;
  name: string;
  since: string;
  mine: boolean;
}

/** A field of the form of a task (the server sends only what the app can show). */
export interface TaskField {
  key: string;
  label: string;
  type: string;
  required: boolean;
  help: string;
  /** False: shown, not changed (a read only form, a locked field, a result). */
  editable: boolean;
  options?: FieldOption[];
  min?: number | null;
  max?: number | null;
  step_by?: number | null;
  unit?: string;
  date_format?: "date" | "datetime" | "time";
  max_length?: number | null;
  columns?: { key: string; label: string }[];
  select?: "none" | "one" | "many";
  /** `info` fields: Markdown text. */
  text?: string;
}

export interface TaskForm {
  fields: TaskField[];
  /** Values the form starts with (table: the rows to choose from). */
  values: Record<string, unknown>;
  read_only: boolean;
}

/** One task with its content (Markdown) and what the person may do with it here. */
export interface TaskDetail extends OpenTask {
  body: string;
  status: string;
  can_decide: boolean;
  /** More than one person can decide it (only then "I'll take it" makes sense). Missing with an older XBPM. */
  shared?: boolean;
  /** Decided in this app (approval, question, review). Other kinds are filled in in XBPM. */
  inline: boolean;
  allow_reject: boolean;
  /** Rejecting needs a reason. */
  needs_reason: boolean;
  assistant: string | null;
  /** Repair of a process: the ways to apply the change (`run`, `continue`, `apply`, `agent`). */
  modes: string[] | null;
  repair: boolean;
  /** Form to fill in, null for a task without one (or with a field only XBPM can show). */
  form: TaskForm | null;
}

export interface TaskDecision {
  decision?: "approve" | "reject";
  text: string;
  /** Values of the form, a table as the numbers of the chosen rows. */
  values?: Record<string, unknown>;
}

/** A file or image attached to a prompt, uploaded to XBPM as soon as it is added. */
export interface AttachmentRef {
  id: string;
  name: string;
  content_type: string;
  size: number;
}

/** A file picked on the phone, on its way to XBPM. */
export interface PickedFile {
  uri: string;
  name: string;
  type: string;
}

export const MAX_ATTACHMENTS = 10;

/** One page of a list from XBPM. */
export interface Page<T> {
  items: T[];
  total: number;
}

/** An agent the person may chat with in the app (XBPM: agent with "Available in the mobile app"). */
export interface ChatAgent {
  id: string;
  name: string;
  role: string;
  description: string;
  avatar: { color: string; variant: number };
  /** Name of the person's own folder the agent lies in, null otherwise. */
  folder: string | null;
}

/** A message of the person with the answer of the agent. */
export interface ChatMessage {
  id: string;
  status: RunStatus;
  text: string;
  /** Names of the files sent with the message. */
  attachments: string[];
  /** The answer in Markdown (empty while the agent works). */
  answer: string;
  error: string | null;
  created_at: string | null;
  finished_at: string | null;
}

/** A chat on the list of the history. */
export interface ChatBrief {
  id: string;
  agent_id: string;
  agent_name: string;
  title: string;
  favorite: boolean;
  tags: string[];
  created_at: string;
  updated_at: string;
}

/** A chat with its messages. `active_run_id` is the answer still being written. */
export interface Chat extends ChatBrief {
  agent: ChatAgent;
  messages: ChatMessage[];
  active_run_id: string | null;
  /** The agent reads files (files can be attached when the administrator turned files on). */
  can_attach: boolean;
}

export interface ChatQuery {
  agentId?: string;
  q?: string;
  favorite?: boolean;
  offset?: number;
}

/** Statuses after which a message of a chat (or a run) is final. */
export const TERMINAL: ReadonlySet<string> = new Set(["succeeded", "failed", "cancelled"]);
