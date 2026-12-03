/**
 * Skeleton loading placeholders with a synced shimmer.
 * Wrap a group in <Shimmer> so every block shares one light sweep; blocks outside
 * a <Shimmer> just render static. Reduce Motion → a gentle pulse is skipped (static).
 */
import { LinearGradient } from 'expo-linear-gradient';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, hexA, Radius, shadow, Space, sz } from '@/constants/theme';

import { useReducedMotion } from './motion';

const Ctx = createContext<Animated.Value | null>(null);

export function Shimmer({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [t, reduced]);
  return <Ctx.Provider value={reduced ? null : t}>{children}</Ctx.Provider>;
}

const BASE = Colors.track;

/** One grey placeholder block. */
export function Bone({ w = '100%', h = 14, r = 8, style }: { w?: DimensionValue; h?: number; r?: number; style?: StyleProp<ViewStyle> }) {
  const t = useContext(Ctx);
  return (
    <View style={[{ width: w, height: h, borderRadius: r, backgroundColor: BASE, overflow: 'hidden' }, style]}>
      {t && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { width: sz(180), transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-200, 520] }) }] }]}>
          <LinearGradient
            colors={[hexA(Colors.white, 0), hexA(Colors.white, 0.7), hexA(Colors.white, 0)]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
    </View>
  );
}

/* ── Ready-made skeletons shaped like the real screens ─────────────────────── */

/** Rooms grid: 2 columns of room cards. */
export function RoomsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Shimmer>
      <View style={styles.grid}>
        {Array.from({ length: count }, (_, i) => (
          <View key={i} style={[styles.roomCard, shadow]}>
            <View style={styles.rowBetween}>
              <View style={{ gap: sz(6) }}>
                <Bone w={sz(64)} h={sz(26)} />
                <Bone w={sz(44)} h={sz(10)} />
              </View>
              <Bone w={sz(48)} h={sz(48)} r={sz(14)} />
            </View>
            <Bone w={sz(92)} h={sz(30)} r={sz(15)} />
          </View>
        ))}
      </View>
    </Shimmer>
  );
}

/** A white card of list rows (avatar/icon + two lines). */
export function ListSkeleton({ rows = 5, avatar = 48, round = true }: { rows?: number; avatar?: number; round?: boolean }) {
  return (
    <Shimmer>
      <View style={[styles.listCard, shadow]}>
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} style={[styles.listRow, i < rows - 1 && styles.divider]}>
            <Bone w={avatar} h={avatar} r={round ? avatar / 2 : 14} />
            <View style={{ flex: 1, gap: sz(8) }}>
              <Bone w={`${55 + ((i * 13) % 30)}%`} h={sz(13)} />
              <Bone w={`${70 + ((i * 7) % 25)}%`} h={sz(11)} />
            </View>
          </View>
        ))}
      </View>
    </Shimmer>
  );
}

/** Chat bubbles alternating left/right. */
export function BubblesSkeleton() {
  const rows: { mine: boolean; w: number; h: number }[] = [
    { mine: false, w: 62, h: 40 },
    { mine: false, w: 44, h: 40 },
    { mine: true, w: 58, h: 58 },
    { mine: false, w: 70, h: 40 },
    { mine: true, w: 40, h: 40 },
    { mine: true, w: 66, h: 58 },
  ];
  return (
    <Shimmer>
      <View style={{ gap: sz(10), paddingTop: Space.sm }}>
        {rows.map((b, i) => (
          <View key={i} style={{ alignItems: b.mine ? 'flex-end' : 'flex-start' }}>
            <Bone w={`${b.w}%`} h={b.h} r={sz(18)} />
          </View>
        ))}
      </View>
    </Shimmer>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md, paddingHorizontal: Space.lg },
  roomCard: { width: '47%', flexGrow: 1, backgroundColor: Colors.card, borderRadius: Radius.lg, padding: Space.lg, gap: Space.lg },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  listCard: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: sz(76), paddingVertical: Space.md },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.hairline },
});
