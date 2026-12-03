import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Reanimated, { FadeIn, FadeInDown, LayoutAnimationConfig } from 'react-native-reanimated';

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
 *
 * Motion (calm, explains the change — no celebration): the circle fills and ✓ pops in, then the task
 * dissolves — fades, blurs (web) and shrinks a little while its space closes, so the rows below glide up and
 * the card never grows mid-animation. Tasks coming back (unticked) fade in; the fold arrow turns.
 */
const TICK_MS = 260; // the filled tick is shown this long before the task starts to leave
const EXIT_MS = 300; // dissolve + close the gap
// the blur is a web style (CSS filter); phones get the same dissolve without it (fade + shrink + collapse)
const CAN_BLUR = Platform.OS === 'web';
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
  // the task currently dissolving out of 'to do' — already counted as completed, so the fold row can
  // grow in WHILE the task collapses (one smooth change in height, no jump at the end)
  const [leaving, setLeaving] = useState<string | null>(null);

  const todo = CHECKLIST.map((task, i) => ({ task, i })).filter(({ i }) => !isOn(i));
  const finished = CHECKLIST.map((task, i) => ({ task, i })).filter(({ i }) => isOn(i));
  const doneCount = finished.length + (leaving && !finished.some((f) => f.task.key === leaving) ? 1 : 0);

  const headline = locked ? t('check.tasks', { n: total }) : left === 0 ? t('check.allDone') : left === 1 ? t('check.leftOne') : t('check.left', { n: left });

  return (
    // rows already on screen when the card first appears don't play their fade-in
    <LayoutAnimationConfig skipEntering>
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
            <Reanimated.View key={task.key} entering={FadeInDown.duration(220)}>
            <TaskRow
              big
              label={t(task.label)}
              illo={task.illo}
              on={false}
              disabled={locked || readOnly}
              dim={locked}
              dense={dense}
              onLeaveStart={() => setLeaving(task.key)}
              onPress={() => {
                setLeaving(null);
                onToggle(i);
              }}
            />
            </Reanimated.View>
          ))}
        </View>
      )}

      {/* finished: folded away */}
      {doneCount > 0 && (
        // grows in over the same time as a task collapses when it's the first one done
        <Grow animate={finished.length === 0}>
          <PressableScale
            feedback={false}
            onPress={() => {
              haptic.select();
              setOpen((o) => !o);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            style={styles.foldRow}>
            <Text style={styles.foldText}>{t('check.completed', { n: doneCount })}</Text>
            <Chevron open={open} />
          </PressableScale>
          {open && (
            <View>
              {finished.map(({ task, i }) => (
                <Reanimated.View key={task.key} entering={FadeIn.duration(200)}>
                <TaskRow
                  label={t(task.label)}
                  illo={task.illo}
                  on
                  disabled={readOnly}
                  dim={false}
                  dense={dense}
                  onPress={() => onToggle(i)}
                />
                </Reanimated.View>
              ))}
            </View>
          )}
        </Grow>
      )}
    </View>
    </LayoutAnimationConfig>
  );
}

/** Wraps the fold row; with `animate`, it grows from 0 to its height on mount (same timing as a task's exit). */
function Grow({ animate, children }: { animate: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const [first] = useState(() => animate && !reduced);
  const [v] = useState(() => new Animated.Value(first ? 0 : 1));
  const [h, setH] = useState(0);
  useEffect(() => {
    if (first && h > 0) Animated.timing(v, { toValue: 1, duration: EXIT_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  }, [first, h, v]);
  if (!first) return <View>{children}</View>;
  return (
    <Animated.View style={{ height: h ? v.interpolate({ inputRange: [0, 1], outputRange: [0, h] }) : 0, opacity: v, overflow: 'hidden' }}>
      {/* measured at full size, off-flow, then revealed */}
      <View onLayout={(e) => !h && setH(e.nativeEvent.layout.height)}>{children}</View>
    </Animated.View>
  );
}

/** Fold arrow: turns smoothly between closed (⌄) and open (⌃). */
function Chevron({ open }: { open: boolean }) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    if (reduced) v.setValue(open ? 1 : 0);
    else Animated.timing(v, { toValue: open ? 1 : 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [open, v, reduced]);
  return (
    <Animated.View style={{ transform: [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
      <Icon name="chevron-down" size={sz(18)} color={Colors.inkSoft} />
    </Animated.View>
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
  onLeaveStart,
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
  /** called when a ticked task starts to dissolve out of the list */
  onLeaveStart?: () => void;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  // `fill` animates the circle: 0 = empty, 1 = green with ✓. Ticking plays it first, then the task moves.
  const [fill] = useState(() => new Animated.Value(on ? 1 : 0));
  const [out] = useState(() => new Animated.Value(0)); // 0 = in place, 1 = dissolved and collapsed
  const [h, setH] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fill.setValue(on ? 1 : 0);
  }, [on, fill]);
  const press = () => {
    if (busy) return;
    if (on) {
      haptic.soft(); // unticking is a barely-there undo
      onPress();
      return;
    }
    haptic.snap(); // ticking clicks into place
    if (reduced) return onPress();
    setBusy(true);
    Animated.timing(fill, { toValue: 1, duration: 200, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
    setTimeout(() => {
      if (!big || !h) {
        setBusy(false);
        onPress();
        return;
      }
      // dissolve: fade + blur + slight shrink, while the row's space closes
      onLeaveStart?.();
      Animated.timing(out, { toValue: 1, duration: EXIT_MS, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start(() => {
        setBusy(false);
        out.setValue(0);
        onPress();
      });
    }, TICK_MS);
  };
  const exiting = busy && big && h > 0;
  const exitStyle = exiting
    ? {
        height: out.interpolate({ inputRange: [0, 1], outputRange: [h, 0] }),
        paddingBottom: out.interpolate({ inputRange: [0, 1], outputRange: [Space.sm, 0] }), // the gap closes too
        opacity: out.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.15, 0] }),
        transform: [{ scale: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] }) }],
        overflow: 'hidden' as const,
        ...(CAN_BLUR ? { filter: out.interpolate({ inputRange: [0, 1], outputRange: ['blur(0px)', 'blur(6px)'] }) } : null),
      }
    : null;
  const row = (
    <PressableScale
      feedback={false}
      disabled={disabled}
      onPress={press}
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
      <View style={[styles.circle, big && !dim && styles.circleBig]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.circleFill, { opacity: fill, transform: [{ scale: fill }] }]} />
        <Animated.View style={{ opacity: fill, transform: [{ scale: fill.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.3, 1.2, 1] }) }] }}>
          <Icon name="check" size={sz(14)} color={Colors.white} strokeWidth={3.2} />
        </Animated.View>
      </View>
    </PressableScale>
  );
  if (!big) return row;
  // big rows carry their own bottom gap, so collapsing the wrapper closes the gap too
  return (
    <Animated.View style={[styles.bigWrap, exitStyle as object]} onLayout={(e) => !busy && setH(e.nativeEvent.layout.height)}>
      {row}
    </Animated.View>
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
  todoList: { marginTop: Space.md },
  bigWrap: { paddingBottom: Space.sm },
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
  circleFill: { backgroundColor: Colors.green.fg, borderRadius: 999, margin: -2 },
  foldRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: sz(48), marginTop: Space.xs },
  foldText: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.inkSoft },
});
