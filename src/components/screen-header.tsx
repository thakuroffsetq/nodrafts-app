import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, MaxWidth, Space, Type } from '@/constants/theme';

/** Light, calm page header: small eyebrow + big title, optional right slot. */
export function ScreenHeader({
  eyebrow,
  title,
  right,
  top,
  children,
}: {
  eyebrow?: string;
  title?: string;
  right?: ReactNode;
  top?: ReactNode;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + Space.md }]}>
      <View style={styles.inner}>
        {top}
        {(title || right) && (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
              {title ? <Text style={styles.title}>{title}</Text> : null}
            </View>
            {right}
          </View>
        )}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: Space.xl, paddingBottom: Space.md },
  inner: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center', gap: Space.lg },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: Space.md },
  eyebrow: { ...Type.callout, color: Colors.inkSoft, marginBottom: 2 },
  title: { ...Type.display, color: Colors.ink },
});
