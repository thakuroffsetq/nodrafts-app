import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { MessageStatus } from '@/data/types';

import { Colors } from '@/constants/theme';

import { useReducedMotion } from './motion';

// Two separate ticks with a clear gap (WhatsApp-style). The 2nd tick's short arm is
// tucked under the 1st, so both stay readable even at 11px tall.
const TICK_1 = 'M1.5 6.6 L4.9 10 L11.6 2.4';
const TICK_2 = 'M8.6 9.2 L9.4 10 L16.1 2.4';
const TICK_2_LEFT = 7.6; // where the 2nd tick starts (viewBox units)

/**
 * Message status ticks:
 *   sent       ✓   (grey)  — left my phone
 *   delivered  ✓✓  (grey)  — reached their phone
 *   read       ✓✓  (blue)  — they opened it
 * The second tick is revealed left → right when a message becomes delivered.
 * The reveal animates a plain View (not an SVG node) so it works the same on web and native.
 */
export function ReadTicks({ status, color, readColor = Colors.readTickOnDark, size = 18 }: { status: MessageStatus; color: string; readColor?: string; size?: number }) {
  const reduced = useReducedMotion();
  const double = status !== 'sent';
  const [draw] = useState(() => new Animated.Value(double ? 1 : 0));

  useEffect(() => {
    if (reduced) draw.setValue(double ? 1 : 0);
    else Animated.timing(draw, { toValue: double ? 1 : 0, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [double, draw, reduced]);

  const c = status === 'read' ? readColor : color;
  const h = (size * 12) / 18;
  const u = size / 18; // px per viewBox unit
  const revealW = (18 - TICK_2_LEFT) * u;

  return (
    <View style={{ width: size, height: h }} accessibilityLabel={status === 'read' ? 'Read' : status === 'delivered' ? 'Delivered' : 'Sent'}>
      <Svg width={size} height={h} viewBox="0 0 18 12">
        <Path d={TICK_1} stroke={c} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
      {/* second tick: revealed by a growing clip box */}
      <Animated.View
        style={{
          position: 'absolute',
          left: TICK_2_LEFT * u,
          top: 0,
          height: h,
          overflow: 'hidden',
          width: draw.interpolate({ inputRange: [0, 1], outputRange: [0, revealW] }),
          opacity: draw,
        }}>
        <Svg width={size} height={h} viewBox="0 0 18 12" style={{ marginLeft: -TICK_2_LEFT * u }}>
          <Path d={TICK_2} stroke={c} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}
