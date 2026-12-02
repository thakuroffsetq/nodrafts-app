import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Font, hexA, nf } from '@/constants/theme';
import type { ChannelKind } from '@/data/types';

import { Icon } from './icon';

// muted, low-saturation tones: tells people apart without adding loud colour
const PALETTE = ['#5B6B82', '#61756A', '#7A6B5E', '#6B6584', '#5D7680', '#7A6571'];

/** Stable colour per name, so the same person always looks the same. */
export const colorFor = (name: string) => PALETTE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
export const initialsOf = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

/**
 * Avatar for a person, group or the assistant.
 * People: soft gradient in their colour with initials, optional green online dot.
 */
export function Avatar({ name, kind = 'direct', size = 52, online }: { name: string; kind?: ChannelKind; size?: number; online?: boolean }) {
  const r = size / 2;
  if (kind === 'assistant') {
    return (
      <View style={[styles.base, { width: size, height: size, borderRadius: r, backgroundColor: Colors.brand }]}>
        <Icon name="creation" size={size * 0.46} color={Colors.white} />
      </View>
    );
  }
  if (kind === 'channel') {
    return (
      <View
        style={[
          styles.base,
          { width: size, height: size, borderRadius: size * 0.32, backgroundColor: Colors.plumSoft, borderWidth: 1, borderColor: Colors.plumLine },
        ]}>
        <Icon name="pound" size={size * 0.42} color={Colors.plum} strokeWidth={2.3} />
      </View>
    );
  }
  const c = colorFor(name);
  return (
    <View style={{ width: size, height: size }}>
      <LinearGradient
        colors={[hexA(c, 0.16), hexA(c, 0.3)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.base, { width: size, height: size, borderRadius: r, borderWidth: 1, borderColor: hexA(c, 0.22) }]}>
        <Text style={[styles.initials, { color: c, fontSize: nf(size * 0.34) }]}>{initialsOf(name)}</Text>
      </LinearGradient>
      {online && (
        <View
          style={[styles.dot, { width: size * 0.28, height: size * 0.28, borderRadius: size * 0.14, borderWidth: Math.max(2, size * 0.05) }]}
          accessibilityLabel="Online"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { fontFamily: Font.semibold, letterSpacing: -0.3 },
  dot: { position: 'absolute', right: -1, bottom: -1, backgroundColor: '#2BC46B', borderColor: Colors.bg },
});
