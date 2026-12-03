/**
 * Frosted-glass surface that fades out at one edge — no hard divider line.
 *  - Web: backdrop blur + a CSS mask so the blur itself dissolves toward `fade`.
 *  - iOS/Android: expo-blur BlurView + a tint gradient that fades toward `fade`.
 *    Android only truly blurs inside a <BlurHost> with the content wrapped in <BlurTarget>
 *    (see blur-target.tsx); without it you only get the tint.
 * Content placed inside sits on top (e.g. a floating header or composer).
 *
 * `opacity` (optional, animatable) is applied to the blur layer ITSELF. Never fade a
 * frosted surface through a parent's opacity: browsers stop blurring when an ancestor
 * is partly transparent (it becomes the "backdrop root" and nothing behind is sampled).
 */
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, hexA } from '@/constants/theme';

import { useBlurTarget } from './blur-target';

/** the page background colour at a given opacity */
const tint = (a: number) => hexA(Colors.bg, a);

export function Frosted({
  fade = 'bottom',
  fadePx,
  opacity,
  children,
  style,
}: {
  fade?: 'top' | 'bottom';
  /** Fade the blur over a fixed strip (px) at the edge instead of the last ~30%. Use for tall surfaces. */
  fadePx?: number;
  opacity?: Animated.Value | Animated.AnimatedInterpolation<number>;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const target = useBlurTarget();
  const [h, setH] = useState(0);
  // Native has no CSS mask (and stepped blur strips band), so: full glass over the solid part, then an
  // edge where the canvas colour starts nearly opaque — hiding the line where the glass stops — and fades out.
  const edge = Math.min(h * 0.5, fadePx ?? h * 0.32);
  const body = Math.max(0, h - edge);
  const dir = fade === 'bottom' ? 'to bottom' : 'to top';
  const mask = fadePx
    ? `linear-gradient(${dir}, #000 0%, #000 calc(100% - ${fadePx}px), rgba(0,0,0,0.6) calc(100% - ${fadePx / 2}px), transparent 100%)`
    : `linear-gradient(${dir}, #000 0%, #000 68%, rgba(0,0,0,0.6) 84%, transparent 100%)`;
  return (
    <View style={style} pointerEvents="box-none">
      {Platform.OS === 'web' ? (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: opacity ?? 1,
              // modest saturation so colourful content (e.g. the plum Today card) blurs to a calm neutral, not a vivid smear
              backgroundColor: tint(0.74),
              backdropFilter: 'blur(24px) saturate(1.2)',
              WebkitBackdropFilter: 'blur(24px) saturate(1.2)',
              maskImage: mask,
              WebkitMaskImage: mask,
            } as object,
          ]}
        />
      ) : (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: opacity ?? 1 }]} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
          {h > 0 && (
            <>
              {/* full-strength glass over the solid part */}
              <View style={{ position: 'absolute', left: 0, right: 0, height: body + 1, [fade === 'bottom' ? 'top' : 'bottom']: 0, overflow: 'hidden' }}>
                <BlurView
                  intensity={target ? 70 : 55}
                  tint="light"
                  {...(target ? { blurMethod: 'dimezisBlurViewSdk31Plus' as const, blurReductionFactor: 2.5, blurTarget: target } : null)}
                  style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                  colors={fade === 'bottom' ? [tint(0.55), tint(1)] : [tint(1), tint(0.55)]}
                  style={StyleSheet.absoluteFill}
                />
              </View>
              {/* edge: the canvas colour starts almost solid (hiding where the glass stops) and melts to clear */}
              <LinearGradient
                colors={fade === 'bottom' ? [tint(1), tint(0.7), tint(0)] : [tint(0), tint(0.7), tint(1)]}
                locations={fade === 'bottom' ? [0, 0.4, 1] : [0, 0.6, 1]}
                style={{ position: 'absolute', left: 0, right: 0, height: edge, [fade === 'bottom' ? 'bottom' : 'top']: 0 }}
              />
            </>
          )}
        </Animated.View>
      )}
      {children}
    </View>
  );
}
