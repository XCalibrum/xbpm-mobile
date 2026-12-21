# Publishing in the App Store and Google Play

What the owner of the app does once, and what each release needs. The bundle id and package name are
`pl.calibrum.xbpm` (set in `app.json`, they cannot change after the first release).

## Once

### Accounts

| | Apple App Store | Google Play |
|---|---|---|
| Account | Apple Developer Program, **as an organisation** | Google Play Console, **as an organisation** |
| Cost | 99 USD a year | 25 USD once |
| Company check | D-U-N-S number (free from Dun & Bradstreet, up to about 2 weeks), company website, the signer must have authority to bind the company | D-U-N-S number, verification of the organisation and of a contact person |
| Watch out | Apps for a business audience are fine in the public store, a private (custom) app is also possible through Apple Business Manager | A **personal** account made after November 2023 must run a closed test with 12 testers for 14 days before production. An organisation account does not |

Also: a free [Expo](https://expo.dev) account (EAS builds in the cloud, the free tier is enough for a few builds a
month) and `npx eas-cli@latest login`. Run `eas init` once in the repo, it writes the project id to `app.json`
(needed for push tokens).

### Store pages

- **Privacy policy URL** (both stores require it). A page on xbpm.pl: the app sends data only to the XBPM server of
  the user's company, keeps a refresh token on the phone, push notifications (when turned on) pass a task title or a
  process name through Expo, Apple and Google, no analytics, no ads.
- **Apple App Privacy** and **Google Data safety** forms: data linked to the user = user id (sign in), user content
  (prompts, sent to the company's own server), no tracking.
- **Reviewer access.** The app shows nothing without an XBPM server, which is the most common reason for rejection.
  Give the reviewers a demo XBPM reachable from the internet (through the bridge) with a test account and a few
  processes available on the phone, and write the steps in the review notes.
- Category Business (or Productivity), age rating questionnaire, support URL, short and full description (PL and EN).
- Screenshots: iPhone 6.7" (1290 x 2796) and 6.5", iPad if `supportsTablet` stays on, Android phone (at least 2).
  Icon 1024 x 1024 without transparency (Apple).
- Apple export compliance: the app uses only standard encryption (HTTPS), `ITSAppUsesNonExemptEncryption` is false in
  `app.json`.

### Push notifications

- iOS: `eas credentials` creates the APNs key in the Apple account and stores it in Expo.
- Android: a Firebase project with the app `pl.calibrum.xbpm`, the FCM v1 service account key uploaded to Expo
  (`eas credentials`), `google-services.json` referenced from `app.json`.

## Each release

```bash
npx eas-cli@latest build --profile production --platform all
npx eas-cli@latest submit --platform ios       # App Store Connect API key, first time asks for it
npx eas-cli@latest submit --platform android   # Google service account JSON with release rights
```

1. iOS goes to TestFlight first, then *Submit for Review* in App Store Connect (usually 1 to 3 days).
2. Android goes to the internal testing track, then promote to production in Play Console (review from hours to a few
   days, the first one is longer).
3. Bump `version` in `app.json` (build numbers grow by themselves, `autoIncrement`).
4. Small fixes in JavaScript only can go out with `eas update` without a store review (not for new native modules
   or permissions).
