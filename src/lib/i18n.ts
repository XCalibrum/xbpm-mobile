import { createContext, useContext } from "react";
import type { Lang } from "./types";

/** Texts in Polish (the reference set) and English. No long dash and no semicolon between sentences. */
const pl = {
  "app.name": "XBPM",
  "tab.run": "Polecenie",
  "tab.history": "Historia",
  "tab.settings": "Ustawienia",
  "connect.server": "Adres XBPM",
  "connect.placeholder": "xbpm.firma.pl",
  "connect.help": "Ten sam adres, który otwierasz w przeglądarce. Telefon poza siecią firmy łączy się przez most albo VPN.",
  "connect.signin": "Zaloguj się",
  "connect.working": "Łączę z XBPM",
  "run.prompt": "Polecenie",
  "run.placeholder": "Wpisz polecenie albo wklej tekst",
  "run.search": "Szukaj procesu",
  "run.processes": "Procesy",
  "run.empty": "Żaden proces nie jest dostępny w telefonie. W XBPM ustaw w procesie „Dostępny w: Telefon”.",
  "run.noMatch": "Nic nie pasuje do „{query}”.",
  "run.loading": "Wczytuję procesy",
  "run.needsText": "Wpisz polecenie albo wypełnij pola procesu.",
  "form.start": "Uruchom",
  "form.required": "Pole „{label}” jest wymagane.",
  "form.yes": "Tak",
  "form.no": "Nie",
  "form.datePattern": "RRRR-MM-DD",
  "result.working": "Pracuję nad „{name}”",
  "result.waitingHuman": "Czeka na decyzję w XBPM",
  "result.failed": "Nie udało się",
  "result.cancelled": "Przebieg przerwany",
  "result.done": "Gotowe",
  "result.empty": "Proces skończył się bez wyniku.",
  "result.copy": "Kopiuj",
  "result.copied": "Skopiowano",
  "result.share": "Udostępnij",
  "result.open": "Otwórz w XBPM",
  "history.empty": "Tu pojawią się procesy, które uruchomisz.",
  "status.running": "w toku",
  "status.pending": "w kolejce",
  "status.waiting_human": "czeka na osobę",
  "status.waiting_time": "czeka na termin",
  "status.succeeded": "gotowe",
  "status.failed": "błąd",
  "status.cancelled": "przerwany",
  "settings.account": "Konto",
  "settings.server": "Serwer",
  "settings.language": "Język",
  "settings.lang.auto": "Jak w telefonie",
  "settings.signout": "Wyloguj",
  "settings.version": "Wersja {version}",
  "settings.features": "Włączone w XBPM",
  "feature.tasks": "Zadania",
  "feature.files": "Zdjęcia i pliki",
  "feature.agents": "Rozmowy z agentami",
  "feature.push": "Powiadomienia push",
  "common.retry": "Spróbuj ponownie",
  "common.back": "Wróć",
  "error.network": "Nie mogę połączyć się z {server}. Sprawdź adres i połączenie z siecią firmy.",
  "error.notXbpm": "Pod tym adresem nie ma XBPM albo to starsza wersja.",
  "error.disabled": "API dla aplikacji jest wyłączone. Administrator włącza je w XBPM, Ustawienia, System, Aplikacje zewnętrzne.",
  "error.badServer": "Podaj adres https://. Adres http:// działa tylko w sieci lokalnej.",
  "error.signedOut": "Zaloguj się ponownie.",
  "error.cancelled": "Logowanie przerwane.",
  "error.denied": "Nie zgodzono się na dostęp aplikacji.",
  "error.state": "Odpowiedź logowania nie pasuje do tej próby. Zaloguj się jeszcze raz.",
  "error.scope": "Aplikacja nie ma zgody na tę operację. Wyloguj się i zaloguj ponownie.",
  "error.http": "XBPM odpowiedział błędem {status}.",
  "error.server.message": "{message}",
  "error.unknown": "Coś poszło nie tak: {message}",
} as const;

export type Key = keyof typeof pl;

const en: Record<Key, string> = {
  "app.name": "XBPM",
  "tab.run": "Prompt",
  "tab.history": "History",
  "tab.settings": "Settings",
  "connect.server": "XBPM address",
  "connect.placeholder": "xbpm.example.com",
  "connect.help": "The same address you open in the browser. Outside the company network the phone connects through the bridge or a VPN.",
  "connect.signin": "Sign in",
  "connect.working": "Connecting to XBPM",
  "run.prompt": "Prompt",
  "run.placeholder": "Type a prompt or paste text",
  "run.search": "Search processes",
  "run.processes": "Processes",
  "run.empty": "No process is available on the phone. In XBPM set “Available in: Phone” on a process.",
  "run.noMatch": "Nothing matches “{query}”.",
  "run.loading": "Loading processes",
  "run.needsText": "Type a prompt or fill in the process fields.",
  "form.start": "Run",
  "form.required": "“{label}” is required.",
  "form.yes": "Yes",
  "form.no": "No",
  "form.datePattern": "YYYY-MM-DD",
  "result.working": "Working on “{name}”",
  "result.waitingHuman": "Waiting for a decision in XBPM",
  "result.failed": "It did not work",
  "result.cancelled": "Run cancelled",
  "result.done": "Done",
  "result.empty": "The process ended without a result.",
  "result.copy": "Copy",
  "result.copied": "Copied",
  "result.share": "Share",
  "result.open": "Open in XBPM",
  "history.empty": "Processes you run will show up here.",
  "status.running": "running",
  "status.pending": "queued",
  "status.waiting_human": "waiting for a person",
  "status.waiting_time": "waiting for a date",
  "status.succeeded": "done",
  "status.failed": "error",
  "status.cancelled": "cancelled",
  "settings.account": "Account",
  "settings.server": "Server",
  "settings.language": "Language",
  "settings.lang.auto": "Like the phone",
  "settings.signout": "Sign out",
  "settings.version": "Version {version}",
  "settings.features": "Turned on in XBPM",
  "feature.tasks": "Tasks",
  "feature.files": "Photos and files",
  "feature.agents": "Chats with agents",
  "feature.push": "Push notifications",
  "common.retry": "Try again",
  "common.back": "Back",
  "error.network": "Cannot connect to {server}. Check the address and the connection to the company network.",
  "error.notXbpm": "There is no XBPM at this address, or it is an older version.",
  "error.disabled": "The app API is turned off. An administrator turns it on in XBPM, Settings, System, External apps.",
  "error.badServer": "Use an https:// address. An http:// address works only on a local network.",
  "error.signedOut": "Sign in again.",
  "error.cancelled": "Sign in cancelled.",
  "error.denied": "Access for the app was not granted.",
  "error.state": "The sign in answer does not match this attempt. Sign in once more.",
  "error.scope": "The app has no consent for this. Sign out and sign in again.",
  "error.http": "XBPM answered with error {status}.",
  "error.server.message": "{message}",
  "error.unknown": "Something went wrong: {message}",
};

const TABLES: Record<Lang, Record<Key, string>> = { pl, en };

export function translate(lang: Lang, key: Key, params: Record<string, string> = {}): string {
  const text = TABLES[lang][key] ?? pl[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => params[name] ?? `{${name}}`);
}

/** Language from a locale tag (`pl-PL`, `en-GB`): Polish for Polish, English for everything else. */
export function langOf(tag: string | null | undefined): Lang {
  return (tag ?? "").toLowerCase().startsWith("pl") ? "pl" : "en";
}

export type T = (key: Key, params?: Record<string, string>) => string;

export const LangContext = createContext<Lang>("pl");

export function useT(): T {
  const lang = useContext(LangContext);
  return (key, params) => translate(lang, key, params);
}

/** Text of an error for the person: an `AppError` code or the message of any other error. */
export function errorText(t: T, err: unknown): string {
  if (err && typeof err === "object" && "code" in err && "params" in err) {
    const e = err as { code: string; params: Record<string, string> };
    const key = `error.${e.code}` as Key;
    if (key in pl) return t(key, e.params);
  }
  return t("error.unknown", { message: err instanceof Error ? err.message : String(err) });
}
