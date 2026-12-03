import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Colors, Font, fz, hexA, Radius, sz } from '@/constants/theme';
import { haptic } from '@/services/haptics';
import { useCelebration } from '@/state/celebration';

import { Icon } from './icon';
import { useReducedMotion } from './motion';

const PILL_H = sz(8) * 2 + sz(28);
const OPEN_H = sz(104);
const RING = sz(60);
const STROKE = sz(6);
const R = (RING - STROKE) / 2;
const CHECK = `M${RING * 0.32} ${RING * 0.52} L${RING * 0.45} ${RING * 0.64} L${RING * 0.69} ${RING * 0.38}`;

/**
 * Dynamic-Island style progress: dark pill, glowing green bar,
 * a thumb that shows how many rooms are done.
 *
 * It's also the landing spot for the "Nice work!" coin: the thumb registers its
 * on-screen position. The bar slides smoothly to each new count.
 *
 * All rooms done — the pill morphs into a taller card ("All rooms done", finished ring + check),
 * holds for a beat, then morphs back into the slim pill. No sparks, glow or drawing ticks.
 * Opening the app when everything is already done shows only the resting pill.
 */
export function ProgressPill({
  done,
  total,
  rightLabel,
  doneTitle,
  doneSub,
}: {
  done: number;
  total: number;
  rightLabel: string;
  /** "All rooms done" */
  doneTitle: string;
  /** e.g. "12 of 12 rooms done" */
  doneSub: string;
}) {
  const pct = total ? done / total : 0;
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const [anim] = useState(() => new Animated.Value(pct));
  const thumbRef = useRef<ComponentRef<typeof View>>(null);
  const { registerTarget } = useCelebration();

  // Tell the celebration where to fly the coin.
  useEffect(() => {
    registerTarget(
      'pill',
      () =>
        new Promise((res) => {
          if (!thumbRef.current) return res(null);
          thumbRef.current.measureInWindow((x, y, width, height) => res({ x, y, width, height }));
        }),
      1
    );
    return () => registerTarget('pill', null);
  }, [registerTarget]);

  // Bar slides to the new count.
  useEffect(() => {
    if (reduced) anim.setValue(pct);
    else Animated.timing(anim, { toValue: pct, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, [pct, anim, reduced]);


  // ── all done moment ─────────────────────────────────────────────────────
  const complete = total > 0 && done >= total;
  const wasComplete = useRef(complete);
  const [open] = useState(() => new Animated.Value(0)); // 0 pill → 1 card (height, radius)
  const [content] = useState(() => new Animated.Value(0)); // card content in/out
  const [text] = useState(() => new Animated.Value(0));


  useEffect(() => {
    if (complete === wasComplete.current) return;
    wasComplete.current = complete;
    if (!complete || reduced) {
      if (complete) haptic.success();
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    [text, content].forEach((v) => v.setValue(0));

    // 1 · let the bar finish filling, then morph open into the card
    at(700, () => {
      haptic.success();
      Animated.spring(open, { toValue: 1, useNativeDriver: false, friction: 11, tension: 70 }).start();
      Animated.timing(content, { toValue: 1, duration: 260, delay: 120, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
    });
    // 2 · title + count settle in
    at(700 + 300, () => Animated.timing(text, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start());
    // 3 · morph back into the pill
    at(700 + 3200, () => {
      Animated.timing(content, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: false }).start();
      Animated.spring(open, { toValue: 0, delay: 80, useNativeDriver: false, friction: 10, tension: 80 }).start();
    });
    return () => timers.forEach(clearTimeout);
  }, [complete, reduced, open, content, text]);

  const MIN_FILL = sz(50); // room for "✓ N" even at 0
  const fillW = anim.interpolate({ inputRange: [0, 1], outputRange: [MIN_FILL, Math.max(MIN_FILL, w)] });

  const height = open.interpolate({ inputRange: [0, 1], outputRange: [PILL_H, OPEN_H] });
  const radius = open.interpolate({ inputRange: [0, 1], outputRange: [Radius.lg, Radius.xl] });
  const barOut = content.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' });
  const cardIn = content.interpolate({ inputRange: [0.3, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const cardScale = content.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });
  const textY = text.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });

  return (
    <Animated.View
      style={[styles.shell, { height, borderRadius: radius }]}
      accessibilityRole="progressbar"
      accessibilityLabel={complete ? doneTitle : undefined}
      accessibilityValue={{ min: 0, max: total, now: done }}>
      {/* the normal bar */}
      <Animated.View style={[styles.pill, { opacity: barOut }]}>
        <View style={styles.track} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          {/* the fill carries "✓ N" at its end — just the tick and number, no box around them */}
          <Animated.View style={[styles.fill, { width: fillW }]}>
            <View ref={thumbRef} style={styles.count}>
              <Icon name="check" size={sz(15)} color={Colors.night} strokeWidth={3} />
              <Text style={styles.countText}>{done}</Text>
            </View>
          </Animated.View>
        </View>
        <Text style={styles.right}>{rightLabel}</Text>
      </Animated.View>

      {/* the opened card */}
      <Animated.View pointerEvents="none" style={[styles.card, { opacity: cardIn, transform: [{ scale: cardScale }] }]}>
        <Svg width={RING} height={RING}>
          <Circle cx={RING / 2} cy={RING / 2} r={R} stroke={Colors.glowGreen} strokeWidth={STROKE} fill="none" />
          <Path d={CHECK} stroke={Colors.white} strokeWidth={STROKE * 0.75} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
        <Animated.View style={{ flex: 1, gap: 2, opacity: text, transform: [{ translateY: textY }] }}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {doneTitle}
          </Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            {doneSub}
          </Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: { backgroundColor: Colors.night, overflow: 'hidden' },
  pill: {
    height: PILL_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(12),
    paddingVertical: sz(8),
    paddingLeft: sz(8),
    paddingRight: sz(18),
  },
  track: { flex: 1, height: sz(28), borderRadius: sz(8), backgroundColor: Colors.nightTrack, justifyContent: 'center' },
  fill: {
    height: sz(28),
    borderRadius: sz(8),
    backgroundColor: Colors.progressFill,
    alignItems: 'flex-end',
    justifyContent: 'center',
    boxShadow: `0 0 18px ${hexA(Colors.glowGreen, 0.55)}`,
  } as object,
  count: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: sz(10) },
  countText: { fontFamily: Font.bold, fontSize: fz(14), color: Colors.night },
  right: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.glowGreen },

  card: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: OPEN_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(16),
    paddingHorizontal: sz(22),
  },
  cardTitle: { fontFamily: Font.bold, fontSize: fz(19), letterSpacing: -0.4, color: Colors.white },
  cardSub: { fontFamily: Font.medium, fontSize: fz(14), color: hexA(Colors.white, 0.6) },
});
