import type { ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Font, fz, MaxWidth, Space, sz } from '@/constants/theme';

import { Frosted } from './frosted';

/** Height of the bar below the status bar / notch. */
export const STICKY_BAR_H = sz(56);
/** extra height below the bar where the blur fades out */
const FADE = 30;

/**
 * Fixed top bar (iOS "large title" pattern).
 * - At the top of the page it's see-through, so the page's big header shows normally.
 * - Once `scrollY` passes `threshold`, a frosted blur (dissolving downward, no line) fades in
 *   and the compact `title` slides into place.
 * `left` / `right` (e.g. the back button) are always visible and never scroll away.
 */
export function StickyBar({
  scrollY,
  threshold = 60,
  title,
  titleOutAt,
  bgAt,
  subtitle,
  left,
  right,
}: {
  scrollY: Animated.Value;
  threshold?: number;
  title?: string;
  /** Fade the compact title back out from this scroll position (e.g. to hand over to a pill). */
  titleOutAt?: number;
  /** Scroll position where the frosted background should be fully in (overrides `threshold` for the background). */
  bgAt?: number;
  subtitle?: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  // short ranges so the bar is either clearly off or clearly on — never stuck half-faded
  const bg = scrollY.interpolate({
    inputRange: bgAt !== undefined ? [bgAt - 24, bgAt] : [threshold * 0.72, threshold * 0.88],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const titleShow = scrollY.interpolate({ inputRange: [threshold * 0.8, threshold], outputRange: [0, 1], extrapolate: 'clamp' });
  const titleIn =
    titleOutAt !== undefined
      ? Animated.multiply(titleShow, scrollY.interpolate({ inputRange: [titleOutAt - 40, titleOutAt - 10], outputRange: [1, 0], extrapolate: 'clamp' }))
      : titleShow;

  return (
    <View style={[styles.wrap, { paddingTop: insets.top, height: insets.top + STICKY_BAR_H + FADE }]} pointerEvents="box-none">
      {/* frosted glass that dissolves downward — no divider line */}
      {/* opacity goes on the blur layer itself — fading a parent would switch the blur off */}
      <Frosted fade="bottom" opacity={bg} style={StyleSheet.absoluteFill} />
      <View style={[styles.inner, { height: STICKY_BAR_H }]} pointerEvents="box-none">
        <View style={styles.side}>{left}</View>
        <Animated.View
          style={[styles.center, { opacity: titleIn, transform: [{ translateY: titleIn.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}
          pointerEvents="none">
          {title ? (
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
          {subtitle}
        </Animated.View>
        <View style={[styles.side, { alignItems: 'flex-end' }]}>{right}</View>
      </View>
    </View>
  );
}

/** onScroll handler that feeds a StickyBar (native-driver, no re-renders). */
export const stickyScroll = (scrollY: Animated.Value) => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true });

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20 },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.lg,
    width: '100%',
    maxWidth: MaxWidth + Space.lg * 2,
    alignSelf: 'center',
    gap: Space.sm,
  },
  side: { minWidth: sz(44), flexShrink: 0 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: Space.sm },
  title: { fontFamily: Font.semibold, fontSize: fz(17), color: Colors.ink, flexShrink: 1 },
});
