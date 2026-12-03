import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

import { Colors } from '@/constants/theme';
import { setBrowserChrome } from '@/services/browser-chrome';

/**
 * Launch splash = exactly the app's loading time, for everyone (2026-12-03).
 *  - web: the splash is plain HTML in public/index.html, so it shows from the very first frame (before the
 *    JavaScript has even downloaded). When the app is ready we fade it out and remove it.
 *  - native: the system launch screen (logo on the brand colour, app.json) stays up until the app is
 *    ready, then fades away.
 * No extra animated screen and no minimum time.
 */
export function SplashOverlay({ ready }: { ready: boolean }) {
  useEffect(() => {
    if (!ready) return;
    if (Platform.OS !== 'web') {
      SplashScreen.hideAsync().catch(() => {});
      return;
    }
    if (typeof document === 'undefined') return;
    setBrowserChrome(Colors.bg); // browser bars switch from the splash colour to the app's grey
    const el = document.getElementById('nd-splash');
    if (!el) return;
    el.classList.add('nd-hide');
    const id = setTimeout(() => el.remove(), 320);
    return () => clearTimeout(id);
  }, [ready]);

  return null;
}
