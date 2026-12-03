import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Font, nf } from '@/constants/theme';
import type { Hotel } from '@/data/types';

/**
 * Hotel mark. Uses `logoUrl` when the backend provides one; until then a flat
 * rounded square in the hotel's brand colour with its initial.
 */
export function HotelLogo({ hotel, size = 56, round = false }: { hotel: Hotel; size?: number; /** circle — use inside pills */ round?: boolean }) {
  const radius = round ? size / 2 : size * 0.24;
  if (hotel.logoUrl) {
    return <Image source={{ uri: hotel.logoUrl }} style={{ width: size, height: size, borderRadius: radius }} contentFit="contain" />;
  }
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: radius, backgroundColor: hotel.brandColor }]}>
      <Text style={[styles.mono, { fontSize: nf(size * 0.44) }]}>{hotel.monogram}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  mono: { color: Colors.white, fontFamily: Font.semibold, letterSpacing: -0.5 },
});
