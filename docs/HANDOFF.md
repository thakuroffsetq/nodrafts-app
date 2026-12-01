# noDrafts Housekeeping — Handoff

This document is for the people taking the app over: developers, a designer, and whoever connects
the real backend. It covers what the app is, the design language, how every screen behaves, how the
code is organised, the platform gotchas we already hit, and the day-to-day workflow.

For a 2-minute start, read **1. Quick start** and **10. Workflow**. Read **9. Platform notes** before
changing sheets, keyboards, blur or text sizes; each item there cost real time to find.

---

## Contents

1. [Quick start](#1-quick-start)
2. [Who it's for and the design principles](#2-who-its-for-and-the-design-principles)
3. [Design tokens](#3-design-tokens)
4. [Visual vocabulary: illustrations, icons, statuses](#4-visual-vocabulary)
5. [Motion and haptics](#5-motion-and-haptics)
6. [Surfaces: cards, frosted bars, sheets](#6-surfaces)
7. [Screens and flows](#7-screens-and-flows)
8. [Code architecture](#8-code-architecture)
9. [Platform notes and gotchas](#9-platform-notes-and-gotchas)
10. [Workflow: run, check, test, build](#10-workflow)
11. [Connecting the real backend](#11-connecting-the-real-backend)
12. [Open items and known limits](#12-open-items-and-known-limits)

---

## 1. Quick start

| | |
|---|---|
| Stack | Expo SDK **58**, React Native **0.88**, React 19.3, Expo Router, TypeScript, React Compiler on |
| Platforms | Android, iOS, web, from one codebase. Portrait only. Light mode only. |
| Node | **22.13+** (we use Node 24: `PATH=/opt/homebrew/opt/node@24/bin:$PATH`) |
| Demo login | `maria@hotel.com` / `clean123` |
| Package id | `com.nodrafts.housekeeping` (Android and iOS) |
| Data | Mock, in memory (`src/data/mock.ts`). Resets when the app restarts. |

```bash
npm install
npx expo start          # w = web, or scan the QR code
npx tsc --noEmit        # typecheck
npx expo lint           # lint (includes React Compiler rules)
```

Expo Go works for most things. Native blur on Android, the keyboard behaviour and the release look
are best checked in a real build (see [10. Workflow](#10-workflow)).

> **Expo changes every SDK.** Before touching an Expo or React Native API, check the versioned docs
> at `https://docs.expo.dev/versions/v58.0.0/` (rule from `AGENTS.md`). Several APIs used here
> (BlurTargetView, edge-to-edge, keyboard handling) behave differently from older SDKs.

---

## 2. Who it's for and the design principles

**Users:** hotel housekeepers. Many are not tech-savvy and some don't read English well. They use
the app standing up, often with one hand, between rooms. The client contact is Shiva; Moin owns the
real room data and API.

**Principles. Every new screen should follow these:**

1. **Picture + colour + one short word.** Every status and action has a 3D illustration or icon, a
   colour, and one or two words. It must be readable with the text removed, and with the colour removed.
2. **One main button per screen**, big, in the thumb zone at the bottom. Secondary actions are
   smaller tiles beside it.
3. **English and Spanish everywhere.** No hard-coded strings; everything goes through `t()`.
4. **Nothing destructive in one tap.** Anything that throws work away asks first in one of our own
   sheets (never a system alert), and an accidental Start can be undone.
5. **Feel it.** Every tap has a haptic from one shared vocabulary; important moments have a short,
   calm animation.
6. **Fit the screen.** Pages are designed to fit without scrolling on normal phones. If everything
   fits, scrolling is switched off. Small phones scale down a little instead of cramming.
7. **The app looks the same whatever the phone's settings.** System text size and display size don't
   change the layout (see [9.4](#94-system-text-size-and-display-size-are-cancelled)).

**Look:** "soft premium". A calm light-grey canvas, white rounded cards, plum (#441949, from the
production app) as the accent, softly tinted status pills, a glow only on the one primary action,
and dark "Dynamic Island" style surfaces (`night`) for live things like progress and timers.

---

## 3. Design tokens

All tokens live in `src/constants/theme.ts` (scaling helpers in `src/constants/scale.ts`).
**Never hard-code a size, colour or font.** Use the tokens and helpers below.

### 3.1 Colours

| Token | Value | Use |
|---|---|---|
| `plum` | `#441949` | Brand accent, primary buttons, active tab, links |
| `plumDeep` | `#2A0D2E` | Gradient end on primary buttons |
| `plumBright` | `#7A3383` | Gradient start, highlights |
| `plumSoft` / `plumLine` | `#F3ECF4` / `#E4D5E6` | Soft plum backgrounds and borders |
| `bg` | `#F2F1F5` | Page canvas |
| `card` / `cardAlt` | `#FFFFFF` / `#F8F7FA` | Cards, tiles |
| `ink` / `inkSoft` / `inkFaint` | `#17141A` / `#5B5560` / `#9C97A2` | Text: primary / secondary / hints |
| `hairline` | `rgba(23,20,26,0.07)` | Dividers, borders |
| `night` / `nightTrack` | `#141116` / `#2B2730` | Dark "island" surfaces: progress pill, undo bar, toasts |
| `glowGreen` | `#3DDC84` | Progress glow, success sparkle |

**Semantic tints.** Each one is `{ fg, bg, border }`, used for pills, tiles and badges:

| Tint | fg | Meaning |
|---|---|---|
| `rose` | `#C23452` | To clean, Do first, problems, Stop, Log out |
| `amber` | `#B25E09` | Cleaning (in progress), notes, medium severity |
| `green` | `#18804A` | Clean / done, success |
| `blue` | `#2457C5` | Inspected, beds |
| `slate` | `#5C5A66` | Do not disturb, neutral facts (floor) |
| `violet` | `#6D3FC4` | Guest status (checkout / stayover), info |

Amber yellow `#FFC56B` is used for the live timer digits and the Undo button on dark surfaces.

### 3.2 Type

Font: **Inter** (400 / 500 / 600 / 700) via `@expo-google-fonts/inter`, loaded in `src/app/_layout.tsx`.

| Style | Size / line | Weight | Use |
|---|---|---|---|
| `Type.display` | 34 / 40 | Bold, −1 tracking | Big moments ("Nice work!") |
| `Type.title` | 28 / 34 | Bold | Screen titles, sheet titles (24) |
| `Type.headline` | 20 / 26 | Semibold | Section headlines, empty states |
| `Type.body` / `bodyStrong` | 17 / 24 | Regular / Semibold | Body text, row labels |
| `Type.callout` | 15 / 20 | Medium | Secondary text, facts |
| `Type.caption` | 13 / 18 | Medium | Small pills, hints |
| `Type.overline` | 12 / 16 | Semibold, +0.8, UPPERCASE | Labels like "ROOM", "MY HOTEL" |

The room number on the room page is a special case: bold, `sz(56)`, −2.2 tracking.

### 3.3 Spacing, radius, touch, width

| | Values |
|---|---|
| `Space` | xs 4 · sm 8 · md 12 · lg 16 · xl 24 · xxl 32 |
| `Radius` | sm 10 · md 16 · lg 24 · xl 32 · pill 999 |
| `TOUCH` | 56 (minimum touch target; deliberately bigger than the platform minimum). `tap()` never goes below 48. |
| `MaxWidth` | 560 (content column on tablets and web) |
| Shadows | `shadow` (cards), `shadowSm` (tiles, chips), `glow(color)` (the primary button only) |

### 3.4 Device scaling: `sz`, `fz`, `nf`, `tap`

The design is drawn for a ~390×844 phone. `SCALE` is computed once at startup from the window:

```
SCALE = clamp( min(width / 390, (height / 820) ^ 0.75), 0.80, 1.12 )   // tablets (> 520 wide) cap at 1
```

| Helper | What it does | Use for |
|---|---|---|
| `sz(n)` | `n × SCALE` | Sizes, padding, gaps, radii, icon sizes |
| `fz(n)` | Follows SCALE about half-way **and cancels the system text size** | Every font size and line height |
| `nf(n)` | Only cancels the system text size | Font sizes already computed some other way |
| `tap(n)` | `sz(n)` but never below 48 | Touch targets |
| `COMPACT` | `SCALE < 0.95` | Small-screen layout tweaks (smaller hero, fewer lines) |

Examples: iPhone SE ≈ 0.86, narrow 360-wide Androids ≈ 0.92, a Galaxy S25 ≈ 1.05.

---

## 4. Visual vocabulary

### 4.1 3D illustrations ("illos")

Transparent PNGs from **thiings.co** in `assets/illos/`, rendered by `<Illo name=… />`
(`src/components/illo.tsx`). Missing files fall back to an icon tile, so the app never breaks.
The file names expected are listed in `assets/illos/README.md`. Source exports are kept in `thiings/`.

Used for: statuses (broom, stopwatch, sparkles, door-hanger), checklist tasks (bed, bathtub, soap,
trash-bin, broom), problem types (broken, magnifier, toolbox, warning, chat), side buttons, empty states.

### 4.2 Icons

**Lucide** (`lucide-react-native`), wrapped by `<Icon name=… />` (`src/components/icon.tsx`), which
maps a semantic name to a glyph plus a small motion (`pop`, `wiggle`, `nudgeRight`, `spin`…).
Icons animate on tap (`play={counter}` from `usePlay()`), on mount (`playOnMount`), or on a loop (`loop`).
Add new icons to the `ICONS` map; never import Lucide directly in screens.

### 4.3 Logo

`<Logo />` (`src/components/logo.tsx`) draws the "!D" mark from the brand `favicon.svg` as a vector,
plus the "noDrafts" wordmark. `size` is the mark's height; `color` tints it (plum on light, white on plum).

### 4.4 Room statuses: always picture + colour + word

Defined once in `src/components/status.ts`:

| Status | Word (EN / ES) | Tint | Icon | Illo |
|---|---|---|---|---|
| `dirty` | To clean / Por limpiar | rose | broom | broom |
| `in_progress` | Cleaning / Limpiando | amber | timer-sand (looping) | stopwatch |
| `clean` | Ready / Listo | green | check-circle | sparkles |
| `inspected` | Checked / Revisado | blue | check-decagram | sparkles |
| `dnd` | Do not disturb / No molestar | slate | hand | door-hanger |

Also in `status.ts`: clean types (checkout = "Guest left", stayover = "Guest staying"), bed types,
problem kinds and severities, and the **5-task checklist** (beds, bathroom, soaps, trash, vacuum).

---

## 5. Motion and haptics

### 5.1 Motion rules

- Short (most ≤ 400 ms), eased, native-driver transforms and opacity. No layout animations on scroll.
- Everything respects the phone's **Reduce Motion** setting (`useReducedMotion()`): big moments are
  skipped or become fades.
- `<Appear from="up|scale|fade|…">` fades and slides children in on mount; re-key it to replay.
- `PressableScale` gives every tappable thing a gentle press-in scale.

### 5.2 Haptics vocabulary (`src/services/haptics.ts`)

Use **only** these, so the whole app feels consistent:

| Call | Feels like | When |
|---|---|---|
| `soft` | barely there | undo, closing a sheet, things settling |
| `select` | selection tick | tabs, segments, chips, switches |
| `tap` | light | any button, card, row |
| `snap` | rigid click | a task ticked, a bar pinned |
| `press` | medium | main actions: Start, Done, Send, Log in |
| `thud` | heavy | the coin landing |
| `success` / `warning` / `error` | notifications | done / needs attention / failed |

A 40 ms guard stops two haptics stacking (the stronger one wins). On web, Android Chrome gets short
vibration patterns; iOS Safari is silent.

### 5.3 The three celebration moments

| Moment | When | What happens | Code |
|---|---|---|---|
| **Nice work!** | A room is finished | Frosted veil, green check badge springs in with ripples and confetti, "Room 104 · Ready", today's count. Then a coin flies into the progress pill/ring on Rooms. | `state/celebration.tsx`, `components/celebration*.tsx`, `coin.tsx` |
| **Pill bloom** | The coin makes the day complete | The progress pill grows into a dark island, an activity ring draws, the check draws with sparks, "All rooms done", then it folds back. | `components/progress-pill.tsx` |
| **All done** | Same time as the pill's check (~1.5 s) | Veil, big sparkles spring up in the screen centre with glow and shockwave, radial confetti (two pops), "All done! Great work today, {name}", then the sparkles fly into the "Nothing left to clean" empty state. Only on a real transition, not when opening an already-finished day. | `components/all-done-moment.tsx`, `app/(tabs)/rooms.tsx` |

---

## 6. Surfaces

- **Cards:** white, `Radius.lg`, `shadow`. Section labels above them use `Type.overline`.
- **Pills / tags:** `<Tag size="sm|md|lg" tint=… icon=… />`, a soft tint background with a border.
  Use few per card; the room page went through a "too many pills" pass (see 7.4).
- **Frosted bars:** `<Frosted fade="top|bottom">`, a blur body plus a colour fade edge so there's no
  hard line. Used for sticky headers, the Rooms compact bar, the chat header and composer, and the
  status-bar strip. Android needs the blur-target setup in [9.1](#91-android-blur).
- **Sticky bar (iOS large-title pattern):** `<StickyBar>`. See-through at the top of the page; once
  scrolled past a threshold, the frosted background and a compact title fade in.
- **Sheets:** `<Sheet>`, a bottom sheet with a backdrop, grabber, title and ✕. It sizes to its content,
  never goes past the status bar, rides up with the keyboard, and has an optional pinned `footer`.
- **Confirm sheet:** `<ConfirmSheet icon tint title message confirm cancelLabel>{extra}</ConfirmSheet>`.
  This is **our replacement for system alerts**: a big tinted icon, one sentence, big buttons. Never
  use `Alert.alert` / `window.confirm`.
- **Dark island surfaces** (`night`): progress pill, Undo bar, toasts. White or amber text on them.
- **Bottom action bar:** fixed in the thumb zone over a fade, shown in the table in 7.4.

---

## 7. Screens and flows

Routes are files in `src/app/` (Expo Router).

```
Splash ─► Login ─► (Hotel picker, only if more than one hotel) ─► Tabs: Rooms · Schedule · Chat · Me
                                                                    ├─ Room page   /room/[id]
                                                                    └─ Chat thread /chat/[id]
```

Tabs per role come from `src/config/roles.ts` (`ROLE_TABS`). Housekeepers see all four.

### 7.1 Splash and login (`login.tsx`, `splash-overlay.tsx`)

- Plum splash with the logo, until fonts, language and session are ready.
- Language switch (🇺🇸 / 🇲🇽) at the top; it is remembered.
- Email and password with big fields. Wrong or empty input shakes, shows an error, and buzzes `error`.
- After the first password login: a sheet offers Face ID / fingerprint (`biometric-offer.tsx`).
  Next launch, the biometric prompt opens automatically; "Use password" and "Not you?" are the fallbacks.
- "Forgot password?" opens a ConfirmSheet ("ask your manager").
- Keyboard: the form lifts above the keyboard **and** scrolls so the Log in button stays visible.

### 7.2 Hotel picker (`select-hotel.tsx`, `hotel-picker.tsx`)

Only when the user has more than one hotel. Hotel logo cards, plus "Find my hotel" (GPS). If location
is already allowed and the user is at a hotel, it's chosen silently. You can switch later from the
Rooms header or Me.

### 7.3 Rooms tab (`(tabs)/rooms.tsx`)

- **Header:** hotel name (tap to switch), date, a greeting ("Good morning, Maria").
- **Progress pill:** a dark pill with a glowing green bar and a thumb showing rooms done, plus "N left".
  The Nice-work coin lands here.
- **Filters:** a segmented control, To do · Ready · All, with counts.
- **Room grid:** two columns of `RoomCard` (number, status pill, picture, checklist progress while cleaning).
- **Compact bar:** when the header scrolls away, a slim frosted bar glides in with a progress ring
  and compact filters.
- **Empty state:** centred in the space between the filters and the tab bar. "Nothing left to clean"
  with sparkles; this is where the All-done sparkles land.
- Pull to refresh. Loading shows a shimmer skeleton.

### 7.4 Room page (`room/[id].tsx`): the core screen

**Hero card**, top to bottom:

- `[←] ROOM · 🔥 Do first`. The back button lives **inside** the card (no separate bar row).
- The big room number plus **one** status pill. While cleaning, that pill also carries the live timer:
  `⌛ Cleaning | 12:05`.
- The room picture on the right (hidden while cleaning).
- The **fact bar**: one split pill `{ Guest left | 2 Queens | Floor 2 }`, each part in its own tint,
  with the colours blending into each other.

Below the hero: an optional amber **note**, then the **checklist card** (5 tasks, picture tiles, an
animated strike-through, a progress bar, an x/5 count). Tasks are locked until Start. If the page
would still need scrolling on a small phone, the rows tighten once (`dense`).

**Bottom bar, by state:**

| Room state | Buttons (left → right) |
|---|---|
| To clean | `Problem?` · `Do not disturb` · **Start** |
| Cleaning, nothing ticked | `Problem?` · **Done** · `Stop` (rose tile, pops in) |
| Cleaning, something ticked | `Problem?` · **Done** (wider) |
| Do not disturb | `Problem?` · **Guest is OK now** (back to To clean) |
| Clean | `Problem?` · **Clean again** |

**Rules:**

- **Start** → an 8-second **Undo bar** (dark, "Cleaning started", yellow Undo). Its background is the
  countdown: an amber fill draining right to left. Undo returns the room to To clean as if Start never
  happened. The bar disappears as soon as a task is ticked.
- **Stop** (only while nothing is ticked) → a ConfirmSheet: "Stop cleaning? Room 204 goes back to
  [Cleaning] → [To clean]. The timer is removed." This is deliberately unavailable once work is recorded.
- **Done with unticked tasks** → a sheet listing what's unticked: "Finish anyway" / "Go back". Done
  with everything ticked finishes straight away.
- Finishing triggers **Nice work!** and returns to Rooms (see 5.3).
- **Problem?** → the report sheet: pick a kind (5 illustrated tiles), then severity, up to 10 photos
  (camera or gallery), details, and "what did you do". Sending shows a toast.

### 7.5 Schedule tab (`(tabs)/schedule.tsx`)

- A Today card with the current or next shift (hotel, time, phase).
- The week list (7 days, "Today" and "Tomorrow" called out, day-off pills, hours total), with a
  `‹ This week ›` switcher.
- On scroll, a pill with today's shift pins at the top, and the week switcher pins under it.
  The page always has enough room below to reach the pinned position.

### 7.6 Chat (`(tabs)/chat.tsx`, `chat/[id].tsx`, `directory-sheet.tsx`)

- **List:** search, filters (All · Unread · Groups · People), pinned and recent sections, unread
  badges, online dots, muted icons, a noDrafts Assistant thread.
- **Thread:** a frosted header and composer that the messages scroll under; quick replies (OK, Done,
  Need supplies, Need help); read ticks. The composer sits right on top of the keyboard.
- **New message:** the staff directory sheet with search and an "on shift today" strip.

### 7.7 Me tab (`(tabs)/profile.tsx`)

Language switch, my hotel and Change hotel, Face ID / fingerprint toggle, privacy and terms links,
and **Log out** (a ConfirmSheet with a red "Log out" button). The footer shows the version and email.

---

## 8. Code architecture

```
src/
  app/                 routes (Expo Router). Every file is a screen; _layout.tsx files are navigators.
    _layout.tsx        fonts, providers, splash, stack
    (tabs)/            rooms, schedule, chat, profile  (+ _layout with the custom TabBar)
    room/[id].tsx      room page
    chat/[id].tsx      chat thread
    login.tsx, select-hotel.tsx, index.tsx (redirect)
  components/          UI building blocks (no routes here)
  constants/           theme.ts (tokens), scale.ts (device scaling)
  config/roles.ts      which tabs each role sees
  data/                types.ts (domain types), mock.ts (demo data)
  hooks/               use-fit-scroll, use-keyboard-shown, use-keyboard-viewport (web)
  i18n/                strings.ts (EN + ES), index.tsx (provider, t())
  services/            api.ts (ALL backend access), biometrics, location, haptics, storage
  state/               app-context.tsx (session, hotel, rooms), celebration.tsx (Nice-work orchestration)
```

**State:** `AppProvider` holds the session, user, hotel, rooms and loading flags. Room changes are
**optimistic** (the UI updates instantly, then the API result replaces it). `CelebrationProvider`
runs the Nice-work moment and keeps the old "done" count (`heldDone`) until the coin lands, so the
Rooms count ticks up at the right moment.

**Data access:** screens never fetch directly; they call `api.*` from `src/services/api.ts`.

**i18n:** `t('key', { vars })`, typed keys (`StringKey`). Add every new string in **both** `en` and `es`.

**Storage:** `src/services/storage.ts` (AsyncStorage) holds the token, the biometric flag, language,
hotel and last name.

### Component catalogue

| Component | Purpose |
|---|---|
| `BigButton` | Primary / success / danger (gradient + glow), secondary / ghost. Sizes `md · lg · xl`. |
| `PressableScale` | Base pressable with scale feedback. |
| `Tag` | Tinted pill with an icon. |
| `Card`, `SectionLabel`, `EmptyState` | Basic surfaces. `EmptyState` can expose its picture as a landing spot. |
| `Sheet`, `ConfirmSheet` | Bottom sheets; ConfirmSheet replaces system alerts. |
| `ReportSheet`, `DirectorySheet`, `HotelSwitchSheet`, `BiometricOffer` | Feature sheets. |
| `ChecklistCard` | The 5-task checklist (`locked`, `readOnly`, `dense`). |
| `RoomCard` | A room tile in the Rooms grid. |
| `ProgressPill`, `ProgressRing` | Rooms progress (full header / compact bar). |
| `Segmented` | Filter control (`compact` variant). |
| `ScreenHeader`, `StickyBar`, `StickyHeader` | Page headers and pinned bars. |
| `Frosted`, `BlurHost`, `BlurTarget` | Frosted glass (see 9.1). |
| `TabBar` | Floating rounded tab bar (role-aware). |
| `Celebration`, `CelebrationHost`, `Coin`, `Confetti` / `ConfettiBurst`, `AllDoneMoment` | Celebration moments. |
| `Illo`, `Icon`, `Logo`, `HotelLogo`, `Avatar`, `DateIllo`, `ReadTicks` | Imagery. |
| `Appear`, `useShake`, `useReducedMotion`, `usePlay` | Motion helpers. |
| `Shimmer`, `Bone`, `RoomsSkeleton`, `ListSkeleton`, `BubblesSkeleton` | Loading skeletons. |
| `useFitScroll` | Turns scrolling off when content fits; spread `fit.props` on any scroller. |

---

## 9. Platform notes and gotchas

### 9.1 Android blur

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

### 9.2 Keyboard (edge-to-edge Android)

Android draws edge-to-edge, so **the window no longer resizes for the keyboard**. Rules:

- Always pass `behavior="padding"` to `KeyboardAvoidingView` on both platforms (not on web).
- KeyboardAvoidingView padding only moves **in-flow** children. If the screen uses absolutely-placed
  header, list or composer (like the chat thread), put them inside an inner `<View style={{ flex: 1 }}>`
  inside the KAV.
- Drop the bottom safe-area padding while the keyboard is up (`useKeyboardShown()`); the keyboard
  already covers the navigation bar.
- Web uses `useKeyboardViewport()` (visual viewport) instead.

### 9.3 Sheets on Android

- `Modal` is always edge-to-edge in RN 0.88; `Sheet` passes `statusBarTranslucent navigationBarTranslucent`
  so the safe-area insets line up.
- **Never give a button `flex: 1` inside a content-sized parent.** On native, `flex: 1` makes
  `flexBasis: 0`, so the button counts as 0 tall when the sheet measures itself, and the last button
  hangs off the screen. (Browsers apply a minimum height, so web hid this.) `BigButton`'s
  secondary/ghost variants use a fixed height for this reason.

### 9.4 System text size and display size are cancelled

The layout is built for exact sizes, so the phone's settings must not change it:

- **Text size:** `fz()` / `nf()` divide by `PixelRatio.getFontScale()`. Every font size and line
  height must go through them; a raw `fontSize: 17` will grow with the system setting.
- **Display size:** `SCALE` follows the window width in both directions (0.80–1.12), so zooming the
  display in or out keeps the same proportions.
- Both are read **at startup**; after changing a setting, fully close and reopen the app.

### 9.5 Other notes

- **Fit-to-screen scrolling:** `useFitScroll()` disables scrolling and overscroll when content fits.
  Rooms uses `keepBounce` so pull-to-refresh still works.
- **React Compiler lint:** no reading refs during render, and no `setState` directly in an effect
  body (use subscriptions, or the "adjust state during render" pattern).
- **Web:** scrollbars are hidden globally; browser blur uses `backdrop-filter` with a CSS mask fade.
- **Testing on a device over adb:** `uiautomator dump` silently returns a stale file while looping
  animations run. Use screenshots (`adb exec-out screencap -p`). Screenshots are black when the phone
  is locked or a biometric prompt is showing.

---

## 10. Workflow

### 10.1 Before calling anything done

```bash
npx tsc --noEmit
npx expo lint
npx prettier --write <changed files>     # .prettierrc is in the repo
```

Then look at it: on web at phone sizes (390×844, an iPhone SE at 375×667, a narrow Android at
360×800, a Galaxy S25 at 411×891), and on a real device for anything native (blur, keyboard, sheets,
haptics, system settings).

### 10.2 Rules of the codebase

- **Install packages with `npx expo install <pkg>`**, never `npm install <pkg>`, so versions match SDK 58.
- **Never hand-edit `android/` or `ios/`.** They're generated (Continuous Native Generation).
  Configure native behaviour in `app.json` or a config plugin.
- **All text in `strings.ts`** (EN + ES). **All backend access in `api.ts`.** **All sizes through
  `sz` / `fz`.** **All alerts as `ConfirmSheet`.**
- Libraries with native code need a dev build or a release build, not Expo Go.

### 10.3 Building an Android APK locally (what we used for device testing)

```bash
cd android
JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" \
ANDROID_HOME=$HOME/Library/Android/sdk \
GRADLE_OPTS="-Djava.net.preferIPv4Stack=true" \
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon --console=plain
# output: android/app/build/outputs/apk/release/app-release.apk
adb install -r app/build/outputs/apk/release/app-release.apk     # wireless debugging works
```

If `android/` is missing or out of date: `npx expo prebuild --platform android` first.

### 10.4 Production builds and updates (EAS)

Use EAS for signed store builds and over-the-air updates: `npx eas-cli@latest build`,
`… submit`, `… update`. An EAS project and credentials still need to be set up (not done yet).

### 10.5 Git

The repo has a single "Initial commit". **All of the redesign is currently uncommitted on `master`.**
Commit it (for example on a `redesign` branch) before anything else happens to this folder.

---

## 11. Connecting the real backend

1. Implement the `Api` interface in `src/services/api.ts` with HTTP calls (login, resume, hotels,
   rooms, setRoomStatus, setChecks, reportIssue, shifts, threads, thread, people, openDirect,
   messages, sendMessage).
2. Replace `export const api = new MockApi()` with the real implementation. **No screen needs to change.**
3. Align `src/data/types.ts` with the real payloads. Expected room shape: `id, hotelId, number, floor,
   status, cleanType, bed, rush, note?, startedAt?, finishedAt?, checks?`.
4. Behaviours the backend must support:
   - **Undo / Stop:** `setRoomStatus(id, 'dirty')` on an in-progress room must clear `startedAt`,
     `finishedAt` and `checks`. Ideally it logs the start and stop for the manager.
   - **Checklist:** `setChecks` is called on every tick (fire-and-forget).
   - **Report photos:** local URIs today; the real API needs an upload step.
5. Move the session token from AsyncStorage to **`expo-secure-store`** (`src/services/storage.ts`).

---

## 12. Open items and known limits

**Waiting on Moin (data / API):**
- Final room statuses and fields (current set: To clean, Cleaning, Ready, Checked (inspected), Do not disturb;
  checkout/stayover; bed type; rush; note).
- Real hotel logos (`logoUrl` per hotel; a coloured monogram is shown until then).

**Design / product follow-ups:**
- The home-screen **app icon, splash image and web favicon** still use the old artwork. Generate them
  from the brand `favicon.svg` (plum background, white "!D").
- **Spanish** wasn't visually checked on the newest room-page layout (the fact bar and the Stop
  button). Long labels truncate with "…" rather than wrap.
- On an iPhone SE, the 8-second Undo bar briefly overlaps the bottom edge of the last checklist row.
- Supervisor and GM screens: only the tab plumbing exists (`roles.ts`); no role-specific screens yet.

**Verified on a real Android (Galaxy S25, API 37):** frosted blur, keyboard lift on
login / chat / sheets, sheets clearing the navigation bar. Everything else was verified on web at the
sizes listed in 10.1. Still to check on a device: the newest room-page changes, the All-done moment,
the text-size and display-size cancellation. **No iOS device testing yet.**
