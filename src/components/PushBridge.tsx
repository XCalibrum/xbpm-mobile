import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { enablePush, setBadge, setupNotifications } from "../lib/push";
import { routeOf } from "../lib/pushRoute";
import { useSession } from "../lib/session";

setupNotifications();

/**
 * Keeps push notifications going without a screen: registers the phone with XBPM once signed in (when XBPM has push
 * on and the person did not turn it off), opens the task or the run a tapped notification is about, and keeps the
 * number on the app icon equal to the open tasks.
 */
export function PushBridge() {
  const router = useRouter();
  const { client, features, saved, lang, tasks } = useSession();
  const last = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!client || !features.push || !saved.push) return;
    enablePush(client, lang).catch(() => undefined);
  }, [client, features.push, saved.push, lang]);

  useEffect(() => {
    if (Platform.OS === "web" || !client || !last) return;
    const key = last.notification.request.identifier;
    if (handled.current === key || last.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    handled.current = key;
    const target = routeOf(last.notification.request.content.data);
    if (target) router.push(target);
  }, [client, last, router]);

  const count = tasks?.length;
  useEffect(() => {
    if (count !== undefined) setBadge(count);
  }, [count]);

  return null;
}
