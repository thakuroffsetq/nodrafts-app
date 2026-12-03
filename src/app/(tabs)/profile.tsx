import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { BigButton } from '@/components/big-button';
import { Card, SectionLabel } from '@/components/card';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { HotelSwitchSheet } from '@/components/hotel-switch-sheet';
import { HotelLogo } from '@/components/hotel-logo';
import { Icon } from '@/components/icon';
import { LanguageSwitch } from '@/components/language-switch';
import { ThemeSwitch } from '@/components/theme-switch';
import { Logo } from '@/components/logo';
import { PressableScale } from '@/components/pressable-scale';
import { usePlay } from '@/components/use-play';
import { ScreenHeader } from '@/components/screen-header';
import { StickyBar, stickyScroll } from '@/components/sticky-bar';
import type { IconName } from '@/components/status';
import { TAB_BAR_SPACE, TabBarBackdrop } from '@/components/tab-bar';
import { Tag } from '@/components/tag';
import { Toggle } from '@/components/toggle';
import { BlurHost, BlurTarget } from '@/components/blur-target';
import { CAN_SWITCH_THEME, Colors, Font, fz, MaxWidth, Radius, shadow, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { APK_MB, canOfferApk, downloadApk } from '@/services/app-download';
import { BIO_METHOD, getBiometricKind, type BiometricKind } from '@/services/biometrics';
import { haptic } from '@/services/haptics';
import { useApp } from '@/state/app-context';
import { useFitScroll } from '@/hooks/use-fit-scroll';

/** "fingerprint or face" → "Fingerprint or face" */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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
                <LinearGradient colors={[Colors.plumBright, Colors.plumBright]} style={styles.avatar}>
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

              {/* design review: switch the colour theme (web only) */}
              {CAN_SWITCH_THEME && (
                <View>
                  <SectionLabel>{t('profile.colours')}</SectionLabel>
                  <ThemeSwitch />
                </View>
              )}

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
                  <RowIcon icon={bioKind === 'none' ? 'fingerprint' : BIO_METHOD[bioKind].icon} />
                  <View style={{ flex: 1, gap: 1 }}>
                    {/* short title, so it never wraps beside the toggle; the method + state go underneath */}
                    <Text style={styles.rowTitle} numberOfLines={bioKind === 'none' ? 2 : 1}>
                      {bioKind === 'none' ? t('profile.unlockNone') : t('profile.quickLogin')}
                    </Text>
                    {bioKind !== 'none' && (
                      <Text style={styles.rowSub} numberOfLines={1}>
                        {cap(t(BIO_METHOD[bioKind].name))} ·{' '}
                        <Text style={[styles.rowState, { color: biometricEnabled ? Colors.plum : Colors.inkFaint }]}>
                          {t(biometricEnabled ? 'common.on' : 'common.off')}
                        </Text>
                      </Text>
                    )}
                  </View>
                  {bioKind !== 'none' && (
                    <Toggle value={biometricEnabled} onChange={setBiometricEnabled} label={t('profile.unlockWith', { method: t(BIO_METHOD[bioKind].name) })} />
                  )}
                </View>
                {/* web only: download the Android app (hidden in the app itself and on iPhone) */}
                {canOfferApk() && <LinkRow icon="download" label={t('app.get')} sub={t('app.getSub', { mb: APK_MB })} onPress={downloadApk} />}
                <LinkRow icon="lifebuoy" label={t('profile.support')} />
                <LinkRow icon="shield-check-outline" label={t('profile.privacy')} />
                <LinkRow icon="file-document-outline" label={t('profile.terms')} last />
              </View>

              <BigButton label={t('profile.logout')} icon="logout" variant="danger" onPress={confirmLogout} />
              {/* quiet brand sign-off at the end of the settings */}
              <View style={styles.signoff}>
                <Logo size={sz(18)} color={Colors.inkFaint} />
                <Text style={styles.version}>v1.0.0 · {user.email}</Text>
              </View>
            </View>
          </Animated.ScrollView>
        </BlurTarget>
        {/* soft blur behind the floating tab bar */}
        <TabBarBackdrop />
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

function LinkRow({ icon, label, sub, last, onPress }: { icon: IconName; label: string; sub?: string; last?: boolean; onPress?: () => void }) {
  const [taps, tap] = usePlay();
  return (
    <PressableScale onPressIn={tap} onPress={onPress} style={[styles.listRow, !last && styles.divider]} accessibilityRole="link">
      <RowIcon icon={icon} play={taps} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {label}
        </Text>
        {sub ? (
          <Text style={styles.rowSub} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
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
  rowSub: { fontFamily: Font.medium, fontSize: fz(13), color: Colors.inkSoft },
  rowState: { fontFamily: Font.semibold, fontSize: fz(13) },
  signoff: { alignItems: 'center', gap: Space.sm, marginTop: Space.md, opacity: 0.8 },
  version: { ...Type.caption, color: Colors.inkFaint, textAlign: 'center' },
});
