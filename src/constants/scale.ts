/**
 * Gentle device scaling.
 *
 * The design is drawn for a ~390×844 phone (iPhone 14/15, Pixel 7) and keeps those proportions:
 *  - narrow phones (360 px wide Androids) shrink by width,
 *  - short phones (iPhone SE, 667 px tall) shrink by height, because there vertical room is the real limit,
 *  - a phone whose system "Display size" is turned down (more, smaller points) grows back a little,
 *    so the app looks the same whatever that setting is (capped at 1.12; tablets use MaxWidth).
 *
 * System text size is ignored on purpose: the layout is built for exact sizes (big buttons,
 * one-line labels), so every font goes through fz()/nf(), which cancels the system font scale.
 *
 *   sz(n)  sizes & spacing   — follows the factor fully          (SE ≈ 0.86×)
 *   fz(n)  font sizes        — follows it only partly, text stays readable (SE ≈ 0.92×)
 *   tap(n) touch targets     — never below 48 px
 *
 * Computed once at startup: the app is portrait-locked, so the screen size doesn't change.
 */
import { Dimensions, PixelRatio } from 'react-native';

const BASE_W = 390;
const BASE_H = 820;

const { width, height } = Dimensions.get('window');
const byWidth = width / BASE_W;
// height counts for less than width: tall-but-narrow is fine, short is what feels cramped
const byHeight = Math.pow(height / BASE_H, 0.75);

/** ~1 on a regular phone, down to 0.8 on the smallest screens (or a zoomed-in display), up to 1.12. */
export const SCALE = Math.min(width > 520 ? 1 : 1.12, Math.max(0.8, Math.min(byWidth, byHeight)));
/** Small screen = noticeably scaled; layouts may also drop optional bits (e.g. greeting lines). */
export const COMPACT = SCALE < 0.95;

/** The user's system text-size setting (1 = default). Text gets multiplied by this — we divide it back out. */
const FONT_SCALE = PixelRatio.getFontScale() || 1;

const round = (n: number) => PixelRatio.roundToNearestPixel(n);

/**
 * App-wide text size. 1 = the original type scale; 0.92 makes every font ~8% smaller (2026-12-02:
 * text read as too big). Only text — spacing, buttons and touch targets keep their size.
 */
const TEXT = 0.92;
/** App-wide element size (spacing, cards, icons) — 0.9 = 10% more compact (2026-12-02). Touch targets stay >= 48. */
const SIZE = 0.9;

export const sz = (n: number) => round(n * SIZE * SCALE);
/**
 * Font sizes are rounded to whole points: iOS measures text with fractional sizes (16.4pt) a hair
 * narrower than it draws it, so single-line labels got cut off ("Lo…" instead of "Log in") on small phones.
 */
const pt = (n: number) => Math.round(n);
/** font size / line height: follows the device factor partly, and ignores the system text size */
export const fz = (n: number) => pt((n * TEXT * (1 - (1 - SCALE) * 0.55)) / FONT_SCALE);
/** "no font scaling": an already-sized font value with only the system text size cancelled */
export const nf = (n: number) => pt((n * TEXT) / FONT_SCALE);
export const tap = (n: number) => Math.max(48, sz(n));
