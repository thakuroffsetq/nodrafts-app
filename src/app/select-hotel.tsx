import { router, useCanGoBack } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HotelPickerList } from '@/components/hotel-picker';
import { Illo } from '@/components/illo';
import { Appear } from '@/components/motion';
import { Colors, MaxWidth, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { useFitScroll } from '@/hooks/use-fit-scroll';

/** First choice after login when the user works at more than one hotel. */
export default function SelectHotelScreen() {
  const fit = useFitScroll();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const canGoBack = useCanGoBack();

  return (
    <View style={styles.root}>
      <ScrollView
        {...fit.props}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + Space.xxl, paddingBottom: insets.bottom + Space.xxl }]}>
        <View style={styles.inner}>
          <Appear from="down" distance={20} duration={500} style={styles.hero}>
            <Illo name="map-pin" size={sz(104)} tint={Colors.violet} />
          </Appear>
          <Text style={styles.title}>{t('hotel.title')}</Text>
          <Text style={styles.sub}>{t('hotel.sub')}</Text>
          <View style={{ marginTop: Space.xl }}>
            <HotelPickerList onPicked={() => (canGoBack ? router.back() : router.replace('/rooms'))} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Space.xl },
  inner: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  hero: { alignItems: 'center', marginBottom: Space.md },
  title: { ...Type.title, color: Colors.ink, textAlign: 'center' },
  sub: { ...Type.body, color: Colors.inkSoft, textAlign: 'center', marginTop: Space.xs },
});
