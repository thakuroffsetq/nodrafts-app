import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { Colors, Font, fz, Radius, shadowSm, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { haptic } from '@/services/haptics';

import { Icon } from './icon';
import { Illo, type IlloName } from './illo';
import { useReducedMotion } from './motion';
import { PressableScale } from './pressable-scale';
import { CHECKLIST } from './status';

/**
 * The 5-task cleaning checklist. Tasks start unticked when cleaning starts; the
 * housekeeper taps each one as she finishes it (ticked = struck through), and the
 * bar fills. Done is always allowed — unticked tasks get a confirm step.
 * `locked` = room not started yet: tasks are shown but can't be changed.
 */
export function ChecklistCard({
  checks,
  locked,
  readOnly = false,
  dense = false,
  onToggle,
}: {
  checks: boolean[];
  locked: boolean;
  /** Room already finished: show the result, no changes. */
  readOnly?: boolean;
  /** Tighter rows, for when the page would otherwise need scrolling. */
  dense?: boolean;
  onToggle: (i: number) => void;
}) {
  const { t } = useI18n();
  const done = locked ? 0 : checks.filter(Boolean).length;
  const total = CHECKLIST.length;
  const allDone = done === total;
  const reduced = useReducedMotion();
  const [bar] = useState(() => new Animated.Value(done / total));

  useEffect(() => {
    if (reduced) bar.setValue(done / total);
    else
      Animated.timing(bar, {
        toValue: done / total,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
  }, [done, total, bar, reduced]);

  return (
    <View style={[styles.card, shadowSm]}>
      <View style={styles.head}>
        <Text style={styles.title}>{t('check.title')}</Text>
        <View style={[styles.countPill, allDone && styles.countPillDone]}>
          {allDone && <Icon name="check" size={sz(13)} color={Colors.green.fg} strokeWidth={3} playOnMount />}
          <Text style={[styles.count, allDone && { color: Colors.green.fg }]}>
            {done}/{total}
          </Text>
        </View>
      </View>
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            { width: bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
            allDone && { backgroundColor: Colors.green.fg },
          ]}
        />
      </View>
      {!readOnly && <Text style={styles.hint}>{locked ? t('check.locked') : t('check.hint')}</Text>}

      <View style={styles.list}>
        {CHECKLIST.map((task, i) => (
          <Row
            key={task.key}
            label={t(task.label)}
            illo={task.illo}
            on={!locked && !!checks[i]}
            disabled={locked || readOnly}
            dim={locked}
            dense={dense}
            onPress={() => onToggle(i)}
          />
        ))}
      </View>
    </View>
  );
}

function Row({
  label,
  illo,
  on,
  disabled,
  dim,
  dense,
  onPress,
}: {
  label: string;
  illo: IlloName;
  on: boolean;
  disabled: boolean;
  /** faded look for 'not started yet' (finished rooms stay full strength) */
  dim: boolean;
  dense: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(on ? 1 : 0));
  const [textW, setTextW] = useState(0);

  useEffect(() => {
    if (reduced) {
      v.setValue(on ? 1 : 0);
      return;
    }
    const a = Animated.timing(v, { toValue: on ? 1 : 0, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [on, v, reduced]);

  return (
    <PressableScale
      feedback={false}
      disabled={disabled}
      onPress={() => {
        // ticking clicks into place; unticking is a barely-there undo
        if (on) haptic.soft();
        else haptic.snap();
        onPress();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on, disabled }}
      accessibilityLabel={label}
      style={[styles.row, dense && styles.rowDense, dim && { opacity: 0.5 }]}>
      {/* Every object sits in the same tile, so different images carry equal weight */}
      <View style={[styles.tile, dense && styles.tileDense]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.tileOn, { opacity: v }]} />
        <Animated.View
          style={{
            opacity: v.interpolate({ inputRange: [0, 1], outputRange: [dim ? 1 : 0.55, 1] }),
            transform: [{ scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.92, 1.1, 1] }) }],
          }}>
          <Illo name={illo} size={dense ? sz(36) : sz(40)} tint={Colors.slate} bare />
        </Animated.View>
      </View>

      {/* Label with an animated strike-through that sweeps left → right */}
      <View style={styles.labelBox}>
        <View style={{ alignSelf: 'flex-start', maxWidth: '100%' }} onLayout={(e) => setTextW(e.nativeEvent.layout.width)}>
          <Text style={[styles.label, { color: on ? Colors.inkFaint : Colors.ink }]} numberOfLines={1}>
            {label}
          </Text>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.strike,
              {
                width: textW,
                transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-textW / 2, 0] }) }, { scaleX: v }],
              },
            ]}
          />
        </View>
      </View>

      {/* Rounded-square checkbox: fill grows from the centre, ✓ pops in */}
      <View style={styles.box}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.boxFill,
            { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] },
          ]}
        />
        <Animated.View style={{ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.3, 1.25, 1] }) }] }}>
          <Icon name="check" size={sz(17)} color={Colors.white} strokeWidth={3.2} />
        </Animated.View>
      </View>
    </PressableScale>
  );
}

const TILE = sz(44);

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg, paddingTop: Space.lg, paddingBottom: Space.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  title: { ...Type.bodyStrong, color: Colors.ink, flex: 1 },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: sz(24),
    paddingHorizontal: sz(9),
    borderRadius: sz(12),
    backgroundColor: Colors.cardAlt,
  },
  countPillDone: { backgroundColor: Colors.green.bg },
  count: { fontFamily: Font.semibold, fontSize: fz(13), color: Colors.inkSoft, fontVariant: ['tabular-nums'] },
  track: { height: 5, borderRadius: 3, backgroundColor: Colors.trackSoft, overflow: 'hidden', marginTop: Space.md },
  fill: { height: '100%', borderRadius: 3, backgroundColor: Colors.green.fg },
  hint: { ...Type.caption, color: Colors.inkFaint, marginTop: Space.sm },
  list: { marginTop: Space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, height: sz(60) },
  rowDense: { height: Math.max(48, sz(52)) },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: sz(13),
    backgroundColor: Colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tileDense: { width: sz(40), height: sz(40), borderRadius: sz(12) },
  tileOn: { backgroundColor: Colors.green.bg },
  labelBox: { flex: 1, justifyContent: 'center' },
  label: { ...Type.body, fontFamily: Font.medium, fontSize: fz(16) },
  strike: { position: 'absolute', left: 0, top: '50%', height: 1.5, marginTop: 0, borderRadius: 1, backgroundColor: Colors.inkFaint },
  box: {
    width: sz(26),
    height: sz(26),
    borderRadius: sz(8),
    borderWidth: 2,
    borderColor: Colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  boxFill: { backgroundColor: Colors.green.fg, borderRadius: sz(6), margin: -2 },
});
