import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import Svg, { Path } from 'react-native-svg';

import { Colors, Font } from '@/constants/theme';
import { setBrowserChrome } from '@/services/browser-chrome';

import { MARK, VB } from './logo';
import { useReducedMotion } from './motion';
import { SplashBackdrop } from './splash-backdrop';
import { EXIT_MS, IN, IN_OUT, LETTER_STEP, OUT, POP, T, WEB_MIN_MS } from './splash-timeline';

/**
 * Opening screen (2026-12-09): the logo builds itself, then the app zooms in.
 *   1. the "!" stem draws downward
 *   2. a ring of small dots swirls (ease-in-out) and gathers into the "!" dot, which pops in
 *   3. the "D" slides out beside it
 *   4. "noDrafts" appears letter by letter
 *   5. once the app is ready: everything zooms towards you and fades, revealing the app
 * Behind it: a tilted grid of tiny dots that reacts to those beats (splash-backdrop.tsx, 2026-12-10,
 * Shiva: "moving dots like the AI websites"). Logo and background share one timeline: splash-timeline.ts.
 *  - web: the same sequence in plain HTML + CSS (public/index.html), so it runs from the very first frame,
 *    before the JavaScript has downloaded. Here we only trigger the zoom-out and remove it.
 *  - native: the system launch screen is plain brand blue (transparent image, app.json), and this overlay
 *    plays the sequence on top of the same blue.
 * KEEP THE TWO IN STEP: splash-timeline.ts and the CSS delays + canvas script in public/index.html.
 * "Reduce motion" on: the finished logo, then a plain fade.
 */

// ── the mark, split into its pieces ─────────────────────────────────────────────────────────────
const PARTS = MARK.split(/(?=M )/).filter(Boolean); // D outline, D counter, stem, dot
const D_PATH = PARTS[0] + PARTS[1];
const STEM_PATH = PARTS[2];
const DOT_PATH = PARTS[3];
type Box = { x: number; y: number; w: number; h: number };
const STEM: Box = { x: 152, y: 134, w: 65.01, h: 159.03 };
const DOT: Box = { x: 152, y: 314, w: 65, h: 63 };
const DBOX: Box = { x: 255.9, y: 134, w: 275.6, h: 243 };

const MARK_W = 132;
const K = MARK_W / VB.w;
const MARK_H = VB.h * K;
const WORD = 'noDrafts'.split('');
const WORD_SIZE = 30;

// the swirling dots: angle, size, opacity
const ORBIT_R = 46;
const ORBIT = [
  { a: 0, s: 7, o: 1 },
  { a: 52, s: 4, o: 0.7 },
  { a: 103, s: 6, o: 0.9 },
  { a: 155, s: 5, o: 0.8 },
  { a: 206, s: 7, o: 1 },
  { a: 258, s: 4, o: 0.7 },
  { a: 309, s: 6, o: 0.9 },
];
const DOT_CX = (DOT.x + DOT.w / 2 - VB.x) * K;
const DOT_CY = (DOT.y + DOT.h / 2 - VB.y) * K;

export function SplashOverlay({ ready, fontsReady }: { ready: boolean; fontsReady: boolean }) {
  if (Platform.OS === 'web') return <WebSplash ready={ready} />;
  return <NativeSplash ready={ready} fontsReady={fontsReady} />;
}

function WebSplash({ ready }: { ready: boolean }) {
  useEffect(() => {
    if (!ready || typeof document === 'undefined') return;
    const el = document.getElementById('nd-splash');
    if (!el) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const since = typeof performance !== 'undefined' ? performance.now() : WEB_MIN_MS;
    const wait = reduced ? 0 : Math.max(0, WEB_MIN_MS - since);
    let removeId: ReturnType<typeof setTimeout> | undefined;
    const hideId = setTimeout(() => {
      setBrowserChrome(Colors.bg); // browser bars switch from the splash colour to the app's grey
      el.classList.add('nd-hide');
      removeId = setTimeout(() => el.remove(), EXIT_MS + 60);
    }, wait);
    return () => {
      clearTimeout(hideId);
      if (removeId) clearTimeout(removeId);
    };
  }, [ready]);
  return null;
}

const val = (v = 0) => new Animated.Value(v);
const run = (v: Animated.Value, [delay, duration]: readonly [number, number], easing: (t: number) => number) =>
  Animated.timing(v, { toValue: 1, delay, duration, easing, useNativeDriver: true });

function NativeSplash({ ready, fontsReady }: { ready: boolean; fontsReady: boolean }) {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [v] = useState(() => ({
    stem: val(),
    dotsIn: val(),
    spin: val(),
    gather: val(),
    dotsOut: val(),
    pop: val(),
    d: val(),
    word: WORD.map(() => val()),
    exit: val(),
  }));
  const [introPlayed, setIntroPlayed] = useState(false);
  const [gone, setGone] = useState(false);

  // the intro waits for Geist, so the name never flashes in the system font (usually ~100 ms)
  useEffect(() => {
    if (!fontsReady) return;
    const all = [v.stem, v.dotsIn, v.spin, v.gather, v.dotsOut, v.pop, v.d, ...v.word];
    if (reduced) {
      all.forEach((x) => x.setValue(1));
      return;
    }
    const a = Animated.parallel([
      run(v.stem, T.stem, IN_OUT),
      run(v.dotsIn, T.dotsIn, OUT),
      run(v.spin, T.spin, IN_OUT),
      run(v.gather, T.gather, IN),
      run(v.dotsOut, T.dotsOut, Easing.linear),
      run(v.pop, T.pop, POP),
      run(v.d, T.d, OUT),
      ...v.word.map((w, i) => run(w, [T.word[0] + i * LETTER_STEP, T.word[1]], OUT)),
    ]);
    a.start(() => setIntroPlayed(true));
    return () => a.stop();
  }, [fontsReady, reduced, v]);

  const introDone = introPlayed || (reduced && fontsReady);
  const leaving = ready && introDone;
  useEffect(() => {
    if (!leaving) return;
    const a = Animated.timing(v.exit, { toValue: 1, duration: reduced ? 300 : EXIT_MS, easing: IN, useNativeDriver: true });
    a.start(({ finished }) => finished && setGone(true));
    return () => a.stop();
  }, [leaving, reduced, v]);

  if (gone) return null;

  const dotsVisible = Animated.multiply(v.dotsIn, v.dotsOut.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }));

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      style={[
        StyleSheet.absoluteFill,
        styles.root,
        { opacity: v.exit.interpolate({ inputRange: [0, reduced ? 0 : 0.35, 1], outputRange: [1, 1, 0] }) },
      ]}
      // the system launch screen is the same plain blue, so hand over as soon as we're drawn
      onLayout={() => SplashScreen.hideAsync().catch(() => {})}
      accessibilityLabel="noDrafts"
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { transform: [{ scale: v.exit.interpolate({ inputRange: [0, 1], outputRange: [1, reduced ? 1 : 1.25] }) }] }]}
      >
        {/* starts with the logo (both wait for the fonts), so the background follows the logo's beats */}
        <SplashBackdrop width={width} height={height} playing={fontsReady} still={reduced} />
      </Animated.View>

      <Animated.View
        style={[styles.stage, { transform: [{ scale: v.exit.interpolate({ inputRange: [0, 1], outputRange: [1, reduced ? 1 : 2.6] }) }] }]}
      >
        <View style={{ width: MARK_W, height: MARK_H }}>
          {/* 1. the stem draws downward */}
          <Piece box={STEM} d={STEM_PATH} style={{ transformOrigin: 'top', transform: [{ scaleY: v.stem }] }} />

          {/* 2. dots swirl and gather into the "!" dot */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.abs,
              { left: DOT_CX - ORBIT_R, top: DOT_CY - ORBIT_R, width: ORBIT_R * 2, height: ORBIT_R * 2, opacity: dotsVisible },
              { transform: [{ rotate: v.spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '450deg'] }) }] },
            ]}
          >
            {ORBIT.map((o) => {
              const rad = (o.a * Math.PI) / 180;
              return (
                <Animated.View
                  key={o.a}
                  style={[
                    styles.abs,
                    styles.orb,
                    { left: ORBIT_R - o.s / 2, top: ORBIT_R - o.s / 2, width: o.s, height: o.s, borderRadius: o.s / 2, opacity: o.o },
                    {
                      transform: [
                        { translateX: v.gather.interpolate({ inputRange: [0, 1], outputRange: [Math.cos(rad) * ORBIT_R, 0] }) },
                        { translateY: v.gather.interpolate({ inputRange: [0, 1], outputRange: [Math.sin(rad) * ORBIT_R, 0] }) },
                        { scale: v.gather.interpolate({ inputRange: [0, 1], outputRange: [1, 0.6] }) },
                      ],
                    },
                  ]}
                />
              );
            })}
          </Animated.View>
          <Piece box={DOT} d={DOT_PATH} style={{ transform: [{ scale: v.pop }] }} />

          {/* 3. the D slides out beside it */}
          <View style={[boxStyle(DBOX), styles.clip]}>
            <Animated.View
              style={{
                opacity: v.d.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
                transform: [{ translateX: v.d.interpolate({ inputRange: [0, 1], outputRange: [-DBOX.w * K, 0] }) }],
              }}
            >
              <PieceSvg box={DBOX} d={D_PATH} />
            </Animated.View>
          </View>
        </View>

        {/* 4. the name, letter by letter */}
        <Animated.View
          style={[styles.word, { opacity: v.exit.interpolate({ inputRange: [0, 0.4], outputRange: [1, 0], extrapolate: 'clamp' }) }]}
        >
          {WORD.map((ch, i) => (
            <Animated.Text
              key={i}
              style={[
                styles.letter,
                { opacity: v.word[i], transform: [{ translateY: v.word[i].interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] },
              ]}
            >
              {ch}
            </Animated.Text>
          ))}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const boxStyle = (b: Box): ViewStyle => ({
  position: 'absolute',
  left: (b.x - VB.x) * K,
  top: (b.y - VB.y) * K,
  width: b.w * K,
  height: b.h * K,
});

function PieceSvg({ box, d }: { box: Box; d: string }) {
  return (
    <Svg width={box.w * K} height={box.h * K} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}>
      <Path d={d} fill={Colors.white} />
    </Svg>
  );
}

function Piece({ box, d, style }: { box: Box; d: string; style: Animated.WithAnimatedValue<ViewStyle> }) {
  return (
    <Animated.View style={[boxStyle(box), style]}>
      <PieceSvg box={box} d={d} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: Colors.brand, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', zIndex: 1000 },
  abs: { position: 'absolute' },
  stage: { alignItems: 'center' },
  orb: { backgroundColor: Colors.white },
  clip: { overflow: 'hidden' },
  word: { flexDirection: 'row', marginTop: 16 },
  letter: { color: Colors.white, fontFamily: Font.bold, fontSize: WORD_SIZE, lineHeight: WORD_SIZE + 4, letterSpacing: -0.8 },
});
