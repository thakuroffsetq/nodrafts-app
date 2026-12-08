import { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { Colors, hexA, sz } from '@/constants/theme';
import { haptic } from '@/services/haptics';

import { Icon } from './icon';
import { useReducedMotion } from './motion';

const W = sz(66);
const H = sz(38);
const PAD = sz(3);
const THUMB = H - PAD * 2;
const TRAVEL = W - THUMB - PAD * 2;

/**
 * On/off toggle in the app's language — readable without words:
 * on  = accent (brand blue) pill, white ✓ on the left, thumb on the right
 * off = soft grey pill, grey ✕ on the right, thumb on the left
 * The thumb carries little grip lines, springs across and gives a selection tick.
 */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (on: boolean) => void; label: string }) {
  const reduced = useReducedMotion();
  const [x] = useState(() => new Animated.Value(value ? 1 : 0));
  const [press] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) x.setValue(value ? 1 : 0);
    else Animated.spring(x, { toValue: value ? 1 : 0, useNativeDriver: false, speed: 16, bounciness: 7 }).start();
  }, [value, x, reduced]);

  const squeeze = (to: number) => Animated.timing(press, { toValue: to, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();

  return (
    <Pressable
      onPress={() => {
        haptic.select();
        onChange(!value);
      }}
      onPressIn={() => squeeze(1)}
      onPressOut={() => squeeze(0)}
      hitSlop={10}
      role="switch"
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}>
      <Animated.View
        style={[
          styles.track,
          {
            backgroundColor: x.interpolate({ inputRange: [0, 1], outputRange: [Colors.trackSoft, Colors.accent] }),
            borderColor: x.interpolate({ inputRange: [0, 1], outputRange: [Colors.line, Colors.accentDeep] }),
          },
        ]}>
        {/* ✓ shows on the left when on, ✕ on the right when off */}
        <Animated.View style={[styles.mark, { left: PAD + sz(6), opacity: x }]}>
          <Icon name="check" size={sz(18)} color={Colors.white} strokeWidth={3.4} />
        </Animated.View>
        <Animated.View style={[styles.mark, { right: PAD + sz(6), opacity: x.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }]}>
          <Icon name="close" size={sz(16)} color={Colors.inkFaint} strokeWidth={3} />
        </Animated.View>

        <Animated.View
          style={[
            styles.thumb,
            {
              // a little wider while pressed, like iOS
              width: press.interpolate({ inputRange: [0, 1], outputRange: [THUMB, THUMB + sz(6)] }),
              transform: [
                {
                  translateX: Animated.add(
                    x.interpolate({ inputRange: [0, 1], outputRange: [0, TRAVEL] }),
                    Animated.multiply(press, x.interpolate({ inputRange: [0, 1], outputRange: [0, -sz(6)] }))
                  ),
                },
              ],
            },
          ]}>
          <View style={styles.grip}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={styles.gripLine} />
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: W, height: H, borderRadius: H / 2, borderWidth: 1, padding: PAD - 1, justifyContent: 'center' },
  mark: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  thumb: {
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: `0 1px 2px ${hexA(Colors.shade, 0.12)}, 0 3px 8px ${hexA(Colors.shade, 0.1)}`,
  } as object,
  grip: { flexDirection: 'row', gap: sz(3) },
  gripLine: { width: 2, height: sz(11), borderRadius: 1, backgroundColor: Colors.grip },
});
