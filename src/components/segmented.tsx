import { useEffect, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { Colors, Font, fz, hexA, Radius, shadowSm, sz, Type } from '@/constants/theme';
import { haptic } from '@/services/haptics';

import { Icon } from './icon';
import { useReducedMotion } from './motion';
import { PressableScale } from './pressable-scale';
import type { IconName } from './status';

export interface Segment<T extends string> {
  id: T;
  label: string;
  icon?: IconName;
  /** Emoji/flag shown before the label. */
  lead?: string;
  count?: number;
}

const PAD = 4;

/** iOS-style segmented control: grey track, a white pill that slides to the selected item. */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  tall,
  compact,
}: {
  items: Segment<T>[];
  value: T;
  onChange: (v: T) => void;
  tall?: boolean;
  /** Slim version for a pinned bar (38 px, smaller text, no counts). */
  compact?: boolean;
}) {
  const [w, setW] = useState(0);
  const [x] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  const index = Math.max(
    0,
    items.findIndex((i) => i.id === value)
  );
  const pad = compact ? 2 : PAD;
  const segW = w ? (w - pad * 2) / items.length : 0;

  useEffect(() => {
    if (!segW) return;
    if (reduced) x.setValue(index * segW);
    else Animated.spring(x, { toValue: index * segW, useNativeDriver: true, speed: 18, bounciness: 5 }).start();
  }, [index, segW, x, reduced]);

  const h = compact ? sz(34) : tall ? sz(56) : sz(46);
  return (
    <View style={[styles.track, compact && { padding: 2 }]} role="tablist" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {segW > 0 && (
        <Animated.View style={[styles.pill, shadowSm, compact && { left: 2, top: 2 }, { width: segW, height: h, transform: [{ translateX: x }] }]} />
      )}
      {items.map((it) => {
        const active = it.id === value;
        return (
          <PressableScale
            key={it.id}
            feedback={false}
            onPress={() => {
              if (active) return;
              haptic.select();
              onChange(it.id);
            }}
            role="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={it.label}
            style={[styles.item, { height: h }]}>
            {it.lead ? <Text style={styles.lead}>{it.lead}</Text> : null}
            {it.icon ? <Icon name={it.icon} size={sz(20)} color={active ? Colors.accent : Colors.inkFaint} play={active} /> : null}
            <Text style={[styles.label, compact && styles.labelCompact, active && styles.labelActive]} numberOfLines={1}>
              {it.label}
            </Text>
            {it.count !== undefined && !compact ? (
              <View style={[styles.count, active && { backgroundColor: Colors.accentSoft }]}>
                <Text style={[styles.countText, active && { color: Colors.accent }]}>{it.count}</Text>
              </View>
            ) : null}
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', backgroundColor: Colors.track, borderRadius: Radius.pill, padding: PAD },
  pill: { position: 'absolute', left: PAD, top: PAD, borderRadius: Radius.pill, backgroundColor: Colors.white },
  item: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: sz(6), borderRadius: Radius.pill, paddingHorizontal: sz(6) },
  lead: { fontSize: fz(18) },
  label: { ...Type.callout, fontFamily: Font.semibold, color: Colors.inkSoft, flexShrink: 1 },
  labelCompact: { fontSize: fz(14), lineHeight: fz(18) },
  labelActive: { color: Colors.ink },
  count: {
    minWidth: sz(22),
    height: sz(22),
    borderRadius: sz(11),
    paddingHorizontal: sz(6),
    backgroundColor: hexA(Colors.ink, 0.06),
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { ...Type.caption, fontFamily: Font.semibold, color: Colors.inkSoft },
});
