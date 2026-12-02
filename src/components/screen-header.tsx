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
            {/* the right slot is centred on the title's line, so a tall button (Chat's compose) never pushes
                the title down — the title sits at the same height on every page */}
            {right ? <View style={styles.right}>{right}</View> : null}
          </View>
        )}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: Space.xl, paddingBottom: Space.md },
  inner: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center', gap: Space.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.md },
  right: { height: Type.display.lineHeight, justifyContent: 'center', overflow: 'visible' },
  eyebrow: { ...Type.callout, color: Colors.inkSoft, marginBottom: 2 },
  title: { ...Type.display, color: Colors.ink },
});
