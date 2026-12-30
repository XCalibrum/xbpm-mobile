import { getLocales } from "expo-localization";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { setLook } from "./look";
import { AppState } from "react-native";
import { XbpmClient } from "./client";
import { AppError } from "./errors";
import { LangContext, langOf } from "./i18n";
import { discover, login, type Metadata, type OpenAuth } from "./oauth";
import { normalizeServer, serverCandidates } from "./server";
import { EMPTY, loadSaved, storeSaved, vault, withRecent, type Saved } from "./store";
import { ThemeContext } from "../components/ui";
import { NO_FEATURES, type Account, type Features, type Lang, type OpenTask, type Theme } from "./types";

export interface Session {
  /** Saved settings were read (until then the app shows nothing). */
  ready: boolean;
  saved: Saved;
  client: XbpmClient | null;
  account: Account | null;
  features: Features;
  /** Open tasks of the person (null until read or when tasks are off). Refreshed while the app is open. */
  tasks: OpenTask[] | null;
  lang: Lang;
  connect(server: string): Promise<void>;
  signOut(): Promise<void>;
  /** Reads the account again (features turned on or off in XBPM). */
  refreshAccount(): Promise<void>;
  refreshTasks(): Promise<OpenTask[] | null>;
  touchRecent(processId: string): void;
  setLang(lang: Lang | null): void;
  setPush(on: boolean): void;
  setTheme(theme: Theme): void;
}

/** How often the open tasks are read while the app is in front. */
const TASKS_POLL_MS = 30_000;

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const s = useContext(SessionContext);
  if (!s) throw new Error("useSession outside SessionProvider");
  return s;
}

const systemOpenAuth: OpenAuth = (url, redirect) => WebBrowser.openAuthSessionAsync(url, redirect);

/** Finds XBPM at the typed address (or its site root when a page address was pasted). */
async function find(server: string): Promise<{ server: string; meta: Metadata }> {
  let last: unknown = new AppError("notXbpm");
  for (const candidate of serverCandidates(server)) {
    try {
      return { server: candidate, meta: await discover(candidate) };
    } catch (err) {
      last = err;
      if (err instanceof AppError && err.code === "disabled") break;
    }
  }
  throw last;
}

export function SessionProvider({ children, openAuth = systemOpenAuth }: { children: ReactNode; openAuth?: OpenAuth }) {
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [client, setClient] = useState<XbpmClient | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [tasks, setTasks] = useState<OpenTask[] | null>(null);

  // the mascot follows the XBPM system; it stays after signing out, until another account says otherwise
  useEffect(() => {
    if (account) setLook(account.look ?? "");
  }, [account]);

  const save = useCallback((next: Saved) => {
    setSaved(next);
    void storeSaved(next);
  }, []);

  useEffect(() => {
    void (async () => {
      const s = await loadSaved();
      setSaved(s);
      if (s.meta && (await vault.load())) {
        const c = new XbpmClient(s.meta, vault);
        setClient(c);
        c.me().then(setAccount, (err: unknown) => {
          if (err instanceof AppError && err.code === "signedOut") setClient(null);
        });
      }
      setReady(true);
    })();
  }, []);

  const connect = useCallback(
    async (raw: string) => {
      const normal = normalizeServer(raw);
      if (!normal) throw new AppError("badServer");
      const found = await find(normal);
      const tokens = await login(found.meta, openAuth);
      const c = new XbpmClient(found.meta, vault);
      await c.accept(tokens);
      const me = await c.me();
      save({ ...saved, server: found.server, meta: found.meta });
      setAccount(me);
      setClient(c);
    },
    [openAuth, save, saved],
  );

  const signOut = useCallback(async () => {
    if (client) {
      await client.unregisterPush().catch(() => undefined);
      await client.signOut();
    }
    setClient(null);
    setAccount(null);
    setTasks(null);
  }, [client]);

  const refreshAccount = useCallback(async () => {
    if (client) setAccount(await client.me());
  }, [client]);

  const tasksOn = Boolean(account?.features?.tasks);
  const refreshTasks = useCallback(async () => {
    if (!client || !tasksOn) return null;
    try {
      const items = await client.tasks();
      setTasks(items);
      return items;
    } catch {
      return null;
    }
  }, [client, tasksOn]);

  // the list of tasks follows XBPM while the app is open (the push notification wakes the phone when it is not)
  const refreshRef = useRef(refreshTasks);
  useEffect(() => {
    refreshRef.current = refreshTasks;
  }, [refreshTasks]);
  useEffect(() => {
    if (!client || !tasksOn) return;
    void refreshRef.current();
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = () => {
      stop();
      timer = setInterval(() => void refreshRef.current(), TASKS_POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = undefined;
    };
    start();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void refreshRef.current();
        start();
      } else stop();
    });
    return () => {
      stop();
      sub.remove();
    };
  }, [client, tasksOn]);

  const touchRecent = useCallback((id: string) => save({ ...saved, recent: withRecent(saved.recent, id) }), [save, saved]);
  const setLang = useCallback((lang: Lang | null) => save({ ...saved, lang }), [save, saved]);

  const setTheme = useCallback((theme: Theme) => save({ ...saved, theme }), [save, saved]);
  const setPush = useCallback((on: boolean) => save({ ...saved, push: on }), [save, saved]);

  const lang: Lang = saved.lang ?? langOf(getLocales()[0]?.languageTag);
  useEffect(() => {
    client?.speak(lang);
  }, [client, lang]);
  const features = useMemo<Features>(() => ({ ...NO_FEATURES, ...(account?.features ?? {}) }), [account]);

  const value: Session = { ready, saved, client, account, features, tasks: client && tasksOn ? tasks : null, lang, connect, signOut, refreshAccount, refreshTasks, touchRecent, setLang, setPush, setTheme };
  return (
    <SessionContext.Provider value={value}>
      <LangContext.Provider value={lang}>
        <ThemeContext.Provider value={saved.theme}>{children}</ThemeContext.Provider>
      </LangContext.Provider>
    </SessionContext.Provider>
  );
}
