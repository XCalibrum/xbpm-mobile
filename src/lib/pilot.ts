import type { PilotAction, PilotActivity, PilotElement, PilotPress } from "./types";
import type { Key, T } from "./i18n";

/**
 * What the remotes remember while the app lives: the presses of this visit. A screen left and opened again shows
 * them and follows the unfinished ones.
 */

export type PressStatus = "working" | "waiting" | "ok" | "error";

export interface PressEntry {
  n: number;
  pilotId: string;
  element: PilotElement;
  action: PilotAction;
  at: number;
  status: PressStatus;
  press?: PilotPress;
  activity?: PilotActivity;
  error?: string;
}

const KEEP = 10;

let owner = "";
let entries: PressEntry[] = [];
let serial = 0;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((cb) => cb());

export const pilotStore = {
  /** Another account must not see the presses of the previous one. */
  forAccount(account: string): void {
    if (owner === account) return;
    owner = account;
    entries = [];
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => void listeners.delete(cb);
  },
  entries: (): PressEntry[] => entries,
  add(entry: Pick<PressEntry, "pilotId" | "element" | "action">): number {
    const n = ++serial;
    entries = [{ ...entry, n, at: Date.now(), status: "working" as const }, ...entries].slice(0, KEEP);
    changed();
    return n;
  },
  update(n: number, patch: Partial<PressEntry>): void {
    entries = entries.map((e) => (e.n === n ? { ...e, ...patch } : e));
    changed();
  },
  /** The press is sent and XBPM has not answered yet. */
  sending(pilotId: string, elementId: string): boolean {
    return entries.some((e) => e.pilotId === pilotId && e.element.id === elementId && e.status === "working" && !e.press);
  },
};

const CAPTIONS: Record<string, string> = { tab: "Tab", enter: "Enter", esc: "Esc" };

/** The words on a key without an icon (null: the key shows an icon or its own label). */
export function caption(element: PilotElement, t: T): string | null {
  const { type, value } = element;
  if (type === "arrow" || type === "button") return null;
  if (type === "letter" || type === "digit") return value ?? "";
  if (type === "fn") return `F${value}`;
  return type === "space" ? t("pilot.key.space") : (CAPTIONS[type] ?? type);
}

/** Name of a button for screen readers. */
export function keyName(element: PilotElement, t: T): string {
  if (element.type === "arrow") return t(`pilot.key.arrow.${element.value}` as Key);
  if (element.type === "button") return element.label || element.icon || t("pilot.key.button");
  return caption(element, t) ?? "";
}

export const reasonText = (action: PilotAction, t: T) => t(`pilot.reason.${action.reason}` as Key);

const shown = (value: unknown) => (typeof value === "object" && value !== null ? JSON.stringify(value) : String(value));

/** What exactly a button does, as lines: saved values, the instruction or the arguments. */
export function detailLines(action: PilotAction, t: T): string[] {
  const d = action.details;
  if (!d) return [];
  if (action.kind === "agent") return d.prompt ? [d.prompt] : [];
  const pairs: [string, unknown][] =
    action.kind === "mcp" ? Object.entries(d.arguments ?? {}) : (d.values ?? []).map((v) => [v.label, v.value]);
  if (action.kind === "process" && d.input) pairs.push([t("pilot.input"), d.input]);
  return pairs.map(([name, value]) => `${name}: ${shown(value)}`);
}
