import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { Font, hexA, nf } from '@/constants/theme';
import type { Hotel } from '@/data/types';

/**
 * Hotel mark. Uses `logoUrl` when the backend provides one; until then a soft
 * gradient squircle in the hotel's brand colour with its initial.
 */
export function HotelLogo({ hotel, size = 56, round = false }: { hotel: Hotel; size?: number; /** circle — use inside pills */ round?: boolean }) {
  const radius = round ? size / 2 : size * 0.3;
  if (hotel.logoUrl) {
    return <Image source={{ uri: hotel.logoUrl }} style={{ width: size, height: size, borderRadius: radius }} contentFit="contain" />;
  }
  return (
    <LinearGradient
      colors={[hexA(hotel.brandColor, 0.72), hotel.brandColor]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.tile, { width: size, height: size, borderRadius: radius }]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' }]} />
      <Text style={[styles.mono, { fontSize: nf(size * 0.44) }]}>{hotel.monogram}</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  mono: { color: '#fff', fontFamily: Font.semibold, letterSpacing: -0.5 },
});
