/**
 * noDrafts design tokens.
 * Neutral canvas, white cards, ONE accent colour, shaded pastels only for room status.
 *
 * Two colour themes for the team to compare (2026-12-03):
 *   plum — the original noDrafts plum (#441949) as the accent, like the old app (default)
 *   navy — deep navy accent
 * Styles are built once when the app loads, so the theme is picked at start-up:
 * on the web from `?theme=plum|navy` or the saved choice (Me → Colours reloads the page);
 * native builds always use the default.
 */
import { Platform } from 'react-native';

import { fz, sz, tap } from './scale';

export { COMPACT, SCALE, fz, nf, sz, tap } from './scale';

export type ThemeName = 'plum' | 'navy';
export const THEMES: ThemeName[] = ['plum', 'navy'];
const DEFAULT_THEME: ThemeName = 'plum';
const THEME_KEY = 'nd.theme';
const isTheme = (v: unknown): v is ThemeName => v === 'plum' || v === 'navy';

function pickTheme(): ThemeName {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const q = new URLSearchParams(window.location.search).get('theme');
    if (isTheme(q)) {
      window.localStorage.setItem(THEME_KEY, q);
      return q;
    }
    const saved = window.localStorage.getItem(THEME_KEY);
    if (isTheme(saved)) return saved;
  } catch {
    // private mode / blocked storage — fall back to the default
  }
  return DEFAULT_THEME;
}

/** The colour theme this session is running in. */
export const THEME: ThemeName = pickTheme();
/** Whether the theme can be switched here (web only — see the note above). */
export const CAN_SWITCH_THEME = Platform.OS === 'web';

/** Save a theme and reload so every screen is rebuilt in it (web). */
export function setTheme(name: ThemeName) {
  if (!CAN_SWITCH_THEME || name === THEME) return;
  try {
    window.localStorage.setItem(THEME_KEY, name);
    const url = new URL(window.location.href);
    url.searchParams.delete('theme');
    window.location.replace(url.toString());
  } catch {
    // ignore
  }
}

/** Accent + canvas per theme; everything else (status pastels, neutrals) is shared. */
const ACCENTS = {
  plum: {
    brand: '#441949',
    plum: '#441949',
    plumDeep: '#2A0D2E',
    plumBright: '#6A2C72',
    plumSoft: '#F3ECF4',
    plumLine: '#E4D5E6',
    bg: '#F6F5F7',
    track: '#ECE9EE',
    trackSoft: '#EFEDF1',
    toClean: { fg: '#5A2A62', bg: '#F5EEF6', border: '#DCC8E0', wash: '#EADDEE' }, // soft plum
    checked: { fg: '#2C4E8C', bg: '#E9F0FA', border: '#C3D3EC', wash: '#D7E2F3' }, // soft blue
  },
  navy: {
    brand: '#2559C7',
    plum: '#2C4E8C',
    plumDeep: '#1F3868',
    plumBright: '#4A6FB0',
    plumSoft: '#E9F0FA',
    plumLine: '#C3D3EC',
    bg: '#F6F8FB',
    track: '#E6ECF4',
    trackSoft: '#E9EEF5',
    toClean: { fg: '#2C4E8C', bg: '#E9F0FA', border: '#C3D3EC', wash: '#D7E2F3' }, // soft blue
    checked: { fg: '#4F3F8F', bg: '#EEEAF8', border: '#D3CAEC', wash: '#DDD6F0' }, // lavender
  },
} as const;
const A = ACCENTS[THEME];

export const Colors = {
  // brand (per theme): logo + splash — plum in the plum theme, noDrafts blue in navy
  brand: A.brand,
  // accent (per theme, see ACCENTS): main buttons, selected chips/tabs, badges, links,
  // own chat bubbles, toggles. Token names stay `plum*` so call sites don't change.
  plum: A.plum,
  plumDeep: A.plumDeep,
  plumBright: A.plumBright,
  plumSoft: A.plumSoft,
  plumLine: A.plumLine,

  // canvas
  bg: A.bg,
  card: '#FFFFFF',
  cardAlt: '#F9FAFC',
  ink: '#121A28',
  inkSoft: '#4B576B',
  inkFaint: '#94A0B3',
  hairline: 'rgba(18,26,40,0.07)',
  white: '#FFFFFF',

  // night (dynamic-island style surfaces)
  night: '#0F1826',
  nightTrack: '#222B3B',

  // semantic tints: fg / bg / border
  // `wash`: the shaded pastel a whole card takes for that status (one hue per card; light but not washed out)
  rose: { fg: '#C23452', bg: '#FDF0F2', border: '#F6D5DB', wash: '#FCE6DF' }, // alerts only ("Do first", problems)
  amber: { fg: '#7A4E05', bg: '#FBF0D9', border: '#EBD49E', wash: '#F6DFA8' }, // honey — cleaning in progress
  green: { fg: '#2B6544', bg: '#E6F2EA', border: '#BFD9C7', wash: '#CFE6D6' }, // sage — ready / done
  sky: { fg: '#2C4E8C', bg: '#E9F0FA', border: '#C3D3EC', wash: '#D7E2F3' }, // soft blue — to clean
  lavender: { fg: '#4F3F8F', bg: '#EEEAF8', border: '#D3CAEC', wash: '#DDD6F0' }, // checked by a manager
  stone: { fg: '#5E5246', bg: '#F2EEE9', border: '#DDD4C9', wash: '#E4DED6' }, // do not disturb
  // status tints that differ per theme (so they never clash with the accent)
  toClean: A.toClean as Tint,
  checked: A.checked as Tint,
  blue: { fg: '#4B576B', bg: '#F1F3F6', border: '#DFE3E9', wash: '#E3EBF7' }, // neutral now: blue was 'all over the place'
  slate: { fg: '#4B576B', bg: '#F1F4F8', border: '#DFE4EC', wash: '#E7EAF1' },
  violet: { fg: '#4B576B', bg: '#F1F3F6', border: '#DFE3E9', wash: '#E7EAF1' }, // neutral now

  glowGreen: '#3DDC84',

  // neutral fills & lines
  track: A.track, // segmented-control track, skeleton base
  trackSoft: A.trackSoft, // empty progress bars, toggle (off)
  line: '#DDE4EE', // toggle border (off)
  lineStrong: '#C5CDD9', // checkbox border
  grip: '#D5DDE8', // toggle grip lines

  // navy used for shadows and dimmed backdrops (use with hexA for the opacity)
  shade: '#0B1F3A',

  // one-off accents
  online: '#2BC46B', // presence dot on avatars
  readTick: '#2F8CEB', // "read" ticks on light backgrounds
  readTickOnDark: '#7FD3FF', // "read" ticks inside your own (coloured) bubble
  timer: '#FFC56B', // live cleaning timer / undo bar on dark
  timerDot: '#FFB547',
  progressFill: '#2EBE6E', // Rooms progress bar fill
} as const;

/** Muted, low-saturation tones that tell people apart (avatars, chat sender names) without loud colour. */
export const MutedPalette = ['#5B6B82', '#61756A', '#7A6B5E', '#6B6584', '#5D7680', '#7A6571'] as const;

export type Tint = { fg: string; bg: string; border: string; wash: string };

export const Font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

/**
 * Letter spacing: on iPhone, tightened spacing on a one-line label makes iOS cut the text short
 * ("Lo…" instead of "Log in"), so iOS uses normal spacing; Android and web keep the tighter look.
 */
const ls = (v: number) => (Platform.OS === 'ios' ? 0 : v);

/** Type scale. Sizes stay generous for readability; weights stay calm. */
export const Type = {
  display: { fontFamily: Font.bold, fontSize: fz(34), letterSpacing: ls(-1), lineHeight: fz(40) },
  title: { fontFamily: Font.bold, fontSize: fz(28), letterSpacing: ls(-0.7), lineHeight: fz(34) },
  headline: { fontFamily: Font.semibold, fontSize: fz(20), letterSpacing: ls(-0.3), lineHeight: fz(26) },
  body: { fontFamily: Font.regular, fontSize: fz(17), lineHeight: fz(24), letterSpacing: ls(-0.1) },
  bodyStrong: { fontFamily: Font.semibold, fontSize: fz(17), lineHeight: fz(24), letterSpacing: ls(-0.2) },
  callout: { fontFamily: Font.medium, fontSize: fz(15), lineHeight: fz(20), letterSpacing: ls(-0.1) },
  caption: { fontFamily: Font.medium, fontSize: fz(13), lineHeight: fz(18) },
  overline: { fontFamily: Font.semibold, fontSize: fz(12), letterSpacing: 0.8, lineHeight: fz(16) },
};

/** Enterprise look: small, consistent corner radii. `pill` is deliberately NOT fully round any more (name kept for call sites). */
export const Radius = { sm: sz(6), md: sz(10), lg: sz(14), xl: sz(18), pill: sz(10) } as const;
export const Space = { xs: sz(4), sm: sz(8), md: sz(12), lg: sz(16), xl: sz(24), xxl: sz(32) } as const;

/** Minimum touch target. Larger than platform minimum on purpose. */
export const TOUCH = tap(56);
export const MaxWidth = 560;

const web = Platform.OS === 'web';

/** Soft, layered card shadow. */
export const shadow = (
  web
    ? { boxShadow: '0 1px 2px rgba(11,31,58,0.04), 0 8px 24px rgba(11,31,58,0.06)' }
    : { shadowColor: '#0B1F3A', shadowOpacity: 0.07, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 2 }
) as object;

export const shadowSm = (
  web
    ? { boxShadow: '0 1px 2px rgba(11,31,58,0.05), 0 3px 10px rgba(11,31,58,0.05)' }
    : { shadowColor: '#0B1F3A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 }
) as object;

/** Coloured glow for primary buttons / highlights. */
export const glow = (color: string, strength = 0.35) =>
  (web
    ? { boxShadow: `0 10px 28px ${hexA(color, strength)}, 0 2px 6px ${hexA(color, strength * 0.6)}` }
    : { shadowColor: color, shadowOpacity: strength + 0.1, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6 }) as object;

export function hexA(hex: string, a: number) {
  const h = hex.replace('#', '');
  const n = parseInt(
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h,
    16
  );
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
