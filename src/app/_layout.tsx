import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BiometricOffer } from '@/components/biometric-offer';
import { CelebrationHost } from '@/components/celebration-host';
import { SplashOverlay } from '@/components/splash-overlay';
import { setBrowserChrome } from '@/services/browser-chrome';
import { Colors } from '@/constants/theme';
import { I18nProvider, useI18n } from '@/i18n';
import { AppProvider, useApp } from '@/state/app-context';
import { CelebrationProvider } from '@/state/celebration';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Web: hide browser scrollbars everywhere (touch/trackpad/wheel scrolling still works).
if (typeof document !== 'undefined' && !document.getElementById('nd-no-scrollbars')) {
  const style = document.createElement('style');
  style.id = 'nd-no-scrollbars';
  style.textContent = '*{scrollbar-width:none;-ms-overflow-style:none}*::-webkit-scrollbar{display:none;width:0;height:0}';
  document.head.appendChild(style);
}

// Web "Add to Home Screen": the noDrafts icon (iPhone uses apple-touch-icon, Android the manifest)
// and full-screen launch without the browser bars, like an installed app.
if (typeof document !== 'undefined' && !document.getElementById('nd-home-screen')) {
  const add = (tag: 'link' | 'meta', attrs: Record<string, string>) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    document.head.appendChild(el);
    return el;
  };
  add('link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }).id = 'nd-home-screen';
  add('link', { rel: 'manifest', href: '/manifest.webmanifest' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'noDrafts' });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' });
}

// Web on Android Chrome: resize the page for the on-screen keyboard (like a native app) instead of
// sliding the visible area down over it — otherwise headers vanish above a typing field.
if (typeof document !== 'undefined') {
  const vp = document.querySelector('meta[name="viewport"]');
  const content = vp?.getAttribute('content') ?? '';
  // viewport-fit=cover: the page may use the whole screen (needed for the full-screen home-screen app)
  if (vp && !content.includes('interactive-widget')) vp.setAttribute('content', `${content}, interactive-widget=resizes-content, viewport-fit=cover`);
  // browser bars start plum (the splash is plum); the splash hands over to the app's grey when it fades
  setBrowserChrome(Colors.plum);
}

function RootStack() {
  const { boot } = useApp();
  const { ready } = useI18n();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const fontsReady = fontsLoaded || !!fontError;
  const signedIn = boot === 'signedIn';

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.bg } }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="login" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="select-hotel" options={{ animation: 'fade' }} />
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="room/[id]" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="chat/[id]" />
        </Stack.Protected>
      </Stack>
      <CelebrationHost />
      <BiometricOffer />
      <SplashOverlay ready={ready && fontsReady && boot !== 'loading'} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <AppProvider>
          <CelebrationProvider>
            <RootStack />
          </CelebrationProvider>
        </AppProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}
