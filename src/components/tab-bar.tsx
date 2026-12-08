import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { ROLE_TABS, TAB_META, type TabName } from '@/config/roles';
import { Colors, Font, fz, hexA, MaxWidth, Radius, sz } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { haptic } from '@/services/haptics';
import { useApp } from '@/state/app-context';

import { Frosted } from './frosted';
import { Icon, type IconName } from './icon';
import { useReducedMotion } from './motion';

/** Floating rounded tab bar. Active tab = accent icon on a soft accent pill. */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useI18n();
  const { user } = useApp();
  const allowed = ROLE_TABS[user?.role ?? 'housekeeper'];

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View style={styles.bar} role="tablist">
        {state.routes.map((route, index) => {
          const name = route.name as TabName;
          if (!allowed.includes(name) || !TAB_META[name]) return null;
          const meta = TAB_META[name];
          const focused = index === state.index;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              haptic.select();
              navigateToTab(route.key);
            }
          };
          return <TabItem key={route.key} focused={focused} label={t(meta.label)} icon={focused ? meta.iconActive : meta.icon} onPress={onPress} />;
        })}
      </View>
    </View>
  );
}

function TabItem({ focused, label, icon, onPress }: { focused: boolean; label: string; icon: IconName; onPress: () => void }) {
  const reduced = useReducedMotion();
  const [on] = useState(() => new Animated.Value(0));
  const [press] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduced) on.setValue(focused ? 1 : 0);
    else Animated.spring(on, { toValue: focused ? 1 : 0, useNativeDriver: true, speed: 16, bounciness: 6 }).start();
  }, [focused, on, reduced]);

  const squeeze = (to: number) => Animated.spring(press, { toValue: to, useNativeDriver: true, speed: 40, bounciness: 8 }).start();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => squeeze(0.9)}
      onPressOut={() => squeeze(1)}
      role="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={label}
      style={styles.item}>
      <Animated.View style={[styles.pill, { transform: [{ scale: press }] }]}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.pillActive,
            { opacity: on, transform: [{ scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] },
          ]}
        />
        <Icon name={icon} size={sz(24)} color={focused ? Colors.accent : Colors.inkFaint} strokeWidth={focused ? 2.4 : 1.9} play={focused} />
      </Animated.View>
      <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: sz(14), alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: MaxWidth,
    backgroundColor: hexA(Colors.white, 0.96),
    borderRadius: Radius.xl,
    paddingVertical: sz(8),
    paddingHorizontal: sz(6),
    borderWidth: 1,
    borderColor: Colors.hairline,
    boxShadow: `0 10px 30px ${hexA(Colors.shade, 0.12)}, 0 2px 6px ${hexA(Colors.shade, 0.06)}`,
  } as object,
  item: { flex: 1, alignItems: 'center', gap: 2, minHeight: sz(60), justifyContent: 'center' },
  pill: { width: sz(60), height: sz(34), borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: Colors.accentSoft, borderRadius: Radius.pill },
  label: { fontFamily: Font.medium, fontSize: fz(12), color: Colors.inkFaint },
  labelActive: { color: Colors.accent, fontFamily: Font.semibold },
});

/** Space screens should leave at the bottom so content clears the floating bar. */
export const TAB_BAR_SPACE = sz(120);

/**
 * The frosted blur behind the floating tab bar — the bottom twin of the frosted top bars:
 * solid at the screen edge, dissolving upward so there's no line. Render it in each tab screen,
 * after its BlurTarget (on Android the blur can only sample content inside the same screen).
 */
export function TabBarBackdrop() {
  const insets = useSafeAreaInsets();
  const height = Math.max(insets.bottom, 12) + sz(78) + sz(40);
  return <Frosted fade="top" fadePx={sz(64)} style={[styles.backdrop, { height }]} />;
}
