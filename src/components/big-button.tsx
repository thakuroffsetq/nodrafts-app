import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, glow, nf, shadowSm, sz, TOUCH } from '@/constants/theme';
import { haptic } from '@/services/haptics';

import { Icon } from './icon';
import { usePlay } from './use-play';
import { PressableScale } from './pressable-scale';
import type { IconName } from './status';

type Variant = 'primary' | 'success' | 'danger' | 'secondary' | 'ghost';

/** gradient stops + glow colour per variant */
const FILLED: Record<'primary' | 'success' | 'danger', { colors: [string, string]; glow: string }> = {
  primary: { colors: ['#6A2C72', Colors.plum], glow: Colors.plum },
  success: { colors: ['#2FB36A', '#16854B'], glow: '#1FA35C' },
  danger: { colors: ['#E0566F', '#C23452'], glow: '#C23452' },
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
 * The one main action on a screen. Filled variants use a soft gradient,
 * a top highlight and a coloured glow — clearly "the button to press".
 */
export function BigButton({ label, icon, trailingIcon, onPress, variant = 'primary', size = 'lg', loading, disabled, style }: Props) {
  const height = size === 'xl' ? 76 : size === 'lg' ? 62 : TOUCH;
  const radius = height / 2;
  const font = size === 'xl' ? 22 : size === 'lg' ? 19 : 17;
  const iconSize = size === 'xl' ? 28 : 24;
  const [taps, tap] = usePlay();
  const filled = variant === 'primary' || variant === 'success' || variant === 'danger';
  const fg = filled ? Colors.white : Colors.plum;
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
        style={[{ height, borderRadius: radius }, glow(f.glow, 0.32), style]}>
        <LinearGradient colors={f.colors} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[styles.fill, { borderRadius: radius }]}>
          {/* glossy top highlight */}
          <LinearGradient
            colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']}
            style={[styles.highlight, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]}
            pointerEvents="none"
          />
          <View style={[styles.innerRing, { borderRadius: radius }]} pointerEvents="none" />
          {content}
        </LinearGradient>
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
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: '55%' },
  innerRing: { ...StyleSheet.absoluteFill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: sz(10) },
  label: { fontFamily: 'Inter_600SemiBold', letterSpacing: -0.2 },
  secondary: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.hairline },
  ghost: { backgroundColor: 'transparent' },
});
