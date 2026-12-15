<!-- Repo copy of the theme document. Shareable version with live previews: https://claude.ai/artifact/KNd3qRrTLsqxUte9kkB9fd (keep both in step). -->

# noDrafts

The theme of the noDrafts housekeeping app: calm, light, and in the noDrafts brand. It follows the product page (blue `brand-600` #2559C7, cool "ink" neutrals, the Geist typeface) so the app, the website and future manager screens look like one product.

The people using it are housekeepers on a busy shift. Many don't read English well, and they are under time pressure. Managers and executives will log in too. So the app should feel like a professional work tool: **quiet, clear, and never loud**.

## Principles

1. **One accent colour.** `accent` (brand blue) marks everything you can act on or that is "on": main buttons, links, selected tabs and chips, ticked checkboxes. Nothing else competes with it.
2. **Colour lives in the room stages.** The five stages each have one soft pastel. A room card takes its stage colour as a whole-card `wash`; the stage word sits in a white chip on top. Everywhere else is white cards on `bg`.
3. **Pastel, warm, never aggressive.** No neon, no saturated red or green, no dark slabs, no gradients or glows. The only "strong" colour on a screen is the blue main button.
4. **Say it in words too.** Every state has a word and an icon as well as a colour ("Cleaning", "Not done"), for colour-blind users and people who don't read well.
5. **Big targets, one main action.** Each screen has one obvious main button in the thumb zone. Nothing to tap is smaller than 48px.
6. **Minimal motion.** Things change in place with a short fade (160–300ms). No celebrations, no bouncing, no 3D.

## Colour

### Brand and neutrals

| Token | Hex | Use |
|---|---|---|
| `brand-600` / `accent` | #2559C7 | App icon, splash, primary buttons, links, selected tab, checkboxes, own chat bubbles |
| `accent-soft` | #EEF4FD | Soft fills behind accent icons, active tab pill, Undo button |
| `bg` | #F6F8FB | Page background |
| `card` | #FFFFFF | Cards, sheets, tab bar, secondary buttons |
| `ink` | #121A28 | Titles and body text |
| `ink-soft` | #4B576B | Secondary text, default icons |
| `ink-faint` | #94A0B3 | Placeholders and disabled text only (not readable enough for real content) |
| `hairline` | 7% ink | 1px dividers |

The full blue scale `brand-50` to `brand-950` is the product page's. In the app, `brand-950` (navy) is used only as a shadow and backdrop tint, never as a surface.

### The five room stages

Five stages, five distinct colours. Each has `fg` (chip text), `bg` (light fill) and `wash` (whole card).

| Stage | Colour | Wash | Text | Icon |
|---|---|---|---|---|
| To clean | soft blue | #DCE8FB | #2C4E8C | broom |
| Cleaning | honey | #F9EDD5 | #7A5310 | hourglass |
| Do not disturb | warm stone | #E4DED6 | #5E5246 | hand |
| Ready | sage | #D6EBDD | #2F6B4C | check circle |
| Checked by manager | lavender | #DDD6F0 | #4F3F8F | badge check |

Stage colours mean only that stage. They are not reused for decoration. The one exception: the Cleaning honey doubles as the **warning** colour ("Not done", warnings), and the Ready sage doubles as **success**.

### Alerts, warnings, success

| Meaning | Text | Fill | Border | Where |
|---|---|---|---|---|
| Alert / error / destructive | `alert-fg` #A8434F | `alert-bg` #FCF1F2 | `alert-border` #F0D4D8 | "Do first", Report icon, errors, "Stop cleaning" confirm |
| Warning | `cleaning-fg` #7A5310 | `cleaning-bg` #FCF4E3 | `cleaning-border` #EFDDB4 | "Not done" tasks, timer, "2 not done" |
| Success | `ready-fg` #2F6B4C | `ready-bg` #EAF4EE | `ready-border` #C6DECF | Toasts: "Report sent", "Moved to Spark Pearsall" |
| Info | `toclean-fg` #2C4E8C | `toclean-bg` #EEF4FD | `brand-200` | Neutral notices |

The alert red is a muted rose on purpose. A shift full of red badges makes people anxious; this one is still clearly "pay attention".

## Type

**Geist** (Google Fonts), the product page's typeface, in four weights: 400 regular, 500 medium, 600 semibold, 700 bold. Calm weights: list names are medium, and only titles and buttons go semibold or bold.

| Style | Size / line | Weight | Use |
|---|---|---|---|
| room-number | 52 / 60 | 700 | Room number on the room screen |
| display | 34 / 40 | 700 | Screen titles ("Tuesday, Dec 8") |
| title | 28 / 34 | 700 | Sheet titles, numbers on room cards |
| headline | 20 / 26 | 600 | Card titles ("Checklist") |
| body | 17 / 24 | 400 | Text, chat |
| button | 19 / 24 | 600 | Button labels (22 on xl, 17 on md) |
| callout | 15 / 20 | 500 | Chips, notes |
| caption | 13 / 18 | 500 | Hints, times; the smallest text allowed |
| overline | 12 / 16 | 600, uppercase, +0.8 tracking | Section labels in Me |

## Buttons

One solid style, no gradients or glows. Corner radius `radius-lg` (14). Label is semibold, icon on the left, both white on filled buttons.

| Variant | Fill | Label | When |
|---|---|---|---|
| Primary | `accent` | white | The one main action: Start, Done, Log in, Finish anyway |
| Danger | `alert-fg` | white | Destructive confirm only: Stop cleaning |
| Secondary | `card` + hairline border + `shadow-sm` | `accent` | Second choice: Change hotel, Clean again |
| Ghost | none | `accent` | Cancel / Go back under a primary button |
| Side tile | `card` + hairline | `ink-soft`, 11px under a 24px icon | Square tiles beside the main button: Report, Do not disturb, Stop |

**Sizes and ratios**

| Size | Height | Label | Icon | Use |
|---|---|---|---|---|
| xl | 76 | 22 | 28 | Start / Done on the room screen |
| lg | 62 | 19 | 24 | Other main actions |
| md | 56 | 17 | 24 | Sheets and forms (= minimum touch size) |

- Main buttons stretch to the available width (flex 1). Side tiles beside them are as tall as the button and 1.15× as wide (at least 88).
- The bottom action row is: side tile(s) · main button · optional Stop tile, 10px apart, 16px from the screen edges, above the safe area.
- Pressed: a brief scale to 96%. Disabled: 50% opacity. Loading: a spinner replaces the label, same size.

## Status chips

A white chip with the stage word in the stage `fg` colour and its line icon, on the stage-coloured card. Heights 28 (sm), 34 (md), 44 (lg); radius `radius-md`; label `callout` semibold. While cleaning, the chip also shows the live timer: `Cleaning | 12:34`.

## Notices, toasts and alerts

- **Notice** (inside a screen): tint fill, 1px tint border, `radius-lg`, 12/16 padding, 20px icon in the tint's `fg`, text in `ink`.
- **Toast** (after an action, hides itself after 2–4 seconds): the success tint, a `shadow-sm`, `radius-lg`, 52 tall. Never a dark bar.
- **Undo bar** (8 seconds after Start): white, hairline border, `Undo` as a soft accent button; a soft blue fill (`brand-100`) behind the text is the countdown, shrinking right to left over 8 seconds.
- **Confirm sheet** for anything destructive: title, one sentence, a primary (or danger) button, and Go back.

## The checklist

Tasks start **ticked**: housekeepers nearly always do all of them, so they only untick what they couldn't do, then press Done.

- One white card, `radius-lg`, title "Checklist" and "4 of 5".
- Plain rows, 58 tall, hairline dividers; a 22px line icon, the task name, and a 26px square checkbox (`radius-sm`).
- Ticked: checkbox filled `accent` with a white ✓.
- Unticked (after Start): name goes `ink-soft`, a small "Not done" tag in the warning tint, empty checkbox, and the card says "1 not done" in warning text. Done is still allowed and lists what was skipped first.
- Before Start: the list is shown faded with "Tap Start to begin".

## Spacing, radius and density

Spacing steps: 4 · 8 · 12 · 16 · 24 · 32. The screen side margin and card padding are 16. Radii: 6 (sm) · 10 (md) · 14 (lg) · 18 (xl); deliberately small, nothing fully round.

The numbers on this page are design sizes. On a phone the app draws them slightly denser: text at 92% and other sizes at 90% on a standard 390pt-wide phone, adjusted a little for smaller and larger screens. Two numbers in `src/constants/scale.ts` (`TEXT`, `SIZE`) control the density of the whole app.

## Icons

Lucide line icons only, 2px stroke, in `ink-soft` by default, `accent` when active, or the stage `fg` on stage chips. Icon tiles are flat and tinted (`accent-soft` or a stage `bg`), `radius-sm`. No 3D icons, emoji, mascots or illustrations.

## Motion

- Fades and position changes: 160–300ms, ease-out.
- A tick fades and grows from 60% to 100% in 160ms. Nothing slides around or dissolves.
- No success celebrations: Done goes straight back to the Rooms list.
- Opening screen (the one exception, about 2.4 seconds): the logo builds itself. The "!" stem draws down,
  small dots swirl and gather into the "!" dot, the D slides out, "noDrafts" types in letter by letter. Behind
  it, a fine tilted grid of tiny dots follows the same beats: a pulse ripples out when the "!" dot lands and
  a band of light crosses the logo as the D slides out (timeline: `src/components/splash-timeline.ts`). When the app is ready it zooms towards you into the app.
- Everything respects the phone's "reduce motion" setting.

## Do and don't

- **Do** keep a screen to white cards on `bg`, one stage colour, and one blue button.
- **Do** pair every colour with a word or icon.
- **Don't** add new colours. If something needs emphasis, use weight, size or the accent.
- **Don't** use dark surfaces, gradients, glows, neon green or bright red (the opening screen's soft light is the only glow).
- **Don't** use `ink-faint` for anything people need to read.

## In the code

All of this lives in `src/constants/theme.ts` (`Colors`, `Tone`, `Type`, `Font`, `Radius`, `Space`, `Brand`). Components never hard-code a hex value. Change a token there and the whole app follows.
