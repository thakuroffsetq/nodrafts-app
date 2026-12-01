/**
 * The "every room is done" moment, centre stage.
 *
 *   veil fades in → sparkles spring up in the middle of the screen (glow + shockwave ring)
 *   → confetti explodes from the centre (+ a smaller second pop) → "All done!" + cheer
 *   → after a beat, the sparkles fly down and shrink into their place in the
 *     "Nothing left to clean" empty state (`targetRef`), and the veil lifts.
 *
 * Runs in sync with the progress pill's own bloom at the top. Touch-transparent.
 */
import { useEffect, useState, type ComponentRef, type RefObject } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { Colors, fz, nf, Space, sz, Type } from '@/constants/theme';
import { haptic } from '@/services/haptics';

import { ConfettiBurst } from './confetti';
import { Illo } from './illo';
import { Logo } from './logo';
import { useReducedMotion } from './motion';

const BIG = sz(176);
/** size of the sparkles in the empty state (EmptyState's illo) */
const SMALL = sz(120);
const HOLD = 2100;
const FLY = 700;

export function AllDoneMoment({
  title,
  sub,
  targetRef,
  onDone,
}: {
  title: string;
  sub: string;
  /** where the sparkles land at the end (the empty state's picture); fades out in place if missing */
  targetRef: RefObject<ComponentRef<typeof View> | null>;
  onDone: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const cx = width / 2;
  const cy = height * 0.42;

  const [veil] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));
  const [text] = useState(() => new Animated.Value(0));
  const [fly] = useState(() => new Animated.Value(0));
  const [to, setTo] = useState({ dx: 0, dy: 0, s: SMALL / BIG, fade: false });
  const [second, setSecond] = useState(false);

  useEffect(() => {
    if (reduced) {
      onDone();
      return;
    }
    haptic.success();
    Animated.parallel([
      Animated.timing(veil, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, speed: 9, bounciness: 13, useNativeDriver: true }),
      Animated.timing(ring, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(text, { toValue: 1, duration: 420, delay: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    const pop2 = setTimeout(() => {
      setSecond(true);
      haptic.soft();
    }, 380);

    const land = setTimeout(() => {
      const go = (dx: number, dy: number, s: number, fade: boolean) => {
        setTo({ dx, dy, s, fade });
        Animated.parallel([
          Animated.timing(fly, { toValue: 1, duration: FLY, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
          Animated.timing(text, { toValue: 0, duration: 260, useNativeDriver: true }),
          Animated.timing(veil, { toValue: 0, duration: FLY, delay: 120, useNativeDriver: true }),
        ]).start(() => {
          haptic.soft();
          onDone();
        });
      };
      const target = targetRef.current;
      if (!target) return go(0, 0, 0.6, true);
      target.measureInWindow((x, y, w, h) => {
        if (!w || !h || y + h < 0 || y > height) return go(0, 0, 0.6, true);
        go(x + w / 2 - cx, y + h / 2 - cy, w / BIG, false);
      });
    }, HOLD);

    return () => {
      clearTimeout(pop2);
      clearTimeout(land);
    };
    // runs once per moment
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (reduced) return null;

  const scale = Animated.multiply(pop, fly.interpolate({ inputRange: [0, 1], outputRange: [1, to.s] }));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.veil, { opacity: veil }]} />

      {/* shockwave ring */}
      <Animated.View
        style={[
          styles.ring,
          {
            left: cx - BIG / 2,
            top: cy - BIG / 2,
            opacity: ring.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 2.6] }) }],
          },
        ]}
      />

      {/* confetti from the centre: a big burst, then a smaller second pop */}
      <ConfettiBurst x={cx} y={cy} count={110} radial duration={2600} />
      {second && <ConfettiBurst x={cx} y={cy} count={50} radial duration={2200} />}

      {/* the sparkles: spring up in the middle, then fly into the empty state */}
      <Animated.View
        style={{
          position: 'absolute',
          left: cx - BIG / 2,
          top: cy - BIG / 2,
          width: BIG,
          height: BIG,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: to.fade ? fly.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) : 1,
          transform: [
            { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [0, to.dx] }) },
            { translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [0, to.dy] }) },
            { scale },
            { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '0deg'] }) },
          ],
        }}>
        <Animated.View style={[styles.glow, { opacity: fly.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }) }]} />
        <Illo name="sparkles" size={BIG} tint={Colors.green} />
      </Animated.View>

      {/* the words */}
      <Animated.View
        style={[
          styles.words,
          {
            top: cy + BIG / 2 + Space.md,
            opacity: text,
            transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
          },
        ]}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.sub}>{sub}</Text>
        {/* the day is done — the one moment that's about the app, so it signs it */}
        <View style={styles.brand}>
          <Logo size={sz(16)} color={Colors.plum} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  veil: { backgroundColor: 'rgba(242,241,245,0.86)' },
  ring: { position: 'absolute', width: BIG, height: BIG, borderRadius: BIG / 2, borderWidth: 3, borderColor: Colors.glowGreen },
  glow: {
    position: 'absolute',
    width: BIG * 1.1,
    height: BIG * 1.1,
    borderRadius: BIG,
    backgroundColor: 'rgba(61,220,132,0.16)',
    boxShadow: '0 0 60px rgba(61,220,132,0.45)',
  } as object,
  brand: { marginTop: Space.md, opacity: 0.55 },
  words: { position: 'absolute', left: Space.xl, right: Space.xl, alignItems: 'center', gap: Space.xs },
  title: { ...Type.display, fontSize: nf(sz(40)), lineHeight: nf(sz(46)), color: Colors.ink, textAlign: 'center' },
  sub: { ...Type.body, fontSize: fz(18), color: Colors.inkSoft, textAlign: 'center' },
});
