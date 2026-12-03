import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, fz, hexA, MaxWidth, Radius, Space, sz, Type } from '@/constants/theme';
import { haptic } from '@/services/haptics';

import { Icon } from './icon';
import { useReducedMotion } from './motion';
import { PressableScale } from './pressable-scale';
import { usePlay } from './use-play';
import { useFitScroll } from '@/hooks/use-fit-scroll';
import { useKeyboardShown } from '@/hooks/use-keyboard-shown';

/**
 * Bottom sheet: backdrop fades, sheet springs up. Tap outside or ✕ to close.
 * - Never taller than the space below the status bar (and above the keyboard); the middle scrolls if needed (pass `scroll`).
 * - `footer` is pinned to the bottom so the main button is never cut off.
 */
export function Sheet({
  visible,
  onClose,
  title,
  children,
  footer,
  scroll = false,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Let the body scroll inside the sheet (long forms). */
  scroll?: boolean;
}) {
  const fit = useFitScroll();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const [v] = useState(() => new Animated.Value(0));
  const [closeTaps, closeTap] = usePlay();
  const kbShown = useKeyboardShown();

  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      haptic.tap();
      if (reduced) v.setValue(1);
      else Animated.spring(v, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 4 }).start();
    } else {
      Animated.timing(v, { toValue: 0, duration: reduced ? 0 : 200, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setMounted(false));
    }
  }, [visible, v, reduced]);

  // keyboard up: it already covers the navigation bar, so no extra gap under the inputs
  const bottomPad = (kbShown ? 0 : insets.bottom) + Space.lg;
  /** user closed it (backdrop, ✕, back gesture): a soft tick */
  const close = () => {
    haptic.soft();
    onClose();
  };

  return (
    // Edge-to-edge (Android): the modal draws under the status + navigation bars like the app does,
    // so the safe-area insets line up and the bottom of the sheet clears the navigation bar.
    <Modal visible={mounted} transparent animationType="none" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: v }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
      </Animated.View>
      {/* the sheet rides up with the keyboard so the field being typed in stays visible */}
      <KeyboardAvoidingView
        style={[styles.anchor, { paddingTop: insets.top + Space.lg }]}
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        pointerEvents="box-none">
        <Animated.View
          style={[
            styles.sheet,
            { maxHeight: '100%', paddingBottom: footer ? 0 : bottomPad },
            { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [Math.min(560, height), 0] }) }] },
          ]}>
          <View style={styles.grabber} />
          {title ? (
            <View style={styles.header}>
              <Text style={styles.title} numberOfLines={2}>
                {title}
              </Text>
              <PressableScale onPressIn={closeTap} onPress={close} feedback={false} style={styles.close} accessibilityRole="button" accessibilityLabel="Close">
                <Icon name="close" size={sz(20)} color={Colors.inkSoft} strokeWidth={2.4} play={closeTaps} />
              </PressableScale>
            </View>
          ) : null}

          {scroll ? (
            <Animated.ScrollView
              {...fit.props}
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {children}
            </Animated.ScrollView>
          ) : (
            <View style={styles.bodyStatic}>{children}</View>
          )}

          {footer ? <View style={[styles.footer, { paddingBottom: bottomPad }]}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: hexA(Colors.shade, 0.32) },
  anchor: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.bg,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    paddingTop: Space.sm,
    width: '100%',
    maxWidth: MaxWidth + 48,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  grabber: { width: sz(40), height: 5, borderRadius: 3, backgroundColor: hexA(Colors.ink, 0.15), alignSelf: 'center', marginBottom: Space.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingHorizontal: Space.xl, marginBottom: Space.lg },
  title: { ...Type.title, fontSize: fz(24), color: Colors.ink, flex: 1 },
  close: { width: sz(40), height: sz(40), borderRadius: Radius.md, backgroundColor: hexA(Colors.ink, 0.06), alignItems: 'center', justifyContent: 'center' },
  body: { flexShrink: 1 },
  bodyContent: { paddingHorizontal: Space.xl, paddingBottom: Space.lg },
  bodyStatic: { paddingHorizontal: Space.xl, flexShrink: 1 },
  footer: { paddingHorizontal: Space.xl, paddingTop: Space.md, borderTopWidth: 1, borderTopColor: Colors.hairline, backgroundColor: Colors.bg },
});
