/**
 * Small motion toolkit. Everything is short (≤ 400ms), eased, and switched off
 * when the phone's "Reduce motion" setting is on.
 */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduced)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub?.remove();
  }, []);
  return reduced;
}

type From = 'up' | 'down' | 'left' | 'right' | 'scale' | 'fade';

/** Fades + slides its children in on mount. Re-key it to replay (e.g. key={status}). */
export function Appear({
  children,
  from = 'up',
  delay = 0,
  distance = 10,
  duration = 320,
  style,
}: {
  children: ReactNode;
  from?: From;
  delay?: number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) {
      v.setValue(1);
      return;
    }
    const a = Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, delay, duration, reduced]);

  const d = distance;
  const transform =
    from === 'up'
      ? [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [d, 0] }) }]
      : from === 'down'
        ? [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-d, 0] }) }]
        : from === 'left'
          ? [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-d, 0] }) }]
          : from === 'right'
            ? [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [d, 0] }) }]
            : from === 'scale'
              ? [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }]
              : [];

  return <Animated.View style={[style, { opacity: v, transform }]}>{children}</Animated.View>;
}

/** Horizontal "no" shake for errors. Returns [animatedStyle, shake()]. */
export function useShake() {
  const [v] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  const shake = useCallback(() => {
    if (reduced) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }).start();
  }, [v, reduced]);
  const style = {
    transform: [{ translateX: v.interpolate({ inputRange: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 1], outputRange: [0, -8, 7, -5, 4, -2, 0] }) }],
  };
  return [style, shake] as const;
}
