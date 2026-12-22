import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";
import type { XbpmClient } from "./client";
import type { Lang } from "./types";

/** What the person sees in Settings about notifications. */
export type PushState = "on" | "off" | "denied" | "unavailable" | "noProject" | "device";

/** How a notification shows while the app is in front (a banner and the list, no sound) and the badge follows tasks. */
export function setupNotifications(): void {
  if (Platform.OS === "web") return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
  if (Platform.OS === "android") {
    // the channel XBPM names in the push message (`channelId: "default"`)
    void Notifications.setNotificationChannelAsync("default", {
      name: "XBPM",
      importance: AndroidImportance.DEFAULT,
    }).catch(() => undefined);
  }
}

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/** Whether this build and this phone can receive push at all. */
export function pushSupport(): "ok" | "device" | "noProject" {
  if (Platform.OS === "web" || !Device.isDevice) return "device";
  return projectId() ? "ok" : "noProject";
}

/** Permission status without asking. */
export async function pushPermission(): Promise<"granted" | "denied" | "undetermined"> {
  if (Platform.OS === "web") return "denied";
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? "granted" : p.canAskAgain ? "undetermined" : "denied";
}

/** Asks for permission when needed, takes the Expo token and gives it to XBPM. */
export async function enablePush(client: XbpmClient, lang: Lang): Promise<PushState> {
  const support = pushSupport();
  if (support !== "ok") return support;
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return "denied";
  const token = await Notifications.getExpoPushTokenAsync({ projectId: projectId() });
  await client.registerPush(token.data, Platform.OS === "ios" ? "ios" : "android", lang);
  return "on";
}

export async function disablePush(client: XbpmClient): Promise<void> {
  await client.unregisterPush();
}

export function setBadge(count: number): void {
  if (Platform.OS === "web") return;
  void Notifications.setBadgeCountAsync(count).catch(() => undefined);
}
