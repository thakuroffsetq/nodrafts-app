import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Brand } from '@/constants/theme';

import { IN_OUT, OUT, SWEEP_PAUSE, T } from './splash-timeline';

/**
 * The opening screen's background (2026-12-10). Shiva asked for "moving dots, like the AI websites"; the
 * first try (random dots + lines over drifting blobs) read cheap and ignored the logo, so this one is calmer
 * and follows the logo's timeline (splash-timeline.ts):
 *   - depth: brand blue deepening towards the bottom and a bloom behind the logo (no vignette: removed 2026-12-10)
 *   - a fine, regular, slightly tilted grid of tiny dots that fades in as the stem draws
 *   - the bloom "charges" while the dots swirl into the "!"
 *   - when the "!" dot pops, a pulse of bright dots ripples out from the logo
 *   - as the D slides out, a band of light sweeps through the grid the same way (repeats while loading)
 * Everything is plain transforms/opacity on the native driver, so it costs nothing while the app loads:
 * the band and the pulse are windows over brighter copies of the grid, counter-moved so the dots stay put.
 *
 * The web splash draws the same thing on a canvas (public/index.html): same spacing, angle, timeline.
 */

const GRID = 22; // px between dots
const ANGLE = -24; // deg: tilt of the grid and the sweep
const BASE = { r: 0.9, o: 0.18 };
const BANDS = [
  { w: 340, r: 1.1, o: 0.26 },
  { w: 200, r: 1.35, o: 0.42 },
  { w: 90, r: 1.6, o: 0.7 },
];
const PULSE = { r: 1.4, o: 0.6 };

const val = (v = 0) => new Animated.Value(v);
const run = (v: Animated.Value, [delay, duration]: readonly [number, number], easing: (t: number) => number) =>
  Animated.timing(v, { toValue: 1, delay, duration, easing, useNativeDriver: true });

export function SplashBackdrop({ width, height, playing, still }: { width: number; height: number; playing: boolean; still: boolean }) {
  const [v] = useState(() => ({ backIn: val(), charge: val(), pulse: val(0.02), sweep: val() }));
  const D = Math.ceil(Math.hypot(width, height)) + GRID * 2; // the tilted grid still covers the corners
  const travel = D / 2 + BANDS[0].w / 2;

  useEffect(() => {
    if (still) {
      v.backIn.setValue(1);
      v.charge.setValue(1);
      return;
    }
    if (!playing) return;
    const [sweepDelay, sweepMs] = T.sweep;
    const a = Animated.parallel([
      run(v.backIn, T.backIn, OUT),
      run(v.charge, T.charge, IN_OUT),
      Animated.timing(v.pulse, { toValue: 1, delay: T.pulse[0], duration: T.pulse[1], easing: OUT, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(sweepDelay),
        Animated.loop(
          Animated.sequence([
            Animated.timing(v.sweep, { toValue: 1, duration: sweepMs, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            Animated.delay(SWEEP_PAUSE),
          ]),
        ),
      ]),
    ]);
    a.start();
    return () => a.stop();
  }, [playing, still, v]);

  const x = v.sweep.interpolate({ inputRange: [0, 1], outputRange: [-travel, travel] });
  const back = v.sweep.interpolate({ inputRange: [0, 1], outputRange: [travel, -travel] });
  const grid = { position: 'absolute' as const, left: (width - D) / 2, top: (height - D) / 2, width: D, height: D, transform: [{ rotate: `${ANGLE}deg` }] };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* starts as the plain launch-screen blue (the overlay's own background), then deepens */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: v.backIn }]}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1">
              <Stop offset="0" stopColor={Brand[600]} />
              <Stop offset="1" stopColor={Brand[800]} />
            </LinearGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#bg)" />
        </Svg>
      </Animated.View>

      {/* bloom behind the logo: half strength, charging to full while the dots swirl */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: v.charge.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }]}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="bloom" cx="50%" cy="46%" r="45%">
              <Stop offset="0" stopColor={Brand[400]} stopOpacity={0.4} />
              <Stop offset="1" stopColor={Brand[400]} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width={width} height={height} fill="url(#bloom)" />
        </Svg>
      </Animated.View>

      <Animated.View style={[grid, { opacity: v.backIn }]}>
        <DotGrid id="d0" size={D} r={BASE.r} o={BASE.o} />

        {!still && (
          <>
            {/* the light band, as three nested windows: wide + dim → narrow + bright */}
            {BANDS.map((b, i) => (
              <Animated.View
                key={i}
                style={{ position: 'absolute', top: 0, left: (D - b.w) / 2, width: b.w, height: D, overflow: 'hidden', transform: [{ translateX: x }] }}
              >
                <Animated.View style={{ position: 'absolute', top: 0, left: -(D - b.w) / 2, transform: [{ translateX: back }] }}>
                  <DotGrid id={`d${i + 1}`} size={D} r={b.r} o={b.o} />
                </Animated.View>
              </Animated.View>
            ))}

            {/* the pulse: a disc of bright dots growing out of the logo as it fades */}
            <Animated.View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: D,
                height: D,
                borderRadius: D / 2,
                overflow: 'hidden',
                opacity: v.pulse.interpolate({ inputRange: [0.02, 0.15, 1], outputRange: [0, 1, 0] }),
                transform: [{ scale: v.pulse }],
              }}
            >
              <Animated.View style={{ width: D, height: D, transform: [{ scale: Animated.divide(1, v.pulse) }] }}>
                <DotGrid id="dp" size={D} r={PULSE.r} o={PULSE.o} />
              </Animated.View>
            </Animated.View>
          </>
        )}
      </Animated.View>
    </View>
  );
}

function DotGrid({ id, size, r, o }: { id: string; size: number; r: number; o: number }) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <Pattern id={id} width={GRID} height={GRID} patternUnits="userSpaceOnUse">
          <Circle cx={GRID / 2} cy={GRID / 2} r={r} fill="#fff" fillOpacity={o} />
        </Pattern>
      </Defs>
      <Rect width={size} height={size} fill={`url(#${id})`} />
    </Svg>
  );
}
