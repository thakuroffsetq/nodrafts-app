import { useId } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

/**
 * A soft glow (or soft shadow): a radial gradient that fades to nothing at the edge.
 * Replaces `filter: blur()` on a coloured circle — that works on Android and web but not on iPhone,
 * where it rendered as a hard disc. This looks the same everywhere.
 */
export function SoftGlow({
  width,
  height = width,
  color,
  opacity = 0.35,
  style,
}: {
  width: number;
  height?: number;
  color: string;
  /** strength at the centre */
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Svg width={width} height={height} style={[{ pointerEvents: 'none' }, style]}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%" fx="50%" fy="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="0.45" stopColor={color} stopOpacity={opacity * 0.6} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} fill={`url(#${id})`} />
    </Svg>
  );
}
