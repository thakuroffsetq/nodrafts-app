import { StyleSheet, Text, View } from 'react-native';

import { Colors, Font, fz, Radius, shadowSm, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { haptic } from '@/services/haptics';
import { APK_MB, canOfferApk, downloadApk } from '@/services/app-download';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { usePlay } from './use-play';

/** "Get the Android app" — web only (hidden in the installed app and on iPhone/iPad). */
export function GetAppCard() {
  const { t } = useI18n();
  const [taps, tap] = usePlay();
  if (!canOfferApk()) return null;
  return (
    <PressableScale
      onPressIn={tap}
      onPress={() => {
        haptic.tap();
        downloadApk();
      }}
      style={[styles.card, shadowSm]}
      accessibilityRole="link"
      accessibilityLabel={t('app.get')}>
      <View style={styles.tile}>
        <Icon name="smartphone" size={sz(22)} color={Colors.accent} play={taps} />
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={styles.title}>{t('app.get')}</Text>
        <Text style={styles.sub} numberOfLines={1}>
          {t('app.getSub', { mb: APK_MB })}
        </Text>
      </View>
      <View style={styles.go}>
        <Icon name="download" size={sz(18)} color={Colors.white} strokeWidth={2.6} play={taps} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    paddingRight: Space.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.card,
  },
  tile: { width: sz(44), height: sz(44), borderRadius: sz(14), backgroundColor: Colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  title: { ...Type.bodyStrong, fontSize: fz(16), color: Colors.ink },
  sub: { fontFamily: Font.medium, fontSize: fz(13), color: Colors.inkSoft },
  go: { width: sz(38), height: sz(38), borderRadius: Radius.md, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
});
