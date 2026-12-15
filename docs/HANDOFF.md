# noDrafts Housekeeping — Handoff

For whoever takes the app over (Sushanth first). It covers what the app is, where the look is
defined, how the screens behave, how the code is organised, the platform gotchas we already hit,
how to ship it, and what is still open.

**The look is defined in [THEME.md](THEME.md)** (colours, type, buttons, notices, checklist,
spacing, motion). Read it before changing any screen. Code tokens: `src/constants/theme.ts`.

Last updated 2026-12-08, after the move to the blue brand and the ticked-by-default checklist.

---

## 1. Quick start

| | |
|---|---|
| Stack | Expo SDK **58**, React Native **0.88**, React 19.3, Expo Router, TypeScript, React Compiler on |
| Platforms | Android, iOS, web, from one codebase. Portrait only. Light mode only. |
| Node | **22.13+** (we use Node 24: `PATH=/opt/homebrew/opt/node@24/bin:$PATH`) |
| Demo login | `maria@hotel.com` / `clean123` (web shortcut in dev: `/login?demo=1`) |
| Package id | `com.nodrafts.housekeeping` (Android and iOS) |
| Data | Mock, in memory (`src/data/mock.ts`). Resets when the app restarts. |
| Web preview | nodrafts-app.vercel.app (auto-deploys from `main`) |

```bash
npm install
npx expo start          # w = web, or scan the QR code
npx tsc --noEmit        # typecheck
npx expo lint           # lint (includes React Compiler rules)
```

> **Expo changes every SDK.** Before touching an Expo or React Native API, check the versioned docs
> at `https://docs.expo.dev/versions/v58.0.0/` (rule from `AGENTS.md`).

> **Web dev server gotcha:** the web dev server sometimes keeps serving old code after edits. If a
> change doesn't show up, restart with `npx expo start --web --clear`.

---

## 2. Who it's for

**Users:** hotel housekeepers on a busy shift. Many are not tech-savvy and some don't read English
well. They use the app standing up, often one-handed, between rooms. Managers and executives will
use the same app later, so it must look like a professional work tool, not a game.

**Rules every screen follows:**

1. **Icon + colour + one short word** for every status and action. Readable without the text, and
   without the colour.
2. **One main button per screen**, brand blue, in the thumb zone. Secondary actions are smaller
   white tiles beside it.
3. **English and Spanish everywhere.** No hard-coded strings; everything goes through `t()`.
4. **Nothing destructive in one tap.** Anything that throws work away asks first in our own
   `ConfirmSheet` (never a system alert), and an accidental Start can be undone.
5. **Calm.** White cards on a light canvas, one blue accent, soft pastels only for the five room
   stages. No gradients, glows, dark slabs, 3D pictures or celebrations (see THEME.md).
6. **Fit the screen.** Pages fit without scrolling on normal phones; small phones scale down a little.
7. **Same look whatever the phone's settings.** System text size and display size don't change the
   layout (see 5.4).

---

## 3. Screens and flows

```
Splash ─► Login ─► (Hotel picker, only if more than one hotel) ─► Tabs: Rooms · Schedule · Chat · Me
                                                                    ├─ Room page   /room/[id]
                                                                    └─ Chat thread /chat/[id]
```

Tabs per role come from `src/config/roles.ts` (`ROLE_TABS`). Housekeepers see all four.

- **Splash and login** (`login.tsx`, `splash-overlay.tsx`): blue opening screen with a logo that
  builds itself and zooms into the app (web version is CSS in `public/index.html`; keep the timings in step); language
  flags; email + password; Face ID / fingerprint offered after the first login.
- **Hotel picker** (`select-hotel.tsx`): only for people with several hotels; "Find my hotel" (GPS).
- **Rooms** (`(tabs)/rooms.tsx`): hotel name (tap to switch), date, greeting; filters To do · Ready ·
  All with counts; a two-column grid of room cards, each washed in its stage colour with a white
  status chip ("Do first" in rose when urgent). Pull to refresh.
- **Room page** (`room/[id].tsx`): the core screen. Below.
- **Schedule** (`(tabs)/schedule.tsx`): the week, one colour per hotel, Today highlighted, `‹ This week ›`. Tap the week title for the month calendar (`components/month-sheet.tsx`): dots per shift in hotel colours, tap a day to jump to its week.
- **Chat** (`(tabs)/chat.tsx`, `chat/[id].tsx`): threads, search, filters, staff directory, read ticks.
- **Me** (`(tabs)/profile.tsx`): language (stays here, decided 2026-12-08), hotel, phone unlock,
  Android app download, help, policies, log out.

### The room page

**Header card** in the room's stage colour: back button, "Do first" if urgent, the big room number
and the status chip (while cleaning it also shows the live timer, `Cleaning | 12:05`), a white strip
with bed type and floor, and the manager's note (if any) in a second white strip.

**Checklist card.** Tasks start **ticked** when cleaning starts (decided by Shiva, Moin and
Sushanth). The housekeeper unticks only what they couldn't do; an unticked task shows a "Not done"
tag. Before Start, the list is faded with "Tap Start to begin".

**Bottom bar, by state:**

| Room state | Buttons (left → right) |
|---|---|
| To clean | `Report` · `Do not disturb` · **Start** |
| Cleaning | `Report` · **Done** · `Stop` |
| Do not disturb | `Report` · **Guest is OK now** |
| Ready | `Report` · **Clean again** |

- **Start** shows an 8-second Undo bar (white, blue Undo; a soft blue fill behind it shrinks as the countdown). Undo puts the
  room back to To clean as if Start never happened.
- **Stop** is a quiet tile, always confirmed: "Stop cleaning? Room 204 goes back to To clean. The
  timer is removed."
- **Done** with everything ticked finishes at once and returns to Rooms (no celebration). With
  unticked tasks, a sheet lists them first: "Finish anyway" / "Go back".
- **Report** opens the report sheet: kind, severity, up to 10 photos, details. Sending shows a
  green toast.

---

## 4. Code architecture

```
src/
  app/                 routes (Expo Router). Every file is a screen; _layout.tsx files are navigators.
  components/          UI building blocks (no routes here)
  constants/           theme.ts (ALL tokens), scale.ts (device scaling)
  config/roles.ts      which tabs each role sees
  data/                types.ts (domain types), mock.ts (demo data)
  hooks/               use-fit-scroll, use-keyboard-shown, use-keyboard-viewport (web)
  i18n/                strings.ts (EN + ES), index.tsx (provider, t())
  services/            api.ts (ALL backend access), biometrics, location, haptics, storage
  state/               app-context.tsx (session, hotel, rooms)
```

- **Tokens:** `Colors` (`accent`, `bg`, `card`, `ink*`, stage tints `toClean`, `amber`, `stone`,
  `green`, `checked`, alert tint `rose`), `Tone` (success / warning / danger / info aliases),
  `Brand` (the product-page blue scale), `Type`, `Font` (Geist), `Radius`, `Space`. Never hard-code
  a colour, size or font.
- **Scaling:** `sz()` for sizes, `fz()` for font sizes (cancels the system text size), `tap()` for
  touch targets (never below 48). Density is two numbers in `scale.ts` (`TEXT` 0.92, `SIZE` 0.9).
- **State:** `AppProvider` holds session, user, hotel and rooms. Room changes are optimistic.
- **Data access:** screens never fetch; they call `api.*` in `src/services/api.ts`.
- **i18n:** `t('key', { vars })` with typed keys. Add every string in both `en` and `es`.
- **Statuses, checklist, issue kinds:** defined once in `src/components/status.ts`.

Main components: `BigButton` (primary / danger / secondary / ghost; md · lg · xl), `Tag` (status
chip), `ChecklistCard`, `RoomCard`, `Sheet` and `ConfirmSheet`, `ReportSheet`, `Segmented`,
`StickyBar`, `Frosted` + `BlurHost`/`BlurTarget`, `TabBar`, `Icon` (Lucide, semantic names),
`Illo` (a line icon in a flat tinted tile; the name is historical), `Logo`, `HotelLogo`.

---

## 5. Platform notes and gotchas

### 5.1 Android blur

On Android, `expo-blur`'s `BlurView` draws **only a tint** unless it has a target. Every screen with
frosted bars is wrapped like this:

```tsx
<BlurHost>                        // one per screen
  <BlurTarget style={{ flex: 1 }}> // wraps the SCROLLING content only
    <FlatList … />
  </BlurTarget>
  <Frosted … />                    // sibling rendered after the target
</BlurHost>
```

`Frosted` then uses `blurMethod="dimezisBlurViewSdk31Plus"` with `blurTarget`. There's no gradient
mask on native, so the soft edge is a **solid tint at the blur's edge that fades out**. Without that,
a visible line appears where the blur stops. iOS and web blur whatever is behind, so there
`BlurTarget` is a plain View.

### 5.2 Keyboard (edge-to-edge Android)

Android draws edge-to-edge, so **the window no longer resizes for the keyboard**. Rules:

- Always pass `behavior="padding"` to `KeyboardAvoidingView` on both platforms (not on web).
- KeyboardAvoidingView padding only moves **in-flow** children. If the screen uses absolutely-placed
  header, list or composer (like the chat thread), put them inside an inner `<View style={{ flex: 1 }}>`
  inside the KAV.
- Drop the bottom safe-area padding while the keyboard is up (`useKeyboardShown()`); the keyboard
  already covers the navigation bar.
- Web uses `useKeyboardViewport()` (visual viewport) instead.

### 5.3 Sheets on Android

- `Modal` is always edge-to-edge in RN 0.88; `Sheet` passes `statusBarTranslucent navigationBarTranslucent`
  so the safe-area insets line up.
- **Never give a button `flex: 1` inside a content-sized parent.** On native, `flex: 1` makes
  `flexBasis: 0`, so the button counts as 0 tall when the sheet measures itself, and the last button
  hangs off the screen. (Browsers apply a minimum height, so web hid this.) `BigButton`'s
  secondary/ghost variants use a fixed height for this reason.

### 5.4 System text size and display size are cancelled

The layout is built for exact sizes, so the phone's settings must not change it:

- **Text size:** `fz()` / `nf()` divide by `PixelRatio.getFontScale()`. Every font size and line
  height must go through them; a raw `fontSize: 17` will grow with the system setting.
- **Display size:** `SCALE` follows the window width in both directions (0.80–1.12), so zooming the
  display in or out keeps the same proportions.
- Both are read **at startup**; after changing a setting, fully close and reopen the app.

### 5.5 Other notes

- **Fit-to-screen scrolling:** `useFitScroll()` disables scrolling and overscroll when content fits.
  Rooms uses `keepBounce` so pull-to-refresh still works.
- **React Compiler lint:** no reading refs during render, and no `setState` directly in an effect
  body (use subscriptions, or the "adjust state during render" pattern).
- **Web:** scrollbars are hidden globally; browser blur uses `backdrop-filter` with a CSS mask fade.
- **Testing on a device over adb:** `uiautomator dump` silently returns a stale file while looping
  animations run. Use screenshots (`adb exec-out screencap -p`). Screenshots are black when the phone
  is locked or a biometric prompt is showing.

---


## 6. Workflow

### 6.1 Before calling anything done

```bash
npx tsc --noEmit
npx expo lint
```

Then look at it on web at phone sizes (390×844, 375×667, 360×800), and on a real device for
anything native (blur, keyboard, sheets, haptics).

### 6.2 Rules of the codebase

- **Install packages with `npx expo install <pkg>`**, never `npm install <pkg>`.
- **Never hand-edit `android/` or `ios/`.** They're generated. Configure native behaviour in
  `app.json` or a config plugin.
- **All text in `strings.ts`** (EN + ES). **All backend access in `api.ts`.** **All sizes through
  `sz` / `fz`.** **All colours from `theme.ts`.** **All alerts as `ConfirmSheet`.**

### 6.3 Android APK for device testing (local)

```bash
cd android
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" \
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

If `app.json` or icons changed, first `CI=1 npx expo prebuild --platform android --no-install`.
Keep `-PreactNativeArchitectures=arm64-v8a`: all four ABIs give a 112 MB APK, over GitHub's limit.

### 6.4 App Store and Play Store (EAS) — target: in the stores within about two weeks

`eas.json` is in the repo with two profiles: `preview` (internal; Android builds an installable
APK) and `production` (store builds, build number bumped automatically, version kept on EAS).

Steps still to do, in order:

1. `npx eas-cli@latest login`, then `npx eas-cli@latest init` to create the EAS project (adds
   `extra.eas.projectId` to `app.json`).
2. **Apple:** an Apple Developer account (organisation), the app record in App Store Connect with
   bundle id `com.nodrafts.housekeeping`. **Google:** a Play Console app with the same package name.
3. `npx eas-cli@latest build --platform ios --profile production` (EAS creates the signing
   credentials), then `npx eas-cli@latest submit --platform ios` → TestFlight.
4. Same for Android (`--platform android`), first upload to an internal testing track.
5. Store listing: name, description (EN + ES), screenshots (6.9" and 6.5" iPhone, Android phone),
   privacy policy URL, support URL, the App Privacy form (we collect email, location for hotel
   detection, photos in reports), and a demo account for Apple's review.
6. Replace the mock API with the real one before the store build (section 7).

### 6.5 Git and deploys

Code: `github.com/thakuroffsetq/nodrafts-app`, branch `main` (local branch `master`, push with
`git push origin master:main`). Vercel auto-deploys `main` to nodrafts-app.vercel.app; commits must
be authored by `thakuroffsetq` or Vercel blocks the deploy. The team plans to move to a repo in the
`nodrafts` GitHub organisation with version branches.

---

## 7. Connecting the real backend

1. Implement the `Api` interface in `src/services/api.ts` with HTTP calls (login, resume, hotels,
   rooms, setRoomStatus, setChecks, reportIssue, shifts, threads, thread, people, openDirect,
   messages, sendMessage), and replace `export const api = new MockApi()`. No screen needs to change.
2. Align `src/data/types.ts` with the real payloads. Room shape today: `id, hotelId, number, floor,
   status, cleanType, bed, rush, note?, startedAt?, finishedAt?, checks?`.
3. Behaviours the backend must support:
   - **Start** (`setRoomStatus(id, 'in_progress')`) sets `startedAt` and sets **every task ticked**
     (`checks` all true). This matches the ticked-by-default checklist.
   - **Undo / Stop** (`setRoomStatus(id, 'dirty')` on a room being cleaned) clears `startedAt`,
     `finishedAt` and `checks`; ideally it logs the start and stop for the manager.
   - **Checklist:** `setChecks` is sent on every tick or untick. The unticked tasks at Done are the
     "skipped" ones the manager should see. **Open question for Moin:** does the backend store
     skipped tasks, and does it want a reason?
   - **Report photos:** local URIs today; the real API needs an upload step.
4. Move the session token from AsyncStorage to `expo-secure-store` (`src/services/storage.ts`).

---

## 8. Open items

- **Real API and data** (Moin): final room statuses and fields; real hotel logos (`logoUrl`; a
  coloured monogram shows until then); the skipped-tasks question above.
- **Store release:** section 6.4. Nothing on EAS, Apple or Google is set up yet.
- **Spanish** on the newest room page wasn't visually checked; long labels truncate with "…".
- **Supervisor and GM screens:** only the tab plumbing exists (`roles.ts`).
- **No iOS device testing yet.** Android tested on a Galaxy S25 and an Android 7 phone.
- Moin suggested putting the hotel selector beside the date on Rooms; not adopted (layout approved
  as is on 2026-12-08), noted in case it comes back.
