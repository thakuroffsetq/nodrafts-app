import { Platform } from 'react-native';

/**
 * Web only: tells the phone's browser what colour the page is at its edges, so Safari/Chrome's
 * status bar and bottom toolbar blend into the app instead of showing a white (or plum) strip.
 *  - `theme-color` is what Safari up to iOS 18 and Chrome tint their bars with
 *  - the <html>/<body> background is what newer Safari (iOS 26's floating toolbar) samples
 */
export function setBrowserChrome(color: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  // update every theme-color tag (the launch splash in public/index.html adds one too), so none goes stale
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length === 0) {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', color);
    document.head.appendChild(meta);
  }
  metas.forEach((m) => m.setAttribute('content', color));
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
}
