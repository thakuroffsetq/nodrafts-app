import { Platform } from 'react-native';

/**
 * Web only: tells the phone's browser what colour the page is at its edges, so Safari/Chrome's
 * status bar and bottom toolbar blend into the app instead of showing a white (or plum) strip.
 *  - `theme-color` is what Safari up to iOS 18 and Chrome tint their bars with
 *  - the <html>/<body> background is what newer Safari (iOS 26's floating toolbar) samples
 */
export function setBrowserChrome(color: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', color);
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
}
