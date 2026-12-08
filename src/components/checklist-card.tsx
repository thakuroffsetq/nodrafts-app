import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { Colors, Font, fz, Radius, shadowSm, Space, sz, Type } from '@/constants/theme';
import { useI18n } from '@/i18n';
import { haptic } from '@/services/haptics';

import { Icon, type IconName } from './icon';
import { useReducedMotion } from './motion';
import { PressableScale } from './pressable-scale';
import { CHECKLIST } from './status';

/**
 * The 5-task cleaning checklist. Tasks start TICKED (decided 2026-12-08): housekeepers nearly always do
 * every task, so they only untick what they couldn't do, then press Done.
 *
 * Deliberately quiet: one white card, a plain list with hairline dividers, line icons, accent-blue
 * checkboxes. The only colour that appears is a soft "Not done" tag on an unticked task.
 * `locked` = room not started: faded, not tappable. `readOnly` = room finished: the result, no changes.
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
  const total = CHECKLIST.length;
  const isOn = (i: number) => !locked && !!checks[i];
  const done = CHECKLIST.filter((_, i) => isOn(i)).length;
  const notDone = total - done;

  const sub = locked
    ? t('check.locked')
    : readOnly
      ? notDone === 0
        ? t('check.allDone')
        : t('check.notDoneCount', { n: notDone })
      : notDone === 0
        ? t('check.untickHint')
        : t('check.notDoneCount', { n: notDone });

  return (
    <View style={[styles.card, shadowSm]}>
      <View style={styles.head}>
        <Text style={styles.title}>{t('check.title')}</Text>
        <Text style={styles.count}>{t('check.of', { done, total })}</Text>
      </View>
      <Text style={[styles.sub, notDone > 0 && !locked && { color: Colors.amber.fg }]}>{sub}</Text>

      <View style={styles.list}>
        {CHECKLIST.map((task, i) => (
          <TaskRow
            key={task.key}
            first={i === 0}
            label={t(task.label)}
            notDoneLabel={t('check.notDone')}
            icon={task.icon}
            on={isOn(i)}
            locked={locked}
            dense={dense}
            disabled={locked || readOnly}
            onPress={() => onToggle(i)}
          />
        ))}
      </View>
    </View>
  );
}

function TaskRow({
  first,
  label,
  notDoneLabel,
  icon,
  on,
  locked,
  dense,
  disabled,
  onPress,
}: {
  first: boolean;
  label: string;
  notDoneLabel: string;
  icon: IconName;
  on: boolean;
  /** room not started: faded, nothing marked yet */
  locked: boolean;
  dense: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  // 0 = empty box, 1 = filled accent box with ✓
  const [fill] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    if (reduced) fill.setValue(on ? 1 : 0);
    else Animated.timing(fill, { toValue: on ? 1 : 0, duration: 160, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [on, fill, reduced]);

  // started and unticked = "not done": said in words, not colour alone
  const missed = !on && !locked;
  return (
    <PressableScale
      feedback={false}
      disabled={disabled}
      onPress={() => {
        if (on) haptic.select();
        else haptic.snap();
        onPress();
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on, disabled }}
      accessibilityLabel={missed ? `${label}, ${notDoneLabel}` : label}
      style={[styles.row, dense && styles.rowDense, !first && styles.divider, locked && { opacity: 0.45 }]}>
      <Icon name={icon} size={sz(22)} color={missed ? Colors.inkFaint : Colors.inkSoft} />
      <Text style={[styles.label, missed && { color: Colors.inkSoft }]} numberOfLines={1}>
        {label}
      </Text>
      {missed && (
        <View style={styles.missedTag}>
          <Text style={styles.missedText}>{notDoneLabel}</Text>
        </View>
      )}
      <View style={styles.box}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.boxFill, { opacity: fill }]} />
        <Animated.View style={{ opacity: fill, transform: [{ scale: fill.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
          <Icon name="check" size={sz(16)} color={Colors.white} strokeWidth={3} />
        </Animated.View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg, paddingTop: Space.lg, paddingBottom: Space.xs },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: Space.sm },
  title: { ...Type.headline, color: Colors.ink, flex: 1 },
  count: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.inkSoft, fontVariant: ['tabular-nums'] },
  sub: { ...Type.caption, color: Colors.inkSoft, marginTop: 2 },
  list: { marginTop: Space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: sz(58) },
  rowDense: { minHeight: Math.max(48, sz(50)) },
  divider: { borderTopWidth: 1, borderTopColor: Colors.hairline },
  label: { ...Type.body, fontFamily: Font.medium, fontSize: fz(16), color: Colors.ink, flex: 1 },
  missedTag: { paddingHorizontal: sz(8), height: sz(24), borderRadius: Radius.sm, backgroundColor: Colors.amber.bg, justifyContent: 'center' },
  missedText: { fontFamily: Font.semibold, fontSize: fz(12), color: Colors.amber.fg },
  box: {
    width: sz(26),
    height: sz(26),
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  boxFill: { backgroundColor: Colors.accent },
});
