import type { ChannelProcess, ProcessField } from "./types";

/** Fields the person still has to fill in before the run (required, no default, not filled by the text). */
export function missingRequired(process: ChannelProcess): ProcessField[] {
  return process.inputs.filter((f) => f.required && f.key !== process.input_key && (f.default === undefined || f.default === ""));
}

/** Fields shown on the form of a process: every input except the one the prompt goes to. */
export function formFields(process: ChannelProcess): ProcessField[] {
  return process.inputs.filter((f) => f.key !== process.input_key);
}

export function matches(process: ChannelProcess, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  if (!q) return true;
  return `${process.name} ${process.description}`.toLocaleLowerCase().includes(q);
}

/** Recent processes first (in the order of use), then the rest by name. */
export function ordered(items: readonly ChannelProcess[], recent: readonly string[]): ChannelProcess[] {
  const rank = new Map(recent.map((id, i) => [id, i]));
  return [...items].sort((a, b) => {
    const ra = rank.get(a.id) ?? Infinity;
    const rb = rank.get(b.id) ?? Infinity;
    return ra !== rb ? ra - rb : a.name.localeCompare(b.name);
  });
}

export function initialValues(process: ChannelProcess): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of formFields(process)) {
    if (f.default !== undefined) out[f.key] = f.default;
    else if (f.type === "boolean") out[f.key] = false;
    else if (f.type === "multi") out[f.key] = [];
  }
  return out;
}

function empty(v: unknown): boolean {
  return v === undefined || v === null || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && v.length === 0);
}

/** The first required field left empty (the prompt counts for the field it goes to), or null. */
export function firstMissing(process: ChannelProcess, text: string, values: Record<string, unknown>): ProcessField | null {
  for (const f of process.inputs) {
    if (!f.required) continue;
    if (f.key === process.input_key ? !text.trim() : empty(values[f.key])) return f;
  }
  return null;
}

/** Values as XBPM expects them: numbers from typed text, empty optional fields left out. */
export function cleanValues(process: ChannelProcess, values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of formFields(process)) {
    const v = values[f.key];
    if (empty(v)) continue;
    if ((f.type === "number" || f.type === "amount") && typeof v === "string") {
      const n = Number(v.replace(/\s/g, "").replace(",", "."));
      out[f.key] = Number.isFinite(n) ? n : v;
    } else out[f.key] = v;
  }
  return out;
}

/** First letter of a process name for its tile. */
export function initial(name: string): string {
  return ([...name.trim()][0] ?? "?").toLocaleUpperCase();
}

/** A stable soft color for a process name, so the same process always looks the same. */
export function tint(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.codePointAt(0)!) % 360;
  return `hsl(${h}, 60%, 72%)`;
}
