import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Colors, Font, nf, sz } from '@/constants/theme';

/**
 * noDrafts "!D" mark (from the brand favicon.svg) + wordmark. Vector, so it's crisp at any size
 * and takes any colour. `size` = the mark's height.
 */
export const MARK =
  'M 424.31 375.46 C414.67,376.73 399.67,377.00 340.04,376.98 C271.61,376.96 267.27,376.85 263.42,375.10 C262.15,374.52 261.09,374.26 260.21,373.71 C255.97,371.04 255.97,361.62 256.01,277.08 C256.01,270.18 256.01,262.78 256.01,254.85 C256.03,168.47 256.31,142.96 257.26,141.10 C257.94,139.77 259.77,137.75 261.32,136.60 C264.14,134.51 264.50,134.50 343.32,134.50 C414.20,134.50 423.46,134.68 431.64,136.23 C460.73,141.74 483.37,154.28 501.32,174.83 C521.23,197.62 531.22,223.91 531.42,254.00 C531.52,268.80 530.75,275.27 527.43,287.92 C514.96,335.41 475.71,368.72 424.31,375.46 ZM 322.25 311.85 C323.22,312.83 334.08,313.04 371.50,312.80 L 419.50 312.50 L 428.17 309.40 C453.41,300.36 468.72,277.17 466.68,251.07 C464.80,227.12 449.24,208.24 425.20,200.74 C418.89,198.77 415.73,198.63 371.20,198.25 C335.37,197.94 323.54,198.14 322.45,199.05 C321.22,200.07 321.00,208.52 321.00,255.42 C321.00,298.23 321.28,310.88 322.25,311.85 ZM 216.76 213.25 L 216.50 292.50 L 152.00 293.03 L 152.00 134.00 L 217.01 134.00 ZM 217.00 314.00 L 217.00 377.00 L 152.00 377.00 L 152.00 314.00 Z';
// tight bounds of the path (x 152→531.5, y 134→377)
export const VB = { x: 152, y: 134, w: 379.5, h: 243 };

export function Logo({ size = 28, color = Colors.white, wordmark = true }: { size?: number; color?: string; wordmark?: boolean }) {
  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel="noDrafts">
      <Svg width={(size * VB.w) / VB.h} height={size} viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}>
        <Path d={MARK} fill={color} />
      </Svg>
      {wordmark && <Text style={[styles.word, { fontSize: nf(size * 0.95), color }]}>noDrafts</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: sz(10) },
  word: { fontFamily: Font.bold, letterSpacing: -0.8 },
});
