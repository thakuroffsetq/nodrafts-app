import { Platform } from 'react-native';

/**
 * The Android app, hosted next to the web app (public/downloads → served by Vercel).
 * Update: build the APK, copy it to public/downloads/noDrafts.apk, bump APK_MB if it changed, push.
 */
export const APK_URL = '/downloads/noDrafts.apk';
export const APK_MB = 39;

/** Offer the download only on the web, and not on iPhone/iPad (they can't install an Android app). */
export function canOfferApk() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  return !iOS;
}

/** Starts the download (a real link with `download`, so the browser saves the file instead of opening it). */
export function downloadApk() {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.href = APK_URL;
  a.download = 'noDrafts.apk';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
