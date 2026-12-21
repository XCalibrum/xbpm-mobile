import { getLocales } from "expo-localization";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { XbpmClient } from "./client";
import { AppError } from "./errors";
import { LangContext, langOf } from "./i18n";
import { discover, login, type Metadata, type OpenAuth } from "./oauth";
import { normalizeServer, serverCandidates } from "./server";
import { EMPTY, loadSaved, storeSaved, vault, withRecent, type Saved } from "./store";
import { NO_FEATURES, type Account, type Features, type Lang } from "./types";

export interface Session {
  /** Saved settings were read (until then the app shows nothing). */
  ready: boolean;
  saved: Saved;
  client: XbpmClient | null;
  account: Account | null;
  features: Features;
  lang: Lang;
  connect(server: string): Promise<void>;
  signOut(): Promise<void>;
  /** Reads the account again (features turned on or off in XBPM). */
  refreshAccount(): Promise<void>;
  touchRecent(processId: string): void;
  setLang(lang: Lang | null): void;
}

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
  }, [client]);

  const refreshAccount = useCallback(async () => {
    if (client) setAccount(await client.me());
  }, [client]);

  const touchRecent = useCallback((id: string) => save({ ...saved, recent: withRecent(saved.recent, id) }), [save, saved]);
  const setLang = useCallback((lang: Lang | null) => save({ ...saved, lang }), [save, saved]);

  const lang: Lang = saved.lang ?? langOf(getLocales()[0]?.languageTag);
  const features = useMemo<Features>(() => ({ ...NO_FEATURES, ...(account?.features ?? {}) }), [account]);

  const value: Session = { ready, saved, client, account, features, lang, connect, signOut, refreshAccount, touchRecent, setLang };
  return (
    <SessionContext.Provider value={value}>
      <LangContext.Provider value={lang}>{children}</LangContext.Provider>
    </SessionContext.Provider>
  );
}
