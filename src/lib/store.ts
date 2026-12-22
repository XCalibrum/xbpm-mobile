import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { TokenVault } from "./client";
import type { Metadata } from "./oauth";
import type { Lang, Theme } from "./types";

/**
 * What the app keeps on the phone. The refresh token goes to the Keychain (iOS) or the Keystore (Android), readable
 * only after the first unlock and never moved to another device. Settings are small, so they live there too.
 * In the browser preview (web) both use localStorage.
 */

const TOKEN_KEY = "xbpm.refresh";
const SETTINGS_KEY = "xbpm.settings";

export interface Saved {
  /** XBPM address as typed (normalised). */
  server: string;
  /** Metadata read when signing in (endpoints, scopes). */
  meta: Metadata | null;
  /** Language picked by hand, null = like the phone. */
  lang: Lang | null;
  /** Process ids, most recently used first. */
  recent: string[];
  /** Look picked by hand, `auto` = like the phone. */
  theme: Theme;
  /** Push notifications wanted on this phone (still needs XBPM to have them on and the person's permission). */
  push: boolean;
}

export const EMPTY: Saved = { server: "", meta: null, lang: null, recent: [], theme: "auto", push: true };
export const RECENT_MAX = 8;

const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key, OPTIONS);
}

async function setItem(key: string, value: string | null): Promise<void> {
  if (Platform.OS === "web") {
    if (value === null) globalThis.localStorage?.removeItem(key);
    else globalThis.localStorage?.setItem(key, value);
    return;
  }
  if (value === null) await SecureStore.deleteItemAsync(key, OPTIONS);
  else await SecureStore.setItemAsync(key, value, OPTIONS);
}

export const vault: TokenVault = {
  load: () => getItem(TOKEN_KEY),
  save: (token) => setItem(TOKEN_KEY, token),
};

export async function loadSaved(): Promise<Saved> {
  try {
    const raw = await getItem(SETTINGS_KEY);
    const data = raw ? (JSON.parse(raw) as Partial<Saved>) : {};
    return {
      server: typeof data.server === "string" ? data.server : "",
      meta: data.meta ?? null,
      lang: data.lang === "pl" || data.lang === "en" ? data.lang : null,
      recent: Array.isArray(data.recent) ? data.recent.filter((x) => typeof x === "string").slice(0, RECENT_MAX) : [],
      theme: data.theme === "light" || data.theme === "dark" ? data.theme : "auto",
      push: data.push !== false,
    };
  } catch {
    return EMPTY;
  }
}

export async function storeSaved(saved: Saved): Promise<void> {
  await setItem(SETTINGS_KEY, JSON.stringify(saved));
}

/** The process goes to the front of the recent list. */
export function withRecent(recent: readonly string[], id: string): string[] {
  return [id, ...recent.filter((x) => x !== id)].slice(0, RECENT_MAX);
}
