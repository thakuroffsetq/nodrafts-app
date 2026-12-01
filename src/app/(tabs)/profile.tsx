import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Switch, Text, View } from 'react-native';

import { BigButton } from '@/components/big-button';
import { Card, SectionLabel } from '@/components/card';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { HotelSwitchSheet } from '@/components/hotel-switch-sheet';
import { HotelLogo } from '@/components/hotel-logo';
import { Icon } from '@/components/icon';
import { LanguageSwitch } from '@/components/language-switch';
import { PressableScale } from '@/components/pressable-scale';
import { usePlay } from '@/components/use-play';
import { ScreenHeader } from '@/components/screen-header';
import { StickyBar, stickyScroll } from '@/components/sticky-bar';
import type { IconName } from '@/components/status';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Tag } from '@/components/tag';
import { BlurHost, BlurTarget } from '@/components/blur-target';
import { Colors, Font, fz, MaxWidth, Radius, shadow, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { getBiometricKind, type BiometricKind } from '@/services/biometrics';
import { haptic } from '@/services/haptics';
import { useApp } from '@/state/app-context';
import { useFitScroll } from '@/hooks/use-fit-scroll';

export default function ProfileScreen() {
  const fit = useFitScroll();
  const { t } = useI18n();
  const { user, hotel, hotels, biometricEnabled, setBiometricEnabled, logout } = useApp();
  const [bioKind, setBioKind] = useState<BiometricKind>('none');
  const [hotelSheet, setHotelSheet] = useState(false);
  const [logoutAsk, setLogoutAsk] = useState(false);
  const [scrollY] = useState(() => new Animated.Value(0));

  useEffect(() => {
    getBiometricKind().then(setBioKind);
  }, []);

  if (!user) return null;
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const confirmLogout = () => {
    haptic.warning();
    setLogoutAsk(true);
  };

  return (
    <BlurHost>
      <View style={styles.root}>
        <BlurTarget style={{ flex: 1 }}>
          <Animated.ScrollView
            {...fit.props}
            showsVerticalScrollIndicator={false}
            onScroll={stickyScroll(scrollY)}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}>
            <ScreenHeader title={t('profile.title')} />

            <View style={styles.body}>
              {/* Identity */}
              <Card style={styles.me}>
                <LinearGradient colors={['#6A2C72', Colors.plum]} style={styles.avatar}>
                  <Text style={styles.avatarText}>{initials}</Text>
                </LinearGradient>
                <View style={{ flex: 1, gap: sz(6) }}>
                  <Text style={styles.name} numberOfLines={1}>
                    {user.name}
                  </Text>
                  <Tag size="sm" icon="broom" label={t(`role.${user.role}`)} tint={Colors.violet} />
                </View>
              </Card>

              <View>
                <SectionLabel>{t('profile.language')}</SectionLabel>
                <LanguageSwitch tall />
              </View>

              {hotel && (
                <View>
                  <SectionLabel>{t('profile.hotel')}</SectionLabel>
                  <Card>
                    <View style={styles.hotelRow}>
                      <HotelLogo hotel={hotel} size={sz(52)} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.hotelName}>{hotel.name}</Text>
                        <Text style={styles.muted}>{hotel.city}</Text>
                      </View>
                    </View>
                    {hotels.length > 1 && (
                      <BigButton
                        label={t('hotel.switch')}
                        icon="swap-horizontal"
                        variant="secondary"
                        size="md"
                        onPress={() => setHotelSheet(true)}
                        style={{ marginTop: Space.lg }}
                      />
                    )}
                  </Card>
                </View>
              )}

              <View style={[styles.list, shadow]}>
                <View style={[styles.listRow, styles.divider]}>
                  <RowIcon icon={bioKind === 'face' ? 'face-recognition' : 'fingerprint'} />
                  <Text style={[styles.rowTitle, { flex: 1 }]}>
                    {bioKind === 'none' ? t('profile.unlockNone') : t(bioKind === 'face' ? 'profile.unlock' : 'profile.unlockFp')}
                  </Text>
                  {bioKind !== 'none' && (
                    <Switch
                      value={biometricEnabled}
                      onValueChange={(on) => {
                        haptic.select();
                        setBiometricEnabled(on);
                      }}
                      trackColor={{ true: Colors.plum, false: '#DAD8DF' }}
                      thumbColor={Colors.white}
                    />
                  )}
                </View>
                <LinkRow icon="lifebuoy" label={t('profile.support')} />
                <LinkRow icon="shield-check-outline" label={t('profile.privacy')} />
                <LinkRow icon="file-document-outline" label={t('profile.terms')} last />
              </View>

              <BigButton label={t('profile.logout')} icon="logout" variant="danger" onPress={confirmLogout} />
              <Text style={styles.version}>noDrafts · v1.0.0 · {user.email}</Text>
            </View>
          </Animated.ScrollView>
        </BlurTarget>
        <StickyBar scrollY={scrollY} threshold={56} title={t('profile.title')} />
        <HotelSwitchSheet visible={hotelSheet} onClose={() => setHotelSheet(false)} />
        <ConfirmSheet
          visible={logoutAsk}
          onClose={() => setLogoutAsk(false)}
          icon="logout"
          tint={Colors.rose}
          title={t('profile.logoutAsk')}
          confirm={{ label: t('profile.logout'), icon: 'logout', variant: 'danger', onPress: logout }}
        />
      </View>
    </BlurHost>
  );
}

function RowIcon({ icon, play }: { icon: IconName; play?: unknown }) {
  return (
    <View style={styles.rowIcon}>
      <Icon name={icon} size={sz(22)} color={Colors.plum} play={play} />
    </View>
  );
}

function LinkRow({ icon, label, last }: { icon: IconName; label: string; last?: boolean }) {
  const [taps, tap] = usePlay();
  return (
    <PressableScale onPressIn={tap} style={[styles.listRow, !last && styles.divider]} accessibilityRole="link">
      <RowIcon icon={icon} play={taps} />
      <Text style={[styles.rowTitle, { flex: 1 }]}>{label}</Text>
      <Icon name="chevron-right" size={sz(22)} color={Colors.inkFaint} play={taps} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  body: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center', paddingHorizontal: Space.lg, gap: Space.lg },
  me: { flexDirection: 'row', alignItems: 'center', gap: Space.lg },
  avatar: { width: sz(68), height: sz(68), borderRadius: sz(34), alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: Font.semibold, fontSize: fz(24), color: Colors.white },
  name: { ...Type.headline, fontSize: fz(22), color: Colors.ink },
  hotelRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  hotelName: { ...Type.bodyStrong, color: Colors.ink },
  muted: { ...Type.callout, color: Colors.inkSoft },
  list: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: sz(68), paddingVertical: Space.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  rowIcon: { width: sz(40), height: sz(40), borderRadius: sz(12), backgroundColor: Colors.plumSoft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { ...Type.bodyStrong, fontFamily: Font.medium, color: Colors.ink },
  version: { ...Type.caption, color: Colors.inkFaint, textAlign: 'center' },
});
