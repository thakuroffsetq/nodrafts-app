import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

import { LinearGradient } from 'expo-linear-gradient';

import { Colors, Font, fz, sz } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { setBrowserChrome } from '@/services/browser-chrome';

import { SoftGlow } from './soft-glow';
import { Logo } from './logo';

const MIN_MS = 1400;

/**
 * Branded loading screen shown on launch. Takes over from the native splash
 * (same plum background) and fades away once the app is ready.
 */
export function SplashOverlay({ ready }: { ready: boolean }) {
  const { t } = useI18n();
  const [gone, setGone] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const logo = useState(() => new Animated.Value(0))[0];
  const fade = useState(() => new Animated.Value(1))[0];
  const dot = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    Animated.spring(logo, { toValue: 1, useNativeDriver: true, friction: 6, tension: 40 }).start();
    Animated.loop(Animated.timing(dot, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.ease), useNativeDriver: true })).start();
    const id = setTimeout(() => setMinElapsed(true), MIN_MS);
    return () => clearTimeout(id);
  }, [logo, dot]);

  useEffect(() => {
    if (ready && minElapsed) {
      // the splash is leaving: the browser's status bar / toolbar take the app's colour
      setBrowserChrome(Colors.bg);
      Animated.timing(fade, { toValue: 0, duration: 380, useNativeDriver: true }).start(() => setGone(true));
    }
  }, [ready, minElapsed, fade]);

  if (gone) return null;

  const scale = logo.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { opacity: fade }]} pointerEvents={ready && minElapsed ? 'none' : 'auto'}>
      <LinearGradient colors={['#5A2361', Colors.plum, Colors.plumDeep]} style={StyleSheet.absoluteFill} />
      <SoftGlow width={sz(460)} color="#B070BA" opacity={0.4} style={styles.glowBlob} />
      <Animated.View style={{ opacity: logo, transform: [{ scale }], alignItems: 'center', gap: sz(18) }}>
        <Logo size={sz(40)} />
        <Text style={styles.tag}>{t('splash.tagline').toUpperCase()}</Text>
      </Animated.View>
      <View style={styles.dots}>
        {[0, 1, 2].map((i) => (
          <Animated.View
            key={i}
            style={[
              styles.dot,
              {
                opacity: dot.interpolate({
                  inputRange: [0, (i + 0.5) / 4, 1],
                  outputRange: [0.25, 1, 0.25],
                }),
              },
            ]}
          />
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: Colors.plum, alignItems: 'center', justifyContent: 'center', zIndex: 100 },
  glowBlob: { position: 'absolute' },
  tag: { color: 'rgba(255,255,255,0.7)', fontSize: fz(13), fontFamily: Font.semibold, letterSpacing: 2.4 },
  dots: { position: 'absolute', bottom: sz(90), flexDirection: 'row', gap: sz(8) },
  dot: { width: sz(7), height: sz(7), borderRadius: 4, backgroundColor: Colors.white },
});
