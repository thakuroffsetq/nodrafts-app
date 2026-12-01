import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptic } from '@/services/haptics';

import { Frosted } from './frosted';

/** Height of the strip under the header where the blur dissolves. */
export const STICKY_FADE = 26;

/**
 * A whole header block that stays fixed at the top while content scrolls under it.
 *
 * Optional collapse: pass `collapsible` (the top part, e.g. hotel + date + greeting) and
 * `pinned` (what must stay, e.g. progress + filters). On scroll the collapsible part slides
 * up and fades out while the pinned part rides up to the top — so content gets more room.
 * A soft haptic ticks the moment it fully pins / unpins.
 *
 * Report the full header height with `onHeight` and pad the scroll content by that much.
 */
export function StickyHeader({
  scrollY,
  onHeight,
  children,
  collapsible,
  pinned,
}: {
  scrollY: Animated.Value;
  onHeight: (h: number) => void;
  children?: ReactNode;
  collapsible?: ReactNode;
  pinned?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [h, setH] = useState(0);
  const [collapseH, setCollapseH] = useState(0);
  const bg = scrollY.interpolate({ inputRange: [0, 14], outputRange: [0, 1], extrapolate: 'clamp' });

  // collapse: header slides up by the collapsible part's height (status-bar safe area excluded)
  const travel = Math.max(0, collapseH - insets.top);
  const shift = travel ? scrollY.interpolate({ inputRange: [0, travel], outputRange: [0, -travel], extrapolate: 'clamp' }) : 0;
  const topFade = travel ? scrollY.interpolate({ inputRange: [0, travel * 0.7], outputRange: [1, 0], extrapolate: 'clamp' }) : 1;

  // soft tick the moment it pins / unpins (listener → no re-renders while scrolling)
  const pinnedRef = useRef(false);
  useEffect(() => {
    if (!travel) return;
    const id = scrollY.addListener(({ value }) => {
      const isPinned = value >= travel;
      if (isPinned !== pinnedRef.current) {
        pinnedRef.current = isPinned;
        haptic.soft();
      }
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, travel]);

  return (
    <>
      <Animated.View
        style={[styles.wrap, { transform: [{ translateY: shift }] }]}
        pointerEvents="box-none"
        onLayout={(e) => {
          const next = Math.round(e.nativeEvent.layout.height);
          if (next !== h) {
            setH(next);
            onHeight(next);
          }
        }}>
        <Frosted fade="bottom" fadePx={STICKY_FADE + 10} opacity={bg} style={StyleSheet.absoluteFill} />
        {collapsible !== undefined && (
          <Animated.View style={{ opacity: topFade }} onLayout={(e) => setCollapseH(Math.round(e.nativeEvent.layout.height))}>
            {collapsible}
          </Animated.View>
        )}
        {pinned}
        {children}
        <View style={{ height: STICKY_FADE }} pointerEvents="none" />
      </Animated.View>
      {/* phones: keep the status-bar area frosted once the header has slid up */}
      {travel > 0 && insets.top > 0 && <Frosted fade="bottom" fadePx={8} opacity={bg} style={[styles.statusBar, { height: insets.top + 8 }]} />}
    </>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 21 },
});
