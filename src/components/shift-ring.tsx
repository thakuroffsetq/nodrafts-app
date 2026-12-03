import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Colors, Font, fz, hexA, sz } from '@/constants/theme';

import { Icon } from './icon';

const SIZE = sz(72);
const STROKE = 6;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

/** 90 → "1h 30m", 120 → "2h", 45 → "45m" (same letters in English and Spanish) */
export const fmtShort = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
};

/**
 * The shift's progress as a ring on the plum Today card.
 *  - during the shift: a green arc that fills, with the time left inside
 *  - before it starts: an empty ring with the time to go
 *  - when the day is done: a full ring with a ✓
 */
export function ShiftRing({ frac, time, caption, done = false }: { frac: number; time?: string; caption?: string; done?: boolean }) {
  const f = done ? 1 : Math.min(1, Math.max(0, frac));
  return (
    <View style={styles.wrap}>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={hexA(Colors.white, 0.16)} strokeWidth={STROKE} fill="none" />
        {f > 0 && (
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            stroke={Colors.glowGreen}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${C * f} ${C}`}
            fill="none"
            rotation={-90}
            origin={`${SIZE / 2}, ${SIZE / 2}`}
          />
        )}
      </Svg>
      {done ? (
        <Icon name="check" size={sz(26)} color={Colors.glowGreen} strokeWidth={3.2} playOnMount />
      ) : (
        <>
          {/* longer times ("3h 55m") step down so they always fit inside the ring */}
          <Text style={[styles.time, { fontSize: fz((time ?? '').length <= 3 ? 17 : (time ?? '').length <= 5 ? 14 : 12) }]} numberOfLines={1}>
            {time}
          </Text>
          {caption ? (
            <Text style={styles.caption} numberOfLines={1}>
              {caption}
            </Text>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  time: { fontFamily: Font.bold, color: Colors.white, fontVariant: ['tabular-nums'] },
  caption: { fontFamily: Font.medium, fontSize: fz(10), color: hexA(Colors.white, 0.65), marginTop: -1 },
});
