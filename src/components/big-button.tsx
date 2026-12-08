import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Font, nf, Radius, shadowSm, sz, TOUCH } from '@/constants/theme';
import { haptic } from '@/services/haptics';

import { Icon } from './icon';
import { usePlay } from './use-play';
import { PressableScale } from './pressable-scale';
import type { IconName } from './status';

type Variant = 'primary' | 'success' | 'danger' | 'secondary' | 'ghost';

/** solid fill per variant (no gradient, no glow): brand blue for the main action (Start, Done), red only to confirm something destructive. See docs/THEME.md. */
const FILLED: Record<'primary' | 'success' | 'danger', string> = {
  primary: Colors.accent,
  success: Colors.green.fg,
  danger: Colors.rose.fg,
};

interface Props {
  label: string;
  icon?: IconName;
  trailingIcon?: IconName;
  onPress?: () => void;
  variant?: Variant;
  size?: 'md' | 'lg' | 'xl';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * The one main action on a screen: a solid brand-blue button (red only for destructive confirms). No gradient or glow.
 */
export function BigButton({ label, icon, trailingIcon, onPress, variant = 'primary', size = 'lg', loading, disabled, style }: Props) {
  const height = size === 'xl' ? sz(76) : size === 'lg' ? sz(62) : TOUCH; // same scale as the side buttons beside it (Problem? / DND)
  const radius = Radius.lg;
  const font = size === 'xl' ? 22 : size === 'lg' ? 19 : 17;
  const iconSize = size === 'xl' ? 28 : 24;
  const [taps, tap] = usePlay();
  const filled = variant === 'primary' || variant === 'success' || variant === 'danger';
  const fg = filled ? Colors.white : Colors.accent;
  // Main (filled) actions get a firmer tap than secondary ones.
  const handlePress = () => {
    if (filled) haptic.press();
    else haptic.tap();
    onPress?.();
  };

  const content = loading ? (
    <ActivityIndicator color={fg} />
  ) : (
    <View style={styles.row}>
      {icon && <Icon name={icon} size={iconSize} color={fg} strokeWidth={2.4} play={taps} />}
      <Text style={[styles.label, { color: fg, fontSize: nf(font) }]} numberOfLines={1}>
        {label}
      </Text>
      {trailingIcon && <Icon name={trailingIcon} size={iconSize} color={fg} strokeWidth={2.4} play={taps} />}
    </View>
  );

  if (filled) {
    const f = FILLED[variant];
    return (
      <PressableScale
        feedback={false}
        onPress={handlePress}
        onPressIn={tap}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[{ height, borderRadius: radius }, style]}>
        <View style={[styles.fill, { borderRadius: radius, backgroundColor: f }]}>{content}</View>
      </PressableScale>
    );
  }

  return (
    <PressableScale
      feedback={false}
      onPress={handlePress}
      onPressIn={tap}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.plain, { height, borderRadius: radius }, variant === 'secondary' ? [styles.secondary, shadowSm] : styles.ghost, style]}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: sz(24), overflow: 'hidden' },
  // Not `flex: 1`: on native that makes the button count as 0 tall when its parent sizes to content
  // (a sheet), so the last button hung off the bottom of the screen. The fixed height is enough.
  plain: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', paddingHorizontal: sz(24), overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: sz(10) },
  label: { fontFamily: Font.semibold },
  secondary: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.hairline },
  ghost: { backgroundColor: 'transparent' },
});
