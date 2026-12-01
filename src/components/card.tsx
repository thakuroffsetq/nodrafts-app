import type { ComponentRef, ReactNode, Ref } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Radius, shadow, Space, sz, Type, type Tint } from '@/constants/theme';

import { Illo, type IlloName } from './illo';
import { Appear } from './motion';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={styles.labelRow}>
      <Text style={styles.label}>{children.toUpperCase()}</Text>
      {right}
    </View>
  );
}

export function EmptyState({
  illo,
  title,
  sub,
  tint,
  illoRef,
  hideIllo,
}: {
  illo: IlloName;
  title: string;
  sub?: string;
  tint?: Tint;
  /** the picture's box — e.g. a landing spot for an animation flying into it */
  illoRef?: Ref<ComponentRef<typeof View>>;
  /** keep the picture's space but hide it (something is about to land there) — the words wait too, then fade in */
  hideIllo?: boolean;
}) {
  return (
    <View style={styles.empty}>
      <View ref={illoRef} collapsable={false} style={hideIllo ? { opacity: 0 } : undefined}>
        <Illo name={illo} size={sz(120)} tint={tint} />
      </View>
      {hideIllo ? (
        // keeps the space, invisible until the picture lands
        <View style={[styles.emptyWords, { opacity: 0 }]}>
          <Text style={styles.emptyTitle}>{title}</Text>
          {sub ? <Text style={styles.emptySub}>{sub}</Text> : null}
        </View>
      ) : (
        <Appear from="up" distance={8} duration={360} style={styles.emptyWords}>
          <Text style={styles.emptyTitle}>{title}</Text>
          {sub ? <Text style={styles.emptySub}>{sub}</Text> : null}
        </Appear>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, padding: Space.lg + 4, ...shadow },
  labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Space.sm, marginTop: Space.md, paddingHorizontal: 4 },
  label: { ...Type.overline, color: Colors.inkFaint },
  empty: { alignItems: 'center', paddingVertical: Space.xxl, gap: Space.sm },
  emptyWords: { alignItems: 'center', gap: Space.sm },
  emptyTitle: { ...Type.headline, color: Colors.ink, textAlign: 'center', marginTop: Space.md },
  emptySub: { ...Type.body, color: Colors.inkSoft, textAlign: 'center' },
});
