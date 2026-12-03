import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Colors, Font, fz, hexA, sz } from '@/constants/theme';
import { useCelebration } from '@/state/celebration';

import { useReducedMotion } from './motion';

const SIZE = sz(40);
const STROKE = 4;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

/**
 * Compact version of the progress pill, for the slim pinned bar: a dark disc with a glowing
 * green arc and the count of finished rooms in the middle.
 *
 * When visible it is the coin's preferred landing spot (priority 2, above the big pill).
 * `pulse` makes it pop when a coin lands; the arc grows smoothly to the new value.
 */
export function ProgressRing({
  done,
  total,
  pulse = 0,
  target = true,
}: {
  done: number;
  total: number;
  pulse?: number;
  /** Only offer itself as the coin's landing spot while actually shown. */
  target?: boolean;
}) {
  const pct = total ? done / total : 0;
  const reduced = useReducedMotion();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const { registerTarget } = useCelebration();

  // the arc is drawn from state (animated SVG props leak attributes on web) — driven by a JS tween
  const [arc, setArc] = useState(pct);
  const [tween] = useState(() => new Animated.Value(pct));
  const [pop] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = tween.addListener(({ value }) => setArc(value));
    return () => tween.removeListener(id);
  }, [tween]);

  useEffect(() => {
    if (reduced) tween.setValue(pct);
    else Animated.timing(tween, { toValue: pct, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [pct, tween, reduced]);

  useEffect(() => {
    if (!pulse || reduced) return;
    pop.setValue(0);
    Animated.timing(pop, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [pulse, pop, reduced]);

  useEffect(() => {
    if (!target) return;
    registerTarget(
      'ring',
      () =>
        new Promise((res) => {
          if (!ref.current) return res(null);
          ref.current.measureInWindow((x, y, width, height) => res({ x, y, width, height }));
        }),
      2
    );
    return () => registerTarget('ring', null);
  }, [registerTarget, target]);

  const scale = pop.interpolate({ inputRange: [0, 0.22, 0.5, 1], outputRange: [1, 1.22, 0.96, 1] });
  const complete = total > 0 && done >= total;

  return (
    <Animated.View
      ref={ref}
      style={[styles.disc, { transform: [{ scale }] }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: done }}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={Colors.nightTrack} strokeWidth={STROKE} fill="none" />
        {arc > 0.001 && (
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            stroke={Colors.glowGreen}
            strokeWidth={STROKE}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${C} ${C}`}
            strokeDashoffset={C * (1 - Math.min(1, arc))}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        )}
      </Svg>
      <Text style={[styles.count, complete && { color: Colors.glowGreen }]}>{done}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  disc: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: Colors.night,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: `0 0 12px ${hexA(Colors.glowGreen, 0.25)}`,
  } as object,
  count: { fontFamily: Font.bold, fontSize: fz(14), color: Colors.white },
});
