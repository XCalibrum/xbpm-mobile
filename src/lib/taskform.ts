import type { TaskField, TaskForm } from "./types";

export type FormValues = Record<string, unknown>;

/** Values the form starts with: what XBPM filled in, `false` for a check box, nothing chosen in a table. */
export function initialValues(form: TaskForm): FormValues {
  const out: FormValues = {};
  for (const f of form.fields) {
    if (f.type === "info") continue;
    const v = form.values[f.key];
    if (f.type === "table" || f.type === "multi") out[f.key] = f.type === "multi" && Array.isArray(v) ? v : [];
    else if (f.type === "boolean") out[f.key] = v === true;
    else if (v !== undefined && v !== null) out[f.key] = v;
  }
  return out;
}

/** Values to send: only the fields the person may change (XBPM keeps the rest from the task). */
export function valuesToSend(form: TaskForm, values: FormValues): FormValues {
  const out: FormValues = {};
  for (const f of form.fields) {
    if (f.type === "info" || (!f.editable && f.type !== "table")) continue;
    if (f.type === "table" && f.select === "none") continue;
    const v = values[f.key];
    if (v === undefined || v === "") continue;
    out[f.key] = v;
  }
  return out;
}

/** The first required field the person left empty (XBPM checks again, this only saves a trip). */
export function missingField(form: TaskForm, values: FormValues): TaskField | undefined {
  return form.fields.find((f) => {
    if (!f.required || !f.editable || f.type === "info" || f.type === "boolean") return false;
    if (f.type === "table") {
      const rows = form.values[f.key];
      return f.select !== "none" && Array.isArray(rows) && rows.length > 0 && !(values[f.key] as unknown[] | undefined)?.length;
    }
    const v = values[f.key];
    return v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
  });
}

/** A value of a read only field or a table cell as text. */
export function show(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "✓" : "–";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
