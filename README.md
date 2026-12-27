# XBPM Mobile

XBPM on your phone (iPhone and Android). Type a prompt or paste text, pick an XBPM process and get the result:
copy it or share it to another app. The app is the phone companion of
[XBPM Desktop](https://github.com/XCalibrum/xbpm-desktop) and works the same way.

*Polski opis niżej.*

## How it works

1. In XBPM an administrator turns on the external API (Settings, System tab, External apps), turns on *Phone* and
   marks processes as *Available in: Phone*.
2. In the app you type your XBPM address and sign in. The system browser shows the XBPM sign in and consent pages
   (OAuth 2.0 Authorization Code with PKCE, RFC 8252). The code comes back on the app's own scheme
   `pl.calibrum.xbpm:/oauth`, which XBPM accepts only for this app. The app never sees your password and keeps only
   a refresh token, in the iOS Keychain or the Android Keystore (readable after the first unlock, never moved to
   another device). XBPM rotates the refresh token and drops the consent when an old one is used again.
3. Type a prompt and tap a process. Recently used processes come first. A process that needs more than the prompt
   opens a small form (text, numbers, dates, yes or no, choices).
4. The octopus works until the run ends, then shows the result with *Copy*, *Share* and *Open in XBPM*.
5. *History* lists your latest runs, from XBPM and from the apps. *Settings* shows the account, what the
   administrator turned on, notifications, the language, the look (light, dark or like the phone) and *Sign out*
   (XBPM forgets the refresh token).

The app talks only to your XBPM server, through the public API `/api/ext/v1`. No telemetry.

### Tasks, chats, files and sharing

Each of these is turned on by the administrator in XBPM (Settings, System, External apps, Phone) and shows up in the
app only when it is on.

- **Tasks**: approvals, questions from agents and forms waiting for you. Open one to read its content (Markdown with
  tables, links and pictures), fill in the form and approve, reject, answer or tick it off. The tab shows the number
  of open tasks, and so does the app icon. In a team, *I'll take it* tells the others who works on a task, the list
  shows who has it, and it can be released or taken over (it lapses after 30 minutes without activity).
- **Agents**: search the agents made available on the phone and chat. The answer arrives as it is complete (the
  phone checks the chat every moment). *Stop* cancels an answer, a star keeps a chat, the history has search and
  pages. Chats are the same ones as in XBPM.
- **Photos and files**: add a photo from the camera, a picture from the gallery or a file to a prompt, a process form
  or a chat. Files go to XBPM as soon as they are added (10 MB and 10 files at most). The microphone is never used.
- **Share to XBPM**: in any app choose *Share*, then XBPM. The text or link becomes the prompt, pictures and PDFs
  become attachments. Pick the process and run it.
- **QR code**: in XBPM, My settings, Connected apps, *Show a QR code for the phone*. In the app choose *Scan a QR
  code* instead of typing the address.
- **Pilot**: with the Pilot add-on of XBPM, a tab lists your remotes (search and pages). Tap a button and the action
  (a process, an MCP tool or an agent) runs on the server with your rights. Below the remote you see what is happening
  and what each button runs. A sign in made before this needs one more sign in, the app asks for it. Remotes are built
  in XBPM in the browser.

The tasks, the chats and the markdown are drawn with native components. Text from agents is never shown as HTML:
raw HTML appears as plain text, a link opens only as http, https, mailto or tel, and a picture loads only from your
XBPM or from an https address.

### Push notifications

When the administrator turns on *Push notifications*, the XBPM server sends a short message (the task title or the
process name) to the [Expo Push service](https://docs.expo.dev/push-notifications/overview/), which passes it to
Apple (APNs) or Google (FCM). No store keys are needed on the XBPM server. The server must reach
`https://exp.host`. Without push the app checks for changes every 30 seconds while it is open. Push needs an Expo project id in
`app.json` (`extra.eas.projectId`, created by `eas init`). Without it the app says so in Settings and works without push.

## For IT

- The phone must reach XBPM: in the company network (Wi-Fi), through a VPN, or from the internet through the
  XBPM bridge (Cloudflare). The address must be `https://`, plain `http://` is accepted only for local addresses
  (private IPv4, `.local`, `.lan`).
- Revoke access of a phone in XBPM, My settings, Connected apps (or an administrator for any user). The phone is
  signed out at its next call.
- The app has no administrator settings of its own and no hidden server addresses.

## Development

Expo SDK 58 (React Native, TypeScript, Expo Router). Needs Node.js 22.13 or newer.

```bash
npm install
npm test          # jest (jest-expo)
npm run lint      # eslint and tsc
npm run web       # quick look in the browser (sign in does not work there, the scheme is for phones)
```

Signing in needs the app's own scheme, so use a development build instead of Expo Go:

```bash
npx eas-cli@latest build --profile development --platform android   # or ios
npx expo start --dev-client
```

`ios/` and `android/` are generated from `app.json` (Continuous Native Generation) and are not kept in the repo.

## Releases

Builds are made in the cloud with EAS (`eas build --profile production`), so iOS builds need no Mac. See
[docs/STORES.md](docs/STORES.md) for App Store and Google Play.

## Licence

Apache License 2.0, see [LICENSE](LICENSE) and [NOTICE](NOTICE).

---

## Po polsku

XBPM w telefonie (iPhone i Android). Wpisujesz polecenie albo wklejasz tekst, wybierasz proces XBPM i dostajesz
wynik: kopiujesz go albo udostępniasz do innej aplikacji. To telefoniczny odpowiednik XBPM Desktop.

1. Administrator XBPM włącza API dla aplikacji (Ustawienia, System, Aplikacje zewnętrzne), włącza *Telefon* i
   zaznacza w procesach *Dostępny w: Telefon*.
2. W aplikacji wpisujesz adres XBPM i logujesz się w przeglądarce systemowej (OAuth z PKCE). Aplikacja nie zna
   hasła, trzyma tylko token odświeżający w Keychain (iOS) albo Keystore (Android).
3. Wpisujesz polecenie i dotykasz procesu. Proces z dodatkowymi polami otwiera mały formularz.
4. Wynik kopiujesz, udostępniasz albo otwierasz w XBPM. Historia pokazuje ostatnie przebiegi.
5. Gdy administrator włączy: zadania do zatwierdzenia i odpowiedzi (z liczbą na ikonie), rozmowy z agentami,
   zdjęcia i pliki w poleceniu, menu *Udostępnij* z innych aplikacji (tekst, link, obraz, PDF) oraz kod QR z adresem
   serwera (XBPM, Moje ustawienia, Połączone aplikacje).
6. Gdy zadanie może wziąć kilka osób, *Biorę to* pokazuje innym, kto nad nim pracuje. Widać to też na liście, a
   zadanie można oddać albo przejąć (samo się zwalnia po 30 minutach bez aktywności).
7. Z dodatkiem Pilot zakładka *Pilot* pokazuje Twoje piloty. Przycisk uruchamia akcję na serwerze z Twoimi prawami,
   a pod pilotem widać, co się dzieje i co uruchamia każdy przycisk. Po starszym logowaniu aplikacja poprosi o
   ponowne. Piloty układa się w XBPM w przeglądarce.

Powiadomienia push (gdy administrator je włączy) idą przez usługę Expo do Apple i Google. Serwer wysyła tylko tytuł
zadania albo nazwę procesu. Dostęp telefonu odbierasz w XBPM, Moje ustawienia, Połączone aplikacje.
