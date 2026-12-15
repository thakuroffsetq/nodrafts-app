import { Easing } from 'react-native';

/**
 * The opening screen's one timeline (ms from the start of the intro): the logo (splash-overlay.tsx) and the
 * background (splash-backdrop.tsx) both read it, so the background reacts to the logo's beats.
 * The web splash (public/index.html: CSS delays + the canvas script) uses the same numbers: keep in step.
 *
 *   0     background fades in           │ stem draws down
 *   340   bloom behind the logo charges │ dots swirl and gather
 *   1180  pulse ripples out from logo   │ "!" dot pops in
 *   1380  light band crosses the logo → │ D slides out → (band repeats every 3 s while loading)
 *   1680                                │ name, letter by letter
 *   exit  grid zooms ×1.25              │ logo zooms ×2.6, everything fades
 */
export const T = {
  stem: [120, 420],
  dotsIn: [340, 260],
  spin: [340, 900],
  gather: [760, 480],
  dotsOut: [1150, 160],
  pop: [1180, 340],
  d: [1380, 520],
  word: [1680, 360], // + LETTER_STEP per letter
  // background
  backIn: [0, 700],
  charge: [340, 900],
  pulse: [1180, 900],
  sweep: [840, 1600], // enters off-screen, crosses the logo as the D slides out (~1640), then rests SWEEP_PAUSE and repeats while loading
} as const;
export const LETTER_STEP = 40;
export const SWEEP_PAUSE = 1400;
export const EXIT_MS = 560;
export const WEB_MIN_MS = 2400; // web: from page start, the CSS intro is done by then

// same curves as the CSS
export const IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
export const OUT = Easing.bezier(0.33, 1, 0.68, 1);
export const IN = Easing.bezier(0.32, 0, 0.67, 0);
export const POP = Easing.bezier(0.34, 1.56, 0.64, 1); // ease-out with a small overshoot
