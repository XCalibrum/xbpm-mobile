import type { Lang } from "./types";

/** A date and time from XBPM (ISO) in the language of the app, empty for a text that is not a date. */
export function when(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(lang === "pl" ? "pl-PL" : "en-GB", { dateStyle: "short", timeStyle: "short" });
}
