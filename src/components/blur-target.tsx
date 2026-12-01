/**
 * Android real blur (expo-blur, SDK 58).
 *
 * On Android a BlurView doesn't sample the screen by itself — without a target it just draws
 * a semi-transparent tint. The content to be blurred must be wrapped in a `BlurTargetView`
 * and every BlurView must point at it (`blurTarget`) with a native `blurMethod`.
 *
 *   <BlurHost>                      ← one per screen, wraps everything
 *     <BlurTarget style={{flex:1}}> ← wraps the scrolling content (NOT the bars)
 *       <FlatList … />
 *     </BlurTarget>
 *     <Frosted … />                 ← sibling, rendered after → blurs the target
 *   </BlurHost>
 *
 * iOS and web blur whatever is behind them, so there BlurTarget is a plain View.
 */
import { BlurTargetView } from 'expo-blur';
import { createContext, useContext, useRef, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';

const Ctx = createContext<RefObject<ComponentRef<typeof View> | null> | null>(null);

export function BlurHost({ children }: { children: ReactNode }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  return <Ctx.Provider value={ref}>{children}</Ctx.Provider>;
}

export function BlurTarget({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useContext(Ctx);
  if (Platform.OS !== 'android' || !ref) return <View style={style}>{children}</View>;
  return (
    <BlurTargetView ref={ref} style={style}>
      {children}
    </BlurTargetView>
  );
}

/** The screen's blur target (Android only; null elsewhere / outside a BlurHost). */
export function useBlurTarget() {
  const ref = useContext(Ctx);
  return Platform.OS === 'android' ? ref : null;
}
