import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Radius, sz, Type, type Tint } from '@/constants/theme';

import { Icon } from './icon';
import type { IconName } from './status';

/**
 * Status label: the icon carries the status colour, the word stays dark. No tinted pill —
 * colour is kept to one small mark (iOS-utility style). `size="lg"` for the main status on a room.
 */
export function Tag({
  label,
  icon,
  tint = Colors.slate,
  size = 'md',
  style,
  loop,
  playOnMount,
  chip,
  progress,
}: {
  label: string;
  icon?: IconName;
  tint?: Tint;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  /** Keep the icon moving (live states). */
  loop?: boolean;
  playOnMount?: boolean;
  /** White pill with the word in the status colour — for sitting on a pastel card. */
  chip?: boolean;
  /** 0..1 — the chip's own background fills from the left in the status colour (e.g. checklist progress). */
  progress?: number;
}) {
  const s = SIZES[size];
  return (
    <View
      style={[
        styles.tag,
        { height: s.h, gap: s.gap },
        chip && { backgroundColor: Colors.white, paddingHorizontal: s.px, borderRadius: Radius.md },
        progress !== undefined && { overflow: 'hidden' },
        style,
      ]}>
      {progress !== undefined && (
        <View
          pointerEvents="none"
          style={[styles.fill, { backgroundColor: tint.border, width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` }]}
        />
      )}
      {icon && <Icon name={icon} size={s.icon} color={tint.fg} loop={loop} playOnMount={playOnMount} />}
      {/* long words ("Do not disturb") shrink a little to fit the pill, then ellipsize — never spill out */}
      <Text style={[s.text, { color: chip ? tint.fg : Colors.ink, flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
        {label}
      </Text>
    </View>
  );
}

const SIZES = {
  sm: { h: 28, px: 10, gap: 4, icon: 15, text: { ...Type.caption } },
  md: { h: 34, px: 12, gap: sz(6), icon: 18, text: { ...Type.callout, fontFamily: 'Inter_600SemiBold' } },
  lg: { h: 44, px: 16, gap: sz(8), icon: 22, text: { ...Type.bodyStrong } },
};

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
});
