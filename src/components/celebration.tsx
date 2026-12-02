/**
 * "Nice work!" moment after a room is finished.
 *
 * Layers (all native-driver transforms, ~1.8s total):
 *  1. soft frosted backdrop fades in
 *  2. two ripple rings expand from the badge
 *  3. green badge springs in, check pops
 *  4. confetti bursts out from the badge, then falls with gravity, spinning and fading
 *  5. title + room line + today's progress rise in
 *  6. haptic rhythm: success → tick → tick
 * Reduce Motion: no confetti/ripples, just a fade.
 */
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Colors, Font, nf, Radius, Space, Type } from '@/constants/theme';
import { haptic } from '@/services/haptics';

import type { Rect } from '@/state/celebration';

import { SoftGlow } from './soft-glow';
import { Coin } from './coin';
import { Confetti, makePieces } from './confetti';
import { ReadTicks } from './read-ticks';
import { useReducedMotion } from './motion';

const DURATION = 2300;

const HOLD_MS = 5000; // how long "Nice work!" stays if nobody taps
const FLY_MS = 760;

export function Celebration({
  title,
  subtitle,
  progress,
  continueLabel,
  measureTarget,
  onArrive,
  onEnd,
}: {
  title: string;
  subtitle: string;
  progress?: string;
  continueLabel: string;
  /** Where the coin should fly to (the Rooms progress pill thumb), if on screen. */
  measureTarget: () => Promise<Rect | null>;
  /** Coin reached the pill. */
  onArrive: () => void;
  /** Overlay finished. */
  onEnd: () => void;
}) {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [pieces] = useState(() => makePieces(Math.min(width, 520)));
  const [cannons] = useState(() => new Animated.Value(0));
  const [bg] = useState(() => new Animated.Value(0));
  const [air] = useState(() => new Animated.Value(0)); // launch + flips + fall
  const [land] = useState(() => new Animated.Value(0)); // squash on landing
  const [shine] = useState(() => new Animated.Value(0)); // highlight sweep after landing
  const [spark] = useState(() => new Animated.Value(0)); // sparkles on landing
  const [burst] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));
  const [text] = useState(() => new Animated.Value(0));
  const [hold] = useState(() => new Animated.Value(0)); // 5s countdown line
  const [leave] = useState(() => new Animated.Value(0)); // everything except the coin fades out
  const [fly] = useState(() => new Animated.Value(0)); // coin → progress pill
  const [flight, setFlight] = useState<{ dx: number; dy: number; scale: number } | null>(null);
  const [exiting, setExiting] = useState(false);
  const coinRef = useRef<ComponentRef<typeof View>>(null);

  const LAND = reduced ? 0 : 820;

  /** Leave: coin flies into the pill if it's on screen, otherwise everything just fades. */
  const exit = useCallback(async () => {
    if (exiting) return;
    setExiting(true);
    hold.stopAnimation();
    const [target, coin] = await Promise.all([
      measureTarget(),
      new Promise<Rect | null>((res) => (coinRef.current ? coinRef.current.measureInWindow((x, y, w, h) => res({ x, y, width: w, height: h })) : res(null))),
    ]);
    const visible = target && coin && target.width > 0 && target.y > 0 && target.y < height;
    if (reduced || !visible || !target || !coin) {
      Animated.timing(bg, { toValue: 0, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
        onArrive();
        onEnd();
      });
      return;
    }
    const dx = target.x + target.width / 2 - (coin.x + coin.width / 2);
    const dy = target.y + target.height / 2 - (coin.y + coin.height / 2);
    setFlight({ dx, dy, scale: target.height / coin.height });
    haptic.tap();
    Animated.parallel([
      Animated.timing(leave, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(bg, { toValue: 0, duration: 520, delay: 120, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
      Animated.timing(fly, { toValue: 1, duration: FLY_MS, delay: 60, easing: Easing.linear, useNativeDriver: true }),
    ]).start(() => {
      onArrive();
      onEnd();
    });
  }, [exiting, hold, measureTarget, height, reduced, bg, leave, fly, onArrive, onEnd]);

  // keep the latest exit() for timers without re-running the intro effect
  const exitRef = useRef(exit);
  useEffect(() => {
    exitRef.current = exit;
  }, [exit]);

  useEffect(() => {
    // The coin launches up, flips twice in the air and lands at LAND ms.
    // Ripples, confetti and the success buzz all fire on the landing.
    const t0 = setTimeout(() => haptic.tap(), 40); // the "throw"
    const t1 = setTimeout(() => haptic.thud(), LAND); // weighty touchdown
    const t2 = setTimeout(() => haptic.success(), LAND + 110);
    const t3 = setTimeout(() => haptic.select(), LAND + 320); // sparkles

    const anim = Animated.parallel([
      Animated.timing(bg, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(air, { toValue: 1, duration: LAND || 1, easing: Easing.linear, useNativeDriver: true }),
      Animated.sequence([Animated.delay(LAND), Animated.spring(land, { toValue: 1, useNativeDriver: true, friction: 4, tension: 160 })]),
      Animated.timing(ring, { toValue: 1, delay: LAND, duration: 950, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(burst, { toValue: 1, delay: LAND + 20, duration: DURATION, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(cannons, { toValue: 1, delay: LAND + 90, duration: DURATION, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(spark, { toValue: 1, delay: LAND, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(shine, { toValue: 1, delay: LAND + 260, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(text, { toValue: 1, delay: LAND + 120, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      // countdown line, then leave on its own
      Animated.timing(hold, { toValue: 1, delay: LAND + 400, duration: HOLD_MS, easing: Easing.linear, useNativeDriver: false }),
    ]);
    anim.start();
    const auto = setTimeout(() => exitRef.current(), LAND + 400 + HOLD_MS);
    return () => {
      clearTimeout(t0);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(auto);
      anim.stop();
    };
  }, [bg, air, land, shine, spark, burst, cannons, ring, text, hold, LAND]);

  const fade = leave.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  // Coin flight: x eases in-out, y eases in (gathers speed upward) → a gentle curved path.
  const flyStyle = flight
    ? {
        transform: [
          { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [0, flight.dx], easing: Easing.inOut(Easing.cubic) }) },
          { translateY: fly.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 18, flight.dy], easing: Easing.inOut(Easing.quad) }) },
          { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'], easing: Easing.inOut(Easing.cubic) }) },
          { scale: fly.interpolate({ inputRange: [0, 0.2, 1], outputRange: [1, 1.08, flight.scale], easing: Easing.inOut(Easing.cubic) }) },
        ],
        opacity: fly.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
      }
    : null;

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 100 }]} pointerEvents={exiting ? 'none' : 'auto'}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { opacity: bg }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={exit} accessibilityLabel={title} />
      </Animated.View>

      {!reduced && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]} pointerEvents="none">
          <View style={[styles.cannon, { left: -12 }]}>
            <Confetti pieces={pieces.filter((p) => p.origin === 'left')} t={cannons} />
          </View>
          <View style={[styles.cannon, { right: -12 }]}>
            <Confetti pieces={pieces.filter((p) => p.origin === 'right')} t={cannons} />
          </View>
        </Animated.View>
      )}

      <View style={styles.center} pointerEvents="none">
        <View style={styles.badgeWrap}>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
            {/* soft ground shadow: small while the coin is up in the air, full when it lands */}
            {!reduced && (
              <Animated.View
                style={[
                  styles.ground,
                  {
                    opacity: air.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0.25, 0.08, 0.35] }),
                    transform: [{ scaleX: air.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0.7, 0.35, 1] }) }],
                  },
                ]}>
                <SoftGlow width={BADGE * 0.76} height={26} color="#143C23" opacity={1} />
              </Animated.View>
            )}
            {/* ripple rings */}
            {!reduced &&
              [0, 1, 2].map((k) => (
                <Animated.View
                  key={k}
                  style={[
                    styles.ring,
                    {
                      opacity: ring.interpolate({ inputRange: [0, 0.08 + k * 0.12, 1], outputRange: [0, 0.55 - k * 0.12, 0] }),
                      transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.9 + k * 0.55] }) }],
                    },
                  ]}
                />
              ))}
            {/* centre burst — anchored at the coin centre, behind it */}
            {!reduced && (
              <View style={styles.burstOrigin}>
                <Confetti pieces={pieces.filter((p) => p.origin === 'center')} t={burst} />
              </View>
            )}
            {/* sparkles that pop out on touchdown */}
            {!reduced &&
              SPARKS.map((sp, i) => (
                <Animated.View
                  key={i}
                  style={[
                    styles.spark,
                    {
                      width: sp.size,
                      height: sp.size,
                      backgroundColor: sp.color,
                      opacity: spark.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] }),
                      transform: [
                        { translateX: spark.interpolate({ inputRange: [0, 1], outputRange: [Math.cos(sp.a) * 60, Math.cos(sp.a) * sp.r] }) },
                        { translateY: spark.interpolate({ inputRange: [0, 1], outputRange: [Math.sin(sp.a) * 60, Math.sin(sp.a) * sp.r] }) },
                        { rotate: '45deg' },
                        { scale: spark.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1.2, 0.4] }) },
                      ],
                    },
                  ]}
                />
              ))}
          </Animated.View>

          {/* the coin (measured for the flight to the pill) */}
          <Animated.View ref={coinRef} style={[styles.coinWrap, flyStyle]}>
            <Coin size={BADGE} air={air} land={land} shine={shine} />
          </Animated.View>
        </View>

        {/* copy */}
        <Animated.View
          style={{
            alignItems: 'center',
            opacity: Animated.multiply(text, fade),
            transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
          }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.sub}>{subtitle}</Text>
          {progress ? (
            <View style={styles.progress}>
              <ReadTicks status="read" color={Colors.glowGreen} readColor={Colors.glowGreen} size={18} />
              <Text style={styles.progressText}>{progress}</Text>
            </View>
          ) : null}
        </Animated.View>
      </View>

      {/* "tap to continue" + a thin line that fills over the 5s hold */}
      <Animated.View style={[styles.holdWrap, { opacity: Animated.multiply(text, fade) }]} pointerEvents="none">
        <Text style={styles.holdText}>{continueLabel}</Text>
        <View style={styles.holdTrack}>
          <Animated.View style={[styles.holdFill, { width: hold.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
        </View>
      </Animated.View>
    </View>
  );
}

const BADGE = 132;

/** ✦ sparkles around the coin: angle, travel radius, size, colour */
const SPARKS = Array.from({ length: 10 }, (_, i) => ({
  a: (i / 10) * Math.PI * 2 + (i % 2 ? 0.2 : 0),
  r: i % 2 ? 98 : 118,
  size: i % 3 === 0 ? 10 : 7,
  color: ['#FFD25C', '#FFFFFF', '#3DDC84', '#BCD3F6'][i % 4],
}));

const styles = StyleSheet.create({
  wrap: { backgroundColor: 'rgba(246,248,251,0.92)', backdropFilter: 'blur(14px)' } as object,
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Space.xl },
  ring: {
    position: 'absolute',
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    borderWidth: 2,
    borderColor: '#3DDC84',
    top: 0,
    left: 0,
  },
  badgeWrap: { width: BADGE, height: BADGE },
  spark: { position: 'absolute', left: BADGE / 2 - 5, top: BADGE / 2 - 5, borderRadius: 2 },
  ground: {
    position: 'absolute',
    left: BADGE * 0.12,
    right: BADGE * 0.12,
    bottom: -20,
    height: 26,
  },
  cannon: { position: 'absolute', bottom: -28, width: 0, height: 0 },
  burstOrigin: { position: 'absolute', top: BADGE / 2, left: BADGE / 2, width: 0, height: 0 },
  title: { ...Type.display, fontSize: nf(38), color: Colors.ink },
  sub: { ...Type.body, color: Colors.inkSoft, marginTop: 2 },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Space.lg,
    paddingHorizontal: Space.lg,
    height: 36,
    borderRadius: Radius.pill,
    backgroundColor: Colors.night,
  },
  progressText: { fontFamily: Font.semibold, fontSize: nf(14), color: Colors.white },
  holdWrap: { position: 'absolute', left: 0, right: 0, bottom: 56, alignItems: 'center', gap: 10 },
  holdText: { ...Type.caption, color: Colors.inkFaint },
  holdTrack: { width: 120, height: 3, borderRadius: 2, backgroundColor: 'rgba(18,26,40,0.08)', overflow: 'hidden' },
  holdFill: { height: '100%', borderRadius: 2, backgroundColor: Colors.green.fg },
  coinWrap: { width: BADGE, height: BADGE },
});
