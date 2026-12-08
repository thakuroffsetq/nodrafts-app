/**
 * noDrafts design tokens — the single source of truth for the app's look.
 * Documented for the team in docs/THEME.md (colours, type, buttons, alerts, spacing, motion).
 *
 * Brand: the noDrafts product-page blue (brand-600 #2559C7) and its cool "ink" neutrals,
 * font Geist (same as the product page). Neutral canvas, white cards, ONE accent colour;
 * soft pastels only for the five room stages and for gentle alerts. No dark or neon surfaces.
 */
import { Platform } from 'react-native';

import { fz, sz, tap } from './scale';

export { COMPACT, SCALE, fz, nf, sz, tap } from './scale';

/** The product page's brand scale (no-drafts/src/app/globals.css), for reference and the theme doc. */
export const Brand = {
  50: '#EEF4FD',
  100: '#DCE8FB',
  200: '#BCD3F6',
  300: '#8EB5EF',
  400: '#5B90E6',
  500: '#3A72DC',
  600: '#2559C7',
  700: '#1F47A2',
  800: '#1E3D82',
  900: '#142A5C',
  950: '#0B1F3A',
} as const;

export const Colors = {
  // brand: logo, splash, app icon
  brand: Brand[600],
  // accent: main buttons, selected chips/tabs, badges, links, own chat bubbles, toggles
  accent: Brand[600],
  accentDeep: Brand[800],
  accentBright: Brand[500],
  accentSoft: Brand[50],
  accentLine: Brand[200],
  accentWash: Brand[100], // the Undo bar's countdown fill

  // canvas (product page "ink" neutrals)
  bg: '#F6F8FB', // ink-50
  card: '#FFFFFF',
  cardAlt: '#F9FAFC',
  ink: '#121A28', // ink-900: titles, body text
  inkSoft: '#4B576B', // ink-600: secondary text, icons
  inkFaint: '#94A0B3', // ink-400: hints, placeholders, disabled
  hairline: 'rgba(18,26,40,0.07)',
  white: '#FFFFFF',

  // soft tints: fg (text/icon) / bg (light fill) / border / wash (the pastel a whole card takes)
  // The five room stages — one hue each, light and warm, never loud:
  toClean: { fg: '#2C4E8C', bg: '#EEF4FD', border: '#C9DAF5', wash: '#DCE8FB' }, // soft blue — to clean
  amber: { fg: '#7A5310', bg: '#FCF4E3', border: '#EFDDB4', wash: '#F9EDD5' }, // honey — cleaning (also: warning)
  green: { fg: '#2F6B4C', bg: '#EAF4EE', border: '#C6DECF', wash: '#D6EBDD' }, // sage — ready (also: success)
  checked: { fg: '#4F3F8F', bg: '#EEEAF8', border: '#D3CAEC', wash: '#DDD6F0' }, // lavender — checked by a manager
  stone: { fg: '#5E5246', bg: '#F2EEE9', border: '#DDD4C9', wash: '#E4DED6' }, // warm stone — do not disturb
  // alerts only ("Do first", problems, destructive actions) — a muted rose, not a siren red
  rose: { fg: '#A8434F', bg: '#FCF1F2', border: '#F0D4D8', wash: '#F9E6E3' },
  // neutral tints for facts and non-status chips
  blue: { fg: '#4B576B', bg: '#F1F3F6', border: '#DFE3E9', wash: '#E3EBF7' },
  slate: { fg: '#4B576B', bg: '#F1F4F8', border: '#DFE4EC', wash: '#E7EAF1' },

  // neutral fills & lines
  track: '#E6ECF4', // segmented-control track, skeleton base
  trackSoft: '#E9EEF5', // empty progress bars, toggle (off)
  line: '#DDE4EE', // toggle border (off)
  lineStrong: '#C5CDD9', // checkbox border (ink-300)
  grip: '#D5DDE8', // toggle grip lines

  // navy used for shadows and dimmed backdrops (use with hexA for the opacity)
  shade: Brand[950],

  // one-off accents
  online: '#3A9E68', // presence dot on avatars (muted green)
  readTick: Brand[500], // "read" ticks on light backgrounds
  readTickOnDark: '#BFE0FF', // "read" ticks inside your own (blue) bubble
} as const;

/** Semantic aliases — use these for messages and alerts so their meaning is clear in code. */
export const Tone = {
  success: Colors.green,
  warning: Colors.amber,
  danger: Colors.rose,
  info: Colors.toClean,
} as const;

/** Muted, low-saturation tones that tell people apart (avatars, chat sender names) without loud colour. */
export const MutedPalette = ['#5B6B82', '#61756A', '#7A6B5E', '#6B6584', '#5D7680', '#7A6571'] as const;

export type Tint = { fg: string; bg: string; border: string; wash: string };

/** Geist — the product page's typeface. Loaded in app/_layout.tsx. */
export const Font = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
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
