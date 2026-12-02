import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, hexA, Radius, shadowSm, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { haptic } from '@/services/haptics';
import { findNearestHotel } from '@/services/location';
import { useApp } from '@/state/app-context';

import { BigButton } from './big-button';
import { HotelLogo } from './hotel-logo';
import { Icon } from './icon';
import { Appear } from './motion';
import { PressableScale } from './pressable-scale';
import { Tag } from './tag';

type LocateState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'denied' } | { kind: 'error' } | { kind: 'nearest'; hotelId: string; km: number };

/**
 * Hotel cards + "Find my hotel". Used full-screen after login and in the
 * Rooms-screen sheet. Calls `onPicked` after the hotel is selected.
 */
export function HotelPickerList({ onPicked }: { onPicked: () => void }) {
  const { t } = useI18n();
  const { hotels, hotel: current, selectHotel } = useApp();
  const [locate, setLocate] = useState<LocateState>({ kind: 'idle' });
  const [pickTaps, setPickTaps] = useState<Record<string, number>>({});

  const pick = (id: string, byLocation = false) => {
    haptic.success();
    selectHotel(id, byLocation);
    onPicked();
  };

  const findMe = async () => {
    setLocate({ kind: 'busy' });
    const res = await findNearestHotel(hotels, true);
    if (res.status === 'denied') return setLocate({ kind: 'denied' });
    if (res.status === 'error') return setLocate({ kind: 'error' });
    if (res.onSite) return pick(res.hotel.id, true);
    setLocate({ kind: 'nearest', hotelId: res.hotel.id, km: res.distanceKm });
  };

  return (
    <View style={{ gap: Space.sm }}>
      {hotels.map((h, n) => {
        const selected = current?.id === h.id;
        const nearest = locate.kind === 'nearest' && locate.hotelId === h.id;
        return (
          <Appear key={h.id} delay={60 + n * 50}>
            <PressableScale
              feedback={false}
              onPressIn={() => setPickTaps((p) => ({ ...p, [h.id]: (p[h.id] ?? 0) + 1 }))}
              onPress={() => pick(h.id)}
              accessibilityRole="button"
              accessibilityLabel={h.name}
              accessibilityState={{ selected }}
              style={[styles.card, shadowSm, (selected || nearest) && styles.cardActive]}>
              <LinearGradient
                colors={[hexA(h.brandColor, 0.08), hexA(h.brandColor, 0)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <HotelLogo hotel={h} size={sz(48)} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.name} numberOfLines={1}>
                  {h.name}
                </Text>
                <Text style={styles.city}>{h.city}</Text>
                {nearest && locate.kind === 'nearest' ? (
                  <Tag
                    size="sm"
                    icon="map-marker-radius-outline"
                    tint={Colors.violet}
                    label={t('hotel.nearest', { km: locate.km < 10 ? locate.km.toFixed(1) : Math.round(locate.km) })}
                    style={{ marginTop: 4 }}
                  />
                ) : null}
              </View>
              <View style={[styles.go, selected && styles.goActive]}>
                <Icon
                  name={selected ? 'check' : 'chevron-right'}
                  size={sz(18)}
                  strokeWidth={2.4}
                  color={selected ? Colors.white : Colors.inkSoft}
                  play={pickTaps[h.id]}
                />
              </View>
            </PressableScale>
          </Appear>
        );
      })}

      <BigButton
        label={locate.kind === 'busy' ? t('hotel.locating') : t('hotel.locate')}
        icon="crosshairs-gps"
        variant="secondary"
        size="md"
        loading={locate.kind === 'busy'}
        onPress={findMe}
        style={{ marginTop: Space.sm }}
      />
      {(locate.kind === 'denied' || locate.kind === 'error') && (
        <Appear from="down" distance={6}>
          <Tag
            icon="map-marker-off-outline"
            tint={Colors.slate}
            label={t(locate.kind === 'denied' ? 'hotel.denied' : 'hotel.error')}
            style={{ alignSelf: 'center' }}
          />
        </Appear>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.md,
    paddingHorizontal: Space.md,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  cardActive: { borderColor: Colors.plumLine },
  name: { ...Type.bodyStrong, color: Colors.ink },
  city: { ...Type.caption, color: Colors.inkSoft },
  go: {
    width: sz(32),
    height: sz(32),
    borderRadius: Radius.md,
    backgroundColor: Colors.cardAlt,
    borderWidth: 1,
    borderColor: Colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goActive: { backgroundColor: Colors.plum, borderColor: Colors.plum },
});
