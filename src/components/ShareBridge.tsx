import { useRouter } from "expo-router";
import { useShareIntentContext } from "expo-share-intent";
import { useEffect } from "react";
import { queueShared } from "../lib/attachments";
import { setDraft } from "../lib/draft";
import { shareToPrompt } from "../lib/share";
import { useSession } from "../lib/session";

/**
 * Text, a link or pictures shared from another app become the prompt: the text goes to the draft, the files wait
 * for the prompt screen, which attaches them. Signed out, the share waits until the person is in.
 */
export function ShareBridge() {
  const router = useRouter();
  const { ready, client } = useSession();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();

  useEffect(() => {
    if (!hasShareIntent || !ready) return;
    const shared = shareToPrompt(shareIntent);
    if (shared.text) setDraft(shared.text);
    if (shared.files.length) queueShared(shared.files);
    resetShareIntent();
    if (client) router.navigate("/");
  }, [hasShareIntent, shareIntent, ready, client, resetShareIntent, router]);

  return null;
}
