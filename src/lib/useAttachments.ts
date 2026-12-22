import { useCallback, useState, useSyncExternalStore } from "react";
import { addFiles, removeFile, refusedText, type AttachmentStore } from "./attachments";
import { errorText, useT } from "./i18n";
import { useSession } from "./session";
import type { PickedFile } from "./types";

/** Files of one prompt or chat: the list, adding (uploads at once), removing and the problem to show. */
export function useAttachments(store: AttachmentStore) {
  const t = useT();
  const { client } = useSession();
  const items = useSyncExternalStore(store.subscribe, store.get, store.get);
  const [problem, setProblem] = useState("");

  const add = useCallback(
    async (files: readonly (PickedFile & { size?: number | null })[]) => {
      if (!client || !files.length) return;
      setProblem("");
      const refused = await addFiles(store, client, files, (err) => errorText(t, err));
      setProblem(refusedText(refused, t));
    },
    // t changes only with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client, store],
  );

  const remove = useCallback((key: string) => removeFile(store, key), [store]);
  const clear = useCallback(() => store.set([]), [store]);
  return { items, add, remove, clear, problem, setProblem };
}
