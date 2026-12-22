import { MAX_ATTACHMENTS, type AttachmentRef, type PickedFile } from "./types";

/** XBPM takes files up to this size (the server checks again). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** One file on its way to a prompt or a chat: uploaded as soon as it is added, so Send has nothing left to wait for. */
export interface AttachmentItem {
  key: string;
  name: string;
  type: string;
  state: "uploading" | "ready" | "failed";
  ref?: AttachmentRef;
  /** Text of the problem when it failed. */
  error?: string;
}

/** A small store the screens share (the prompt, the form of a process) and the hook below listens to. */
export interface AttachmentStore {
  get(): readonly AttachmentItem[];
  set(items: readonly AttachmentItem[]): void;
  update(key: string, patch: Partial<AttachmentItem>): void;
  subscribe(listener: () => void): () => void;
}

export function createAttachmentStore(): AttachmentStore {
  let items: readonly AttachmentItem[] = [];
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  return {
    get: () => items,
    set(next) {
      items = next;
      emit();
    },
    update(key, patch) {
      items = items.map((i) => (i.key === key ? { ...i, ...patch } : i));
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Ids of the files XBPM already has. */
export function readyIds(items: readonly AttachmentItem[]): string[] {
  return items.flatMap((i) => (i.state === "ready" && i.ref ? [i.ref.id] : []));
}

export function uploading(items: readonly AttachmentItem[]): boolean {
  return items.some((i) => i.state === "uploading");
}

let counter = 0;

export interface Uploader {
  upload(file: PickedFile): Promise<AttachmentRef>;
}

/**
 * Adds files to the store and uploads each one. A file over the limit or beyond the count is refused without a trip
 * to the server. Returns the names refused and why (`count` or `size`).
 */
export async function addFiles(
  store: AttachmentStore,
  uploader: Uploader,
  files: readonly (PickedFile & { size?: number | null })[],
  describe: (err: unknown) => string,
): Promise<{ name: string; reason: "count" | "size" }[]> {
  const refused: { name: string; reason: "count" | "size" }[] = [];
  const accepted: { key: string; file: PickedFile }[] = [];
  let room = MAX_ATTACHMENTS - store.get().length;
  for (const file of files) {
    if (room <= 0) refused.push({ name: file.name, reason: "count" });
    else if (file.size && file.size > MAX_FILE_BYTES) refused.push({ name: file.name, reason: "size" });
    else {
      accepted.push({ key: `a${++counter}`, file });
      room--;
    }
  }
  store.set([...store.get(), ...accepted.map(({ key, file }) => ({ key, name: file.name, type: file.type, state: "uploading" as const }))]);
  await Promise.all(
    accepted.map(async ({ key, file }) => {
      try {
        const ref = await uploader.upload(file);
        store.update(key, { state: "ready", ref });
      } catch (err) {
        store.update(key, { state: "failed", error: describe(err) });
      }
    }),
  );
  return refused;
}

export function removeFile(store: AttachmentStore, key: string): void {
  store.set(store.get().filter((i) => i.key !== key));
}

/** Files the person shared to XBPM from another app wait here until the prompt takes them. */
let waiting: PickedFile[] = [];

export function queueShared(files: readonly PickedFile[]): void {
  waiting = [...waiting, ...files];
}

export function takeShared(): PickedFile[] {
  const out = waiting;
  waiting = [];
  return out;
}

/** The prompt and the form of a process share these files. */
export const promptFiles = createAttachmentStore();

/** A file name that is safe to show and to send (no path, not empty). */
export function fileName(raw: string | null | undefined, fallback: string): string {
  const base = (raw ?? "").split(/[\\/]/).pop()?.trim();
  return base ? base.slice(0, 120) : fallback;
}

export function refusedText(refused: { name: string; reason: "count" | "size" }[], t: (key: "attach.tooMany" | "attach.tooBig", params: Record<string, string>) => string): string {
  const first = refused[0];
  if (!first) return "";
  return first.reason === "count" ? t("attach.tooMany", { max: String(MAX_ATTACHMENTS) }) : t("attach.tooBig", { name: first.name });
}
