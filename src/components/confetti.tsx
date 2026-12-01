/**
 * Paper confetti: pieces follow a sampled ballistic path (drag on x, gravity on y),
 * spin and flutter around their own axis, then fade. All native-driver transforms.
 *
 *  - `makePieces` / `Confetti`: the big "Nice work!" burst + side cannons.
 *  - `ConfettiBurst`: a self-contained one-shot burst from any point on screen
 *    (e.g. the progress pill when every room is done).
 */
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

export const PALETTE = ['#441949', '#7A3383', '#C9A7FF', '#3DDC84', '#FFB547', '#FF7A93', '#6EA8FF', '#FFFFFF'];

export type Origin = 'center' | 'left' | 'right';

export interface Piece {
  origin: Origin;
  color: string;
  w: number;
  h: number;
  radius: number;
  /** keyframes sampled from a ballistic path with drag */
  xs: number[];
  ys: number[];
  spin: number;
  flutter: number;
}

export const STEPS = [0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 1];

export function piece(origin: Origin, i: number, scale: number): Piece {
  // centre: upward fan; cannons: steep diagonal shots inward from the bottom corners
  const base = origin === 'center' ? -Math.PI / 2 : origin === 'left' ? -Math.PI / 2 + 0.42 : -Math.PI / 2 - 0.42;
  const spread = origin === 'center' ? Math.PI * 1.3 : 0.5;
  const angle = base + (Math.random() - 0.5) * spread;
  const speed = (origin === 'center' ? 380 + Math.random() * 420 : 900 + Math.random() * 420) * scale;
  const vx = Math.cos(angle) * speed;
  const vy = Math.sin(angle) * speed;
  const g = origin === 'center' ? 950 : 1250;
  const shape = i % 4; // ribbon, dot, strip, square
  return {
    origin,
    color: PALETTE[i % PALETTE.length],
    w: [9, 8, 13, 9][shape],
    h: [18, 8, 5, 9][shape],
    radius: [2, 4, 2, 2][shape],
    // x slows (air drag), y follows gravity — feels like paper, not bullets
    xs: STEPS.map((t) => vx * t * (1 - 0.55 * t)),
    ys: STEPS.map((t) => vy * t * (1 - 0.35 * t) + 0.5 * g * t * t),
    spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 720),
    flutter: 2 + Math.floor(Math.random() * 3),
  };
}

export function makePieces(width: number): Piece[] {
  const scale = Math.min(1.2, Math.max(0.85, width / 390));
  return [
    ...Array.from({ length: 48 }, (_, i) => piece('center', i, scale)),
    ...Array.from({ length: 26 }, (_, i) => piece('left', i + 3, scale)),
    ...Array.from({ length: 26 }, (_, i) => piece('right', i + 5, scale)),
  ];
}

export function Confetti({ pieces, t }: { pieces: Piece[]; t: Animated.Value }) {
  return (
    <>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            width: p.w,
            height: p.h,
            borderRadius: p.radius,
            backgroundColor: p.color,
            borderWidth: p.color === '#FFFFFF' ? 1 : 0,
            borderColor: Colors.hairline,
            opacity: t.interpolate({ inputRange: [0, 0.03, 0.8, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: t.interpolate({ inputRange: STEPS, outputRange: p.xs }) },
              { translateY: t.interpolate({ inputRange: STEPS, outputRange: p.ys }) },
              { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
              // paper flutter: flips around its own axis a few times as it falls
              { rotateY: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.flutter * 180}deg`] }) },
            ],
          }}
        />
      ))}
    </>
  );
}

/**
 * Pieces for a burst from a point near the top of the screen: a wide fan that pops up a little
 * and then rains down over the page (instead of flying off the top).
 */
function burstPieces(count: number, lean: number, radial: boolean) {
  return Array.from({ length: count }, (_, i): Piece => {
    // radial: a full explosion in every direction (biased up), for bursts from the middle of the screen
    const angle = -Math.PI / 2 + lean + (Math.random() - 0.5) * Math.PI * (radial ? 2 : 1.5);
    const speed = radial ? 320 + Math.random() * 640 : 240 + Math.random() * 520;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed * (radial ? 0.9 : 0.6);
    const g = 1100 + Math.random() * 300;
    const shape = i % 4;
    return {
      origin: 'center',
      color: PALETTE[i % PALETTE.length],
      w: [9, 8, 13, 9][shape],
      h: [18, 8, 5, 9][shape],
      radius: [2, 4, 2, 2][shape],
      xs: STEPS.map((t) => vx * t * (1 - 0.5 * t)),
      ys: STEPS.map((t) => vy * t * (1 - 0.35 * t) + 0.5 * g * t * t),
      spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 720),
      flutter: 2 + Math.floor(Math.random() * 3),
    };
  });
}

/**
 * One-shot confetti burst at window point (x, y). Renders nothing interactive;
 * place it inside a full-screen absolute container. Calls `onDone` when finished.
 */
export function ConfettiBurst({
  x,
  y,
  count = 60,
  lean = 0,
  duration = 2100,
  radial = false,
  onDone,
}: {
  x: number;
  y: number;
  count?: number;
  /** Tilt the fan (radians): positive leans right, negative left. */
  lean?: number;
  duration?: number;
  /** explode in every direction instead of a fan that pops up and rains down */
  radial?: boolean;
  onDone?: () => void;
}) {
  const [pieces] = useState(() => burstPieces(count, lean, radial));
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const a = Animated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true });
    a.start(({ finished }) => finished && onDone?.());
    return () => a.stop();
  }, [t, duration, onDone]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', left: x, top: y, width: 0, height: 0 }}>
        <Confetti pieces={pieces} t={t} />
      </View>
    </View>
  );
}
