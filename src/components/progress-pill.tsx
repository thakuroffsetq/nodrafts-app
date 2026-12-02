import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Colors, Font, fz, Radius, sz } from '@/constants/theme';
import { haptic } from '@/services/haptics';
import { useCelebration } from '@/state/celebration';

import { Icon } from './icon';
import { useReducedMotion } from './motion';

const PILL_H = sz(8) * 2 + sz(28);
const OPEN_H = sz(104);
const RING = sz(60);
const STROKE = sz(6);
const R = (RING - STROKE) / 2;
const C = 2 * Math.PI * R;
const CHECK = `M${RING * 0.32} ${RING * 0.52} L${RING * 0.45} ${RING * 0.64} L${RING * 0.69} ${RING * 0.38}`;
const CHECK_LEN = RING * 0.52;
const SPARKS = 12;

/**
 * Dynamic-Island style progress: dark pill, glowing green bar,
 * a thumb that shows how many rooms are done.
 *
 * It's also the landing spot for the "Nice work!" coin: the thumb registers its
 * on-screen position, and `pulse` (bumped when the coin arrives) makes the thumb
 * pop, glow and the bar grow to the new count.
 *
 * All rooms done — a quiet, Apple-style moment instead of fireworks:
 *  1. the pill springs open into a taller dark card (like the Dynamic Island)
 *  2. an Activity-style green ring draws itself closed, the check draws in,
 *     fine sparks fan out from the ring and it glows once
 *  3. the title and count settle in
 *  4. after a beat it springs back to the slim pill (full bar, "All done")
 * Opening the app when everything is already done shows only the resting pill.
 */
export function ProgressPill({
  done,
  total,
  rightLabel,
  doneTitle,
  doneSub,
  pulse = 0,
}: {
  done: number;
  total: number;
  rightLabel: string;
  /** "All rooms done" */
  doneTitle: string;
  /** e.g. "12 of 12 rooms done" */
  doneSub: string;
  pulse?: number;
}) {
  const pct = total ? done / total : 0;
  const reduced = useReducedMotion();
  const [w, setW] = useState(0);
  const [anim] = useState(() => new Animated.Value(pct));
  const [pop] = useState(() => new Animated.Value(0));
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

  // Bar grows to the new count — slower, springier when a coin just landed.
  useEffect(() => {
    if (reduced) anim.setValue(pct);
    else Animated.spring(anim, { toValue: pct, useNativeDriver: false, friction: pulse ? 7 : 9, tension: pulse ? 38 : 50 }).start();
  }, [pct, anim, reduced, pulse]);

  // Coin arrived: thumb pops + glow flash + a firm snap (the landing already had its success).
  useEffect(() => {
    if (!pulse) return;
    haptic.snap();
    if (reduced) return;
    pop.setValue(0);
    Animated.timing(pop, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [pulse, pop, reduced]);

  // ── all done moment ─────────────────────────────────────────────────────
  const complete = total > 0 && done >= total;
  const wasComplete = useRef(complete);
  const [open] = useState(() => new Animated.Value(0)); // 0 pill → 1 card (height, radius)
  const [content] = useState(() => new Animated.Value(0)); // card content in/out
  const [ring, setRing] = useState(0); // 0..1 arc (drawn from state: animated SVG props leak attributes on web)
  const [check, setCheck] = useState(0); // 0..1 check stroke
  const [ringT] = useState(() => new Animated.Value(0));
  const [checkT] = useState(() => new Animated.Value(0));
  const [spark] = useState(() => new Animated.Value(0));
  const [text] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const a = ringT.addListener(({ value }) => setRing(value));
    const b = checkT.addListener(({ value }) => setCheck(value));
    return () => {
      ringT.removeListener(a);
      checkT.removeListener(b);
    };
  }, [ringT, checkT]);

  useEffect(() => {
    if (complete === wasComplete.current) return;
    wasComplete.current = complete;
    if (!complete || reduced) {
      if (complete) haptic.success();
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    [ringT, checkT, spark, text, content].forEach((v) => v.setValue(0));

    // 1 · let the bar finish filling, then spring open like the Dynamic Island
    at(450, () => {
      haptic.soft();
      Animated.spring(open, { toValue: 1, useNativeDriver: false, friction: 9, tension: 70 }).start();
      Animated.timing(content, { toValue: 1, duration: 260, delay: 120, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
      // 2 · the ring draws itself closed
      Animated.timing(ringT, { toValue: 1, duration: 820, delay: 260, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
    });
    // ring closes → check draws, sparks fan out, firm success
    at(450 + 260 + 820, () => {
      haptic.success();
      Animated.timing(checkT, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
      Animated.timing(spark, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    });
    // 3 · title + count settle in
    at(450 + 380, () => Animated.timing(text, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start());
    // 4 · fold back into the pill
    at(450 + 3900, () => {
      haptic.soft();
      Animated.timing(content, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: false }).start();
      Animated.spring(open, { toValue: 0, delay: 80, useNativeDriver: false, friction: 10, tension: 80 }).start();
    });
    return () => timers.forEach(clearTimeout);
  }, [complete, reduced, open, content, ringT, checkT, spark, text]);

  const THUMB = sz(50);
  const fillW = anim.interpolate({ inputRange: [0, 1], outputRange: [THUMB, Math.max(THUMB, w)] });
  const thumbScale = pop.interpolate({ inputRange: [0, 0.2, 0.45, 1], outputRange: [1, 1.32, 0.94, 1] });
  const flash = pop.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 0] });

  const height = open.interpolate({ inputRange: [0, 1], outputRange: [PILL_H, OPEN_H] });
  const radius = open.interpolate({ inputRange: [0, 1], outputRange: [Radius.lg, Radius.xl] });
  const barOut = content.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' });
  const cardIn = content.interpolate({ inputRange: [0.3, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const cardScale = content.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });
  const textY = text.interpolate({ inputRange: [0, 1], outputRange: [8, 0] });
  const glow = spark.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 0] });
  const ringPop = spark.interpolate({ inputRange: [0, 0.2, 0.55, 1], outputRange: [1, 1.08, 0.99, 1] });

  return (
    <Animated.View
      style={[styles.shell, { height, borderRadius: radius }]}
      accessibilityRole="progressbar"
      accessibilityLabel={complete ? doneTitle : undefined}
      accessibilityValue={{ min: 0, max: total, now: done }}>
      {/* the normal bar */}
      <Animated.View style={[styles.pill, { opacity: barOut }]}>
        <View style={styles.track} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          <Animated.View style={[styles.fill, { width: fillW }]}>
            {/* glow flash along the bar when a coin lands */}
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, { opacity: flash }]} />
            <Animated.View ref={thumbRef} style={[styles.thumb, { transform: [{ scale: thumbScale }] }]}>
              <Icon name="check" size={sz(16)} color={Colors.night} strokeWidth={3} play={done} />
              <Text style={styles.thumbText}>{done}</Text>
            </Animated.View>
          </Animated.View>
        </View>
        <Text style={styles.right}>{rightLabel}</Text>
      </Animated.View>

      {/* the opened card */}
      <Animated.View pointerEvents="none" style={[styles.card, { opacity: cardIn, transform: [{ scale: cardScale }] }]}>
        <Animated.View style={{ width: RING, height: RING, transform: [{ scale: ringPop }] }}>
          {/* soft glow behind the ring when it closes */}
          <Animated.View style={[styles.ringGlow, { opacity: glow }]} />
          {/* fine sparks fan out from the ring */}
          {Array.from({ length: SPARKS }, (_, i) => {
            const a = (i / SPARKS) * Math.PI * 2 - Math.PI / 2;
            const d = spark.interpolate({ inputRange: [0, 1], outputRange: [R + 2, R + sz(20)] });
            return (
              <Animated.View
                key={i}
                style={[
                  styles.spark,
                  {
                    opacity: spark.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 0.6, 0] }),
                    transform: [
                      { translateX: Animated.multiply(d, Math.cos(a)) },
                      { translateY: Animated.multiply(d, Math.sin(a)) },
                      { rotate: `${(a * 180) / Math.PI + 90}deg` },
                      { scaleY: spark.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1.4, 0.3] }) },
                    ],
                  },
                ]}
              />
            );
          })}
          <Svg width={RING} height={RING}>
            <Circle cx={RING / 2} cy={RING / 2} r={R} stroke="rgba(61,220,132,0.16)" strokeWidth={STROKE} fill="none" />
            {ring > 0.001 && (
              <Circle
                cx={RING / 2}
                cy={RING / 2}
                r={R}
                stroke={Colors.glowGreen}
                strokeWidth={STROKE}
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${C} ${C}`}
                strokeDashoffset={C * (1 - ring)}
                transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
              />
            )}
            {check > 0.001 && (
              <Path
                d={CHECK}
                stroke={Colors.white}
                strokeWidth={STROKE * 0.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                strokeDasharray={`${CHECK_LEN} ${CHECK_LEN}`}
                strokeDashoffset={CHECK_LEN * (1 - check)}
              />
            )}
          </Svg>
        </Animated.View>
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
    backgroundColor: '#2EBE6E',
    alignItems: 'flex-end',
    justifyContent: 'center',
    boxShadow: '0 0 18px rgba(61,220,132,0.55)',
  } as object,
  flash: { borderRadius: sz(8), backgroundColor: '#7CF0B0', boxShadow: '0 0 28px rgba(61,220,132,0.9)' } as object,
  thumb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: sz(24),
    paddingHorizontal: sz(9),
    marginRight: 2,
    borderRadius: Radius.sm,
    backgroundColor: Colors.glowGreen,
  },
  thumbText: { fontFamily: Font.bold, fontSize: fz(14), color: Colors.night },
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
  ringGlow: {
    position: 'absolute',
    left: -sz(6),
    top: -sz(6),
    right: -sz(6),
    bottom: -sz(6),
    borderRadius: 999,
    backgroundColor: 'rgba(61,220,132,0.14)',
    boxShadow: '0 0 28px rgba(61,220,132,0.6)',
  } as object,
  spark: {
    position: 'absolute',
    left: RING / 2 - 1.5,
    top: RING / 2 - sz(4),
    width: 3,
    height: sz(8),
    borderRadius: 2,
    backgroundColor: Colors.glowGreen,
  },
  cardTitle: { fontFamily: Font.bold, fontSize: fz(19), letterSpacing: -0.4, color: Colors.white },
  cardSub: { fontFamily: Font.medium, fontSize: fz(14), color: 'rgba(255,255,255,0.6)' },
});
