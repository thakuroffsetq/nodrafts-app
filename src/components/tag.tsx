import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, hexA, Radius, sz, Type, type Tint } from '@/constants/theme';

import { Icon } from './icon';
import type { IconName } from './status';

/**
 * Soft tinted pill: tint background, hairline tint border, line icon, coloured label.
 * `size="lg"` is used for the main status on a room.
 */
export function Tag({
  label,
  icon,
  tint = Colors.slate,
  size = 'md',
  style,
  loop,
  playOnMount,
}: {
  label: string;
  icon?: IconName;
  tint?: Tint;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  /** Keep the icon moving (live states). */
  loop?: boolean;
  playOnMount?: boolean;
}) {
  const s = SIZES[size];
  return (
    <View
      style={[
        styles.tag,
        { backgroundColor: tint.bg, borderColor: tint.border, height: s.h, paddingHorizontal: s.px, gap: s.gap },
        { boxShadow: `0 1px 0 ${hexA('#FFFFFF', 0.8)} inset, 0 2px 6px ${hexA(tint.fg, 0.08)}` } as object,
        style,
      ]}>
      {icon && <Icon name={icon} size={s.icon} color={tint.fg} loop={loop} playOnMount={playOnMount} />}
      {/* long words ("Do not disturb") shrink a little to fit the pill, then ellipsize — never spill out */}
      <Text style={[s.text, { color: tint.fg, flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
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
  tag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderRadius: Radius.pill, borderWidth: 1, maxWidth: '100%' },
});
