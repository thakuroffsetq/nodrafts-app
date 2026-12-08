# noDrafts — Housekeeping app

Expo (React Native) app for hotel housekeepers. Runs on iOS, Android and web from one codebase.
Designed for users who may not read English well: every action is **icon + colour + one short word**,
one big button per screen, English/Spanish everywhere.

## Run it

> Expo SDK 58 needs **Node 22.13+** (`node -v`). Upgrade if you're on Node 20.

```bash
npm install
npx expo start          # then: press w for web, or scan the QR with Expo Go on your phone
```

Demo login: `maria@hotel.com` / `clean123`

On a phone (Expo Go) you get Face ID / fingerprint, GPS hotel detection and haptics.
On web those fall back gracefully (password login, manual hotel pick).

## Flow

1. **Splash**: blue loading screen with the logo
2. **Login**: language flags, email + password. After the first login it offers Face ID / fingerprint.
   Next launch opens the Face ID / fingerprint prompt automatically.
3. **Hotel picker** (only when the user has more than one hotel): logo cards + "Find my hotel" (GPS).
   If location is already allowed and you're at a hotel, it's picked silently.
4. **Tabs**: Rooms · Schedule · Chat · Me

## Where things live

| What | File |
|---|---|
| Brand colours, type scale, touch size | `src/constants/theme.ts` |
| All text (EN + ES) | `src/i18n/strings.ts` |
| **Backend calls (swap mock → real API here)** | `src/services/api.ts` |
| Mock data (hotels, rooms, shifts, chats) | `src/data/mock.ts` |
| Data types (Room, Hotel, Shift…) | `src/data/types.ts` |
| Which tabs each role sees | `src/config/roles.ts` |
| Room status colours / icons | `src/components/status.ts` |
| **The look: colours, type, buttons, notices** | `docs/THEME.md` (and `src/constants/theme.ts`) |
| **Handover notes** | `docs/HANDOFF.md` |
| Face ID / fingerprint | `src/services/biometrics.ts` |
| GPS nearest-hotel | `src/services/location.ts` |
| Screens (Expo Router) | `src/app/` |

### Connecting the real backend
Implement the `Api` interface in `src/services/api.ts` with HTTP calls and replace
`export const api = new MockApi()`. No screen needs to change.

### Adding a role (e.g. General Manager)
Add a screen at `src/app/(tabs)/<name>.tsx`, register it in `TAB_META` and `ALL_TABS`,
then list it under that role in `ROLE_TABS` (`src/config/roles.ts`).

### Open items (waiting on Moin)
- Real room statuses / fields: currently Dirty, Cleaning, Clean, Inspected, DND + Checkout/Stayover, bed type, rush, note.
- Real hotel logos: set `logoUrl` on each hotel; the coloured monogram is a placeholder.
- Production: move the session token from AsyncStorage to `expo-secure-store`.

## Web deploy (Vercel)

The repo is ready for Vercel: `vercel.json` builds the static web app (`npx expo export --platform web` → `dist/`)
and sends every route to `index.html`, so links like `/schedule` work on refresh.

1. On vercel.com: **Add New → Project → Import** this GitHub repo.
2. Leave the settings as they are (they come from `vercel.json`). Node 22.13+ is picked from `package.json` `engines`.
3. **Deploy**. Open the URL on your phone; use the browser's "Add to Home Screen" for an app-like icon.

Locally: `npm run build:web`, then serve `dist/` with any static server that falls back to `index.html`.

### Android app download on the website
The web app offers **"Get the Android app"** (login page + Me tab; hidden in the installed app and on iPhone/iPad).
The file is `public/downloads/noDrafts.apk`, served at `/downloads/noDrafts.apk`.
To update it: build the release APK, copy it over that file, adjust `APK_MB` in `src/services/app-download.ts` if the size changed, and push.

## Full handoff

Design language, every screen, architecture, platform gotchas and the build workflow: **[docs/HANDOFF.md](docs/HANDOFF.md)**.
