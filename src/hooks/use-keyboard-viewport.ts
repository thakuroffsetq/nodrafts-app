import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Web only: the area actually visible above the on-screen keyboard.
 *
 * Phone browsers don't shrink the page when the keyboard opens — iOS Safari slides the
 * whole page up instead, pushing headers off-screen. Sizing a screen to the visual
 * viewport (and pinning the page scroll at 0) keeps the header in place and lifts only
 * the composer, like a native app. Returns null on native (KeyboardAvoidingView handles it).
 */
export function useKeyboardViewport() {
  // `top`: where the visible area starts. iOS Safari (and Chrome without resizes-content) slide the
  // visible area down over the page instead of resizing it — the screen has to follow it there.
  const [vp, setVp] = useState<{ height: number; top: number } | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.visualViewport) return;
    const v = window.visualViewport;
    const update = () => {
      setVp({ height: Math.round(v.height), top: Math.max(0, Math.round(v.offsetTop)) });
      // undo the browser's "slide the page up" so our layout stays anchored
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    };
    update();
    v.addEventListener('resize', update);
    v.addEventListener('scroll', update);
    return () => {
      v.removeEventListener('resize', update);
      v.removeEventListener('scroll', update);
    };
  }, []);

  return vp;
}
