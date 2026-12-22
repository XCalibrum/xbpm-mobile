import type { ShareIntent } from "expo-share-intent";
import { fileName } from "./attachments";
import type { PickedFile } from "./types";

/** What another app shared to XBPM, as the prompt text and the files to attach. */
export function shareToPrompt(intent: Pick<ShareIntent, "text" | "webUrl" | "meta" | "files">): { text: string; files: PickedFile[] } {
  const body = (intent.text ?? intent.webUrl ?? "").trim();
  const title = (intent.meta?.title ?? "").trim();
  // a page shared from a browser brings its title: it helps the process, unless the text already holds it
  const text = title && body && !body.includes(title) ? `${title}\n${body}` : body;
  const files = (intent.files ?? []).flatMap((f, i) =>
    f.path ? [{ uri: f.path, name: fileName(f.fileName, `shared-${i + 1}`), type: f.mimeType || "application/octet-stream" }] : [],
  );
  return { text, files };
}

/** The deep link that opens the app from the share sheet or ends the sign in must not become a route of its own. */
export function systemPath(path: string): string | null {
  if (path.includes("dataUrl=") && path.includes("ShareKey")) return "/";
  // the end of the sign in in the system browser: the app already waits for it, no screen to go to
  if (/oauth/.test(path) && /[?&](code|error)=/.test(path)) return null;
  return path;
}
