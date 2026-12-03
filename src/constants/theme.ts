/**
 * noDrafts design tokens — v2 "soft premium".
 * Calm light canvas, white cards, plum as the accent (#2559C7, from the production app),
 * soft tinted status pills, glow on the one primary action.
 */
import { Platform } from 'react-native';

import { fz, sz, tap } from './scale';

export { COMPACT, SCALE, fz, nf, sz, tap } from './scale';

export const Colors = {
  // brand: noDrafts blue (product page brand-600)
  brand: '#2559C7',
  // accent = noDrafts blue: selected chips/tabs, badges, links, own chat bubbles, toggles.
  // Token names kept as `plum*` so call sites don't change.
  plum: '#2559C7',
  plumDeep: '#1E3D82',
  plumBright: '#3A72DC',
  plumSoft: '#EAF1FC',
  plumLine: '#D3E2F8',

  // canvas
  bg: '#F6F8FB',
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
  // `wash`: the soft pastel a whole card takes for that status (The Last Time-style: one hue per card)
  rose: { fg: '#C23452', bg: '#FDF0F2', border: '#F6D5DB', wash: '#FCE6DF' },
  amber: { fg: '#A8620F', bg: '#FFF8EA', border: '#F5E1B5', wash: '#FFF0CC' },
  green: { fg: '#1B7F4D', bg: '#EDF9F2', border: '#C4E8D3', wash: '#DBF2E6' },
  blue: { fg: '#4B576B', bg: '#F1F3F6', border: '#DFE3E9', wash: '#E3EBF7' }, // neutral now: blue was 'all over the place'
  slate: { fg: '#4B576B', bg: '#F1F4F8', border: '#DFE4EC', wash: '#E7EAF1' },
  violet: { fg: '#4B576B', bg: '#F1F3F6', border: '#DFE3E9', wash: '#E7EAF1' }, // neutral now

  glowGreen: '#3DDC84',

  // neutral fills & lines
  track: '#E6ECF4', // segmented-control track, skeleton base
  trackSoft: '#E9EEF5', // empty progress bars, toggle (off)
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
