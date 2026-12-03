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
 * The 5-task cleaning checklist, focused on what's LEFT:
 *  - a plain headline ("1 task left") + "4 of 5", and one progress segment per task;
 *  - tasks still to do are big outlined rows; finished ones fold into "Completed · n" (tap to open,
 *    and a task can be unticked there).
 * `locked` = room not started: all tasks shown, faded, not tappable.
 * `readOnly` = room finished: "All tasks done", the list folded.
 * Done is always allowed — unticked tasks get a confirm step on the room screen.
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
  const left = total - done;
  const [open, setOpen] = useState(false);

  const todo = CHECKLIST.map((task, i) => ({ task, i })).filter(({ i }) => !isOn(i));
  const finished = CHECKLIST.map((task, i) => ({ task, i })).filter(({ i }) => isOn(i));

  const headline = locked ? t('check.tasks', { n: total }) : left === 0 ? t('check.allDone') : left === 1 ? t('check.leftOne') : t('check.left', { n: left });

  return (
    <View style={[styles.card, shadowSm]}>
      <View style={styles.head}>
        <Text style={styles.title}>{headline}</Text>
        <Text style={[styles.count, left === 0 && !locked && { color: Colors.green.fg }]}>{t('check.of', { done, total })}</Text>
      </View>

      {/* one segment per task, in checklist order */}
      <View style={styles.segments}>
        {CHECKLIST.map((task, i) => (
          <Segment key={task.key} on={isOn(i)} />
        ))}
      </View>
      {locked && <Text style={styles.hint}>{t('check.locked')}</Text>}

      {/* what's left: big, easy to hit */}
      {todo.length > 0 && (
        <View style={styles.todoList}>
          {todo.map(({ task, i }) => (
            <TaskRow
              key={task.key}
              big
              label={t(task.label)}
              illo={task.illo}
              on={false}
              disabled={locked || readOnly}
              dim={locked}
              dense={dense}
              onPress={() => onToggle(i)}
            />
          ))}
        </View>
      )}

      {/* finished: folded away */}
      {finished.length > 0 && (
        <>
          <PressableScale
            feedback={false}
            onPress={() => {
              haptic.select();
              setOpen((o) => !o);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            style={styles.foldRow}>
            <Text style={styles.foldText}>{t('check.completed', { n: finished.length })}</Text>
            <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}>
              <Icon name="chevron-down" size={sz(18)} color={Colors.inkSoft} />
            </View>
          </PressableScale>
          {open && (
            <View>
              {finished.map(({ task, i }) => (
                <TaskRow
                  key={task.key}
                  label={t(task.label)}
                  illo={task.illo}
                  on
                  disabled={readOnly}
                  dim={false}
                  dense={dense}
                  onPress={() => onToggle(i)}
                />
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

/** One progress segment; fills green when its task is ticked. */
function Segment({ on }: { on: boolean }) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    if (reduced) v.setValue(on ? 1 : 0);
    else Animated.timing(v, { toValue: on ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [on, v, reduced]);
  return (
    <View style={styles.segment}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.segmentOn, { opacity: v }]} />
    </View>
  );
}

function TaskRow({
  big = false,
  label,
  illo,
  on,
  disabled,
  dim,
  dense,
  onPress,
}: {
  /** a task still to do: outlined card row */
  big?: boolean;
  label: string;
  illo: IlloName;
  on: boolean;
  disabled: boolean;
  /** faded look for 'not started yet' */
  dim: boolean;
  dense: boolean;
  onPress: () => void;
}) {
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
      style={[big ? styles.bigRow : styles.row, big && dense && styles.bigRowDense, dim && { opacity: 0.5 }]}>
      <View style={[styles.tile, big && !dim && styles.tileBig]}>
        <Illo name={illo} size={big ? sz(38) : sz(32)} tint={big && !dim ? Colors.green : Colors.slate} bare />
      </View>
      <Text style={[styles.label, big ? styles.labelBig : { color: Colors.inkSoft }]} numberOfLines={1}>
        {label}
      </Text>
      {/* round checkbox: outlined while to do, filled green with ✓ once done */}
      <View style={[styles.circle, big && !dim && styles.circleBig, on && styles.circleOn]}>
        {on && <Icon name="check" size={sz(14)} color={Colors.white} strokeWidth={3.2} />}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg, paddingTop: Space.lg, paddingBottom: Space.sm },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: Space.sm },
  title: { ...Type.headline, color: Colors.ink, flex: 1 },
  count: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.inkSoft, fontVariant: ['tabular-nums'] },
  segments: { flexDirection: 'row', gap: sz(5), marginTop: Space.md },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Colors.trackSoft, overflow: 'hidden' },
  segmentOn: { backgroundColor: Colors.green.fg, borderRadius: 3 },
  hint: { ...Type.caption, color: Colors.inkFaint, marginTop: Space.sm },
  todoList: { gap: Space.sm, marginTop: Space.md },
  bigRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    minHeight: sz(64),
    paddingHorizontal: Space.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.green.border,
    backgroundColor: Colors.card,
  },
  bigRowDense: { minHeight: Math.max(48, sz(54)) },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, height: sz(48), paddingHorizontal: Space.md },
  tile: { width: sz(40), height: sz(40), borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  tileBig: { backgroundColor: Colors.green.bg },
  label: { ...Type.body, fontFamily: Font.medium, fontSize: fz(16), flex: 1, color: Colors.ink },
  labelBig: { fontFamily: Font.semibold, color: Colors.ink },
  circle: { width: sz(26), height: sz(26), borderRadius: sz(13), borderWidth: 2, borderColor: Colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  circleBig: { width: sz(30), height: sz(30), borderRadius: sz(15), borderColor: Colors.green.fg },
  circleOn: { backgroundColor: Colors.green.fg, borderColor: Colors.green.fg },
  foldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: sz(48), marginTop: Space.xs },
  foldText: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.inkSoft },
});
