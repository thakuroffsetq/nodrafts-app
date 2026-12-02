import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BigButton } from '@/components/big-button';
import { ChecklistCard } from '@/components/checklist-card';
import { ConfirmSheet } from '@/components/confirm-sheet';
import { Icon } from '@/components/icon';
import { Illo, type IlloName } from '@/components/illo';
import { Appear } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { ReportSheet } from '@/components/report-sheet';
import { Sheet } from '@/components/sheet';
import { BED, CHECKLIST, CLEAN_TYPE, STATUS, allChecked, isDone, noneChecked, type IconName } from '@/components/status';
import { StickyBar, stickyScroll } from '@/components/sticky-bar';
import { Tag } from '@/components/tag';
import { usePlay } from '@/components/use-play';
import { BlurHost, BlurTarget } from '@/components/blur-target';
import { Colors, COMPACT, Font, fz, MaxWidth, nf, Radius, shadow, shadowSm, Space, sz, type Tint, Type } from '@/constants/theme';
import type { IssueReport, RoomStatus } from '@/data/types';
import { useI18n } from '@/i18n';
import { api } from '@/services/api';
import { haptic } from '@/services/haptics';
import { useApp } from '@/state/app-context';
import { useCelebration } from '@/state/celebration';
import { useFitScroll } from '@/hooks/use-fit-scroll';

/**
 * One room, one big button. The button changes as the job moves on:
 *   To clean → [▶ Start] → Cleaning → [✓ Done] → Clean
 */
export default function RoomScreen() {
  const fit = useFitScroll();
  // Small screens: if the page would still need scrolling, tighten the checklist once (never back — no flip-flopping)
  const [dense, setDense] = useState(false);
  if (fit.overflows && !dense) setDense(true);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useI18n();
  const { rooms, setRoomStatus, setRoomChecks } = useApp();
  const celebration = useCelebration();
  const insets = useSafeAreaInsets();
  const room = rooms.find((r) => r.id === id);

  const [busy, setBusy] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Accidental Start: an Undo bar for a few seconds, and later "tap the timer to stop" until a task is ticked.
  const [undoShown, setUndoShown] = useState(0); // 0 = hidden, else a key that restarts the bar
  const [stopAsk, setStopAsk] = useState(false);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(undoTimer.current), []);
  const [backTaps, backTap] = usePlay();
  const [scrollY] = useState(() => new Animated.Value(0));
  const elapsed = useElapsed(room?.status === 'in_progress' ? room.startedAt : undefined);

  if (!room) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <BigButton label={t('common.back')} icon="arrow-left" onPress={() => router.back()} />
      </View>
    );
  }

  const s = STATUS[room.status];
  const ct = CLEAN_TYPE[room.cleanType];

  const change = async (next: RoomStatus) => {
    setBusy(true);
    try {
      await setRoomStatus(room.id, next);
      if (next === 'clean') {
        // Hand off to the app-level celebration, and go back to Rooms underneath it —
        // when it ends, the coin flies into the Rooms progress pill.
        const before = rooms.filter((r) => r.id !== room.id && isDone(r.status)).length;
        celebration.start({
          title: t('room.nice'),
          subtitle: `${t('room.title', { n: room.number })} · ${t('status.clean')}`,
          progress: t('rooms.progress', { done: before + 1, total: rooms.length }),
          fromDone: before,
          toDone: before + 1,
        });
        router.back();
      }
    } finally {
      setBusy(false);
    }
  };

  // no saved ticks: finished rooms count as fully done, everything else starts empty
  const checks = room.checks ?? (isDone(room.status) ? allChecked() : noneChecked());
  const unticked = CHECKLIST.filter((_, i) => !checks[i]);

  /** Done: if something is unticked, confirm first (finishing is still allowed). */
  const finish = () => {
    if (unticked.length) {
      haptic.warning();
      setConfirmOpen(true);
    } else change('clean');
  };

  const toggle = (i: number) => {
    const next = checks.map((c, j) => (j === i ? !c : c));
    // all 5 done → a little success after the tick's snap
    if (next.every(Boolean) && !checks.every(Boolean)) setTimeout(() => haptic.success(), 140);
    setRoomChecks(room.id, next);
  };

  const report = async (r: IssueReport) => {
    await api.reportIssue(room.id, r);
    haptic.success();
    setToast(t('room.reported'));
    setTimeout(() => setToast(null), 2200);
  };

  /** Start cleaning, then offer Undo for UNDO_MS in case it was a slip of the thumb. */
  const start = async () => {
    await change('in_progress');
    clearTimeout(undoTimer.current);
    setUndoShown(Date.now());
    undoTimer.current = setTimeout(() => setUndoShown(0), UNDO_MS);
  };
  /** Back to "To clean" as if Start was never tapped (timer and ticks cleared). */
  const unstart = () => {
    clearTimeout(undoTimer.current);
    setUndoShown(0);
    setStopAsk(false);
    haptic.soft();
    change('dirty');
  };
  // Stopping is only offered while nothing is ticked — once work is recorded, it can't be thrown away by accident.
  const canStop = room.status === 'in_progress' && !checks.some(Boolean);

  const primary = (() => {
    switch (room.status) {
      case 'dirty':
        return <BigButton size="xl" label={t('room.start')} icon="play" onPress={start} loading={busy} />;
      case 'in_progress':
        return <BigButton size="xl" variant="success" label={t('room.finish')} icon="check" onPress={finish} loading={busy} />;
      case 'dnd':
        return <BigButton size="lg" label={t('room.dndOff')} icon="door-open" onPress={() => change('dirty')} loading={busy} />;
      case 'clean':
        return <BigButton size="lg" variant="secondary" label={t('room.restart')} icon="restore" onPress={() => change('dirty')} loading={busy} />;
      default:
        return null;
    }
  })();

  const ctaH = room.status === 'dirty' || room.status === 'in_progress' ? sz(76) : sz(62);

  const doneMsg = room.status === 'clean' ? 'room.finished' : room.status === 'inspected' ? 'room.inspected' : room.status === 'dnd' ? 'room.waitingDnd' : null;

  return (
    <BlurHost>
      <View style={styles.root}>
        <BlurTarget style={{ flex: 1 }}>
          <Animated.ScrollView
            {...fit.props}
            showsVerticalScrollIndicator={false}
            onScroll={stickyScroll(scrollY)}
            scrollEventThrottle={16}
            contentContainerStyle={[styles.scroll, { paddingTop: insets.top + Space.md }]}>
            <View style={[styles.inner, { gap: Space.md }]}>
              {/* Hero: one calm card — the number, ONE status pill (with the live time while cleaning),
                  and the room facts as plain text. Stop lives in the bottom bar, not here. */}
              <View style={[styles.hero, shadow]}>
                <Appear key={`bg-${room.status}`} from="fade" duration={450} style={StyleSheet.absoluteFill}>
                  <LinearGradient colors={[s.tint.bg, Colors.white]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
                </Appear>
                <View style={styles.heroTop}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.heroLabelRow}>
                      {/* back lives in the card — no separate bar row, and it gets proper room from the screen edge */}
                      <PressableScale
                        onPressIn={backTap}
                        onPress={() => router.back()}
                        style={[styles.back, shadowSm]}
                        accessibilityRole="button"
                        accessibilityLabel={t('common.back')}>
                        <Icon name="arrow-left" size={sz(22)} color={Colors.ink} play={backTaps} />
                      </PressableScale>
                      <Text style={[styles.heroLabel, { marginLeft: Space.xs }]}>{t('room.title', { n: '' }).trim().toUpperCase()}</Text>
                      {room.rush && (
                        <View style={styles.rush}>
                          <Icon name="fire" size={sz(15)} color={Colors.rose.fg} loop />
                          <Text style={styles.rushText}>{t('rooms.first')}</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.numberRow}>
                      <Text style={styles.number}>{room.number}</Text>
                      <Appear key={`tag-${room.status}`} from="scale" duration={300}>
                        {room.status === 'in_progress' ? (
                          // status + live time in one pill
                          <View
                            style={[styles.live, { backgroundColor: s.tint.bg, borderColor: s.tint.border }]}
                            accessibilityLabel={`${t(s.label)}, ${t('room.timer', { m: Math.floor(elapsed / 60) })}`}>
                            <Icon name={s.icon} size={sz(18)} color={s.tint.fg} loop playOnMount />
                            <Text style={[styles.liveLabel, { color: s.tint.fg }]}>{t(s.label)}</Text>
                            <View style={[styles.liveSep, { backgroundColor: s.tint.border }]} />
                            <Text style={[styles.liveTime, { color: s.tint.fg }]}>{formatElapsed(elapsed)}</Text>
                          </View>
                        ) : (
                          <Tag size="md" label={t(s.label)} icon={s.icon} tint={s.tint} playOnMount />
                        )}
                      </Appear>
                    </View>
                  </View>
                  {room.status !== 'in_progress' && <Illo name={ct.illo} size={HERO_ILLO} tint={s.tint} />}
                </View>
                {/* facts: one split pill across the card — each part keeps its colour, blending into the next */}
                <FactBar
                  facts={[
                    { icon: ct.icon, label: t(ct.label), tint: Colors.violet },
                    { icon: BED[room.bed].icon, label: t(BED[room.bed].label), tint: Colors.blue },
                    { icon: 'stairs', label: t('room.floor', { n: room.floor }), tint: Colors.slate },
                  ]}
                />
              </View>

              {room.note ? (
                <View style={styles.note}>
                  <Icon name="note-text-outline" size={sz(20)} color={Colors.amber.fg} />
                  <Text style={styles.noteText}>{room.note}</Text>
                </View>
              ) : null}

              {/* Checklist — shown for every room except Do-not-disturb */}
              {room.status !== 'dnd' && (
                <ChecklistCard dense={dense} checks={checks} locked={room.status === 'dirty'} readOnly={isDone(room.status)} onToggle={toggle} />
              )}

              {doneMsg && (
                <Appear key={`state-${room.status}`} from="up">
                  <View style={[styles.state, { backgroundColor: s.tint.bg, borderColor: s.tint.border }]}>
                    <Illo name={s.illo} size={sz(40)} tint={s.tint} />
                    <Text style={[styles.stateText, { color: s.tint.fg }]}>{t(doneMsg)}</Text>
                  </View>
                </Appear>
              )}
            </View>
          </Animated.ScrollView>
        </BlurTarget>

        {/* Fixed header: back button never scrolls away; room + timer appear once the big number is gone */}
        <StickyBar
          scrollY={scrollY}
          threshold={110}
          title={t('room.title', { n: room.number })}
          subtitle={
            room.status === 'in_progress' ? (
              <View style={styles.barTimer}>
                <View style={styles.timerDot} />
                <Text style={styles.barTimerText}>{formatElapsed(elapsed)}</Text>
              </View>
            ) : (
              <Tag size="sm" label={t(s.label)} icon={s.icon} tint={s.tint} />
            )
          }
          left={
            // only once the card's own back button has scrolled away (most rooms never scroll)
            <Animated.View style={{ opacity: scrollY.interpolate({ inputRange: [50, 80], outputRange: [0, 1], extrapolate: 'clamp' }) }}>
              <PressableScale onPress={() => router.back()} style={[styles.back, shadowSm]} accessibilityRole="button" accessibilityLabel={t('common.back')}>
                <Icon name="arrow-left" size={sz(22)} color={Colors.ink} />
              </PressableScale>
            </Animated.View>
          }
        />

        {/* Main action, pinned to the thumb zone */}
        {/* Bottom action bar: Problem (secondary, neutral) + the one main action */}
        <LinearGradient
          colors={['rgba(246,248,251,0)', Colors.bg, Colors.bg]}
          locations={[0, 0.35, 1]}
          style={[styles.footer, { paddingBottom: insets.bottom + Space.lg }]}
          pointerEvents="box-none">
          <Appear key={`cta-${room.status}`} from="up" distance={14} style={[styles.inner, styles.ctaRow]}>
            <SideButton illo="warning" tint={Colors.rose} label={t('room.problem')} height={ctaH} wide={!primary} onPress={() => setIssueOpen(true)} />
            {/* Do not disturb — only before cleaning starts; always in reach, no scrolling */}
            {room.status === 'dirty' && (
              <SideButton illo="door-hanger" tint={Colors.slate} label={t('room.dndShort')} height={ctaH} onPress={() => change('dnd')} />
            )}
            {/* Stop — only while nothing is ticked; a started-by-mistake room goes back to To clean */}
            {primary && <View style={{ flex: 1 }}>{primary}</View>}
            {canStop && (
              // Far right, after Done — never in Do not disturb's old spot; rose tile + red stop sign, pops in. Always confirms.
              <Appear from="scale" duration={320}>
                <PressableScale
                  onPress={() => {
                    haptic.warning();
                    setStopAsk(true);
                  }}
                  style={[styles.problemBtn, styles.stopBtn, { height: ctaH, width: ctaH, borderRadius: Radius.lg }]}
                  accessibilityRole="button"
                  accessibilityLabel={t('room.stop')}>
                  <View style={styles.stopIcon}>
                    <Icon name="stop" size={sz(22)} color={Colors.white} strokeWidth={2.6} playOnMount />
                  </View>
                  <Text style={[styles.problemText, styles.stopText]} numberOfLines={1}>
                    {t('room.stopShort')}
                  </Text>
                </PressableScale>
              </Appear>
            )}
          </Appear>
        </LinearGradient>

        {/* Problem report */}
        <ReportSheet visible={issueOpen} onClose={() => setIssueOpen(false)} onSend={report} />

        {/* Finish with unticked tasks */}
        <Sheet visible={confirmOpen} onClose={() => setConfirmOpen(false)} title={t('check.missingTitle', { n: unticked.length })}>
          <Text style={styles.confirmSub}>{t('check.missingSub')}</Text>
          <View style={[styles.missing, shadowSm]}>
            {unticked.map((task, i) => (
              <View key={task.key} style={[styles.missingRow, i < unticked.length - 1 && styles.divider]}>
                <Illo name={task.illo} size={sz(40)} tint={Colors.amber} />
                <Text style={styles.missingText}>{t(task.label)}</Text>
              </View>
            ))}
          </View>
          <View style={{ gap: Space.sm, marginTop: Space.xl }}>
            <BigButton
              variant="success"
              label={t('check.finishAnyway')}
              icon="check"
              onPress={() => {
                setConfirmOpen(false);
                change('clean');
              }}
            />
            <BigButton variant="ghost" label={t('check.goBack')} onPress={() => setConfirmOpen(false)} />
          </View>
        </Sheet>

        {/* Undo a Start tapped by mistake — sits just above the action buttons, counts down, then goes */}
        {undoShown !== 0 && canStop && (
          <Appear key={undoShown} from="up" distance={14} style={[styles.undoWrap, { bottom: insets.bottom + Space.lg + ctaH + Space.md }]}>
            <UndoBar label={t('room.startedUndo')} action={t('room.undo')} onUndo={unstart} />
          </Appear>
        )}

        {/* Stop a cleaning started by mistake (only while nothing is ticked) */}
        <ConfirmSheet
          visible={stopAsk}
          onClose={() => setStopAsk(false)}
          icon="stop"
          tint={Colors.rose}
          title={t('room.stopTitle')}
          message={t('room.stopSub', { n: room.number })}
          confirm={{ label: t('room.stop'), icon: 'stop', variant: 'danger', onPress: unstart }}
          cancelLabel={t('room.keepCleaning')}>
          {/* the change, shown as the real status pills: Cleaning → To clean */}
          <View style={styles.stopChange}>
            <View style={{ opacity: 0.55 }}>
              <Tag size="md" label={t(STATUS.in_progress.label)} icon={STATUS.in_progress.icon} tint={STATUS.in_progress.tint} />
            </View>
            <Icon name="arrow-right" size={sz(20)} color={Colors.inkFaint} playOnMount />
            <Tag size="md" label={t(STATUS.dirty.label)} icon={STATUS.dirty.icon} tint={STATUS.dirty.tint} playOnMount />
          </View>
          <Text style={styles.stopNote}>{t('room.stopNote')}</Text>
        </ConfirmSheet>

        {toast && (
          <Appear from="up" distance={16} style={[styles.toastWrap, { bottom: insets.bottom + 120 }]}>
            <View style={styles.toast} pointerEvents="none">
              <Icon name="check-circle" size={sz(20)} color={Colors.glowGreen} playOnMount />
              <Text style={styles.toastText}>{toast}</Text>
            </View>
          </Appear>
        )}
      </View>
    </BlurHost>
  );
}

type FactItem = { icon: IconName; label: string; tint: Tint };

/**
 * Room facts as ONE pill split into parts: { Guest left | 2 Queens | Floor 2 }.
 * The background runs from one part's colour into the next, so it reads as a single object.
 */
function FactBar({ facts }: { facts: FactItem[] }) {
  const n = facts.length;
  return (
    <View style={styles.factBar}>
      <LinearGradient
        colors={facts.map((f) => f.tint.bg) as [string, string, ...string[]]}
        locations={facts.map((_, i) => (n === 1 ? 0 : (i + 0.5) / n)) as [number, number, ...number[]]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      {facts.map((f, i) => (
        // longer labels give up space first, so short ones ("Floor 1") never get cut
        <View key={f.label} style={[styles.factPart, i > 0 && styles.factDivider, { flexShrink: f.label.length }]}>
          <Icon name={f.icon} size={sz(14)} color={f.tint.fg} />
          <Text style={[styles.factText, { color: f.tint.fg }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {f.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const UNDO_MS = 8000;

/** Dark bar: "Cleaning started  [↶ Undo]". Its background is the countdown — a warm fill that drains right → left. */
function UndoBar({ label, action, onUndo }: { label: string; action: string; onUndo: () => void }) {
  const [left] = useState(() => new Animated.Value(1));
  const [taps, tap] = usePlay();
  useEffect(() => {
    const a = Animated.timing(left, { toValue: 0, duration: UNDO_MS, easing: Easing.linear, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [left]);
  return (
    <View style={styles.undo}>
      {/* the time left, as the bar's own background */}
      <Animated.View pointerEvents="none" style={[styles.undoFill, { width: left.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
      <View style={styles.timerDot} />
      <Text style={styles.undoText} numberOfLines={1}>
        {label}
      </Text>
      <PressableScale onPressIn={tap} onPress={onUndo} style={styles.undoBtn} accessibilityRole="button" accessibilityLabel={action}>
        <Icon name="undo" size={sz(20)} color={Colors.night} strokeWidth={2.6} play={taps} />
        <Text style={styles.undoBtnText}>{action}</Text>
      </PressableScale>
    </View>
  );
}

/**
 * Square secondary button beside the main action (Problem, Do not disturb):
 * 3D illustration + a short word, for low literacy. Neutral white so it never reads as a status.
 */
function SideButton({
  illo,
  tint,
  label,
  height,
  wide,
  onPress,
}: {
  illo: IlloName;
  tint: Tint;
  label: string;
  height: number;
  wide?: boolean;
  onPress: () => void;
}) {
  const big = height > sz(70);
  return (
    <PressableScale
      onPress={onPress}
      style={[styles.problemBtn, shadowSm, { height, borderRadius: Radius.lg }, wide ? styles.problemWide : { width: height }]}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <Illo name={illo} size={wide ? sz(26) : big ? sz(28) : sz(24)} tint={tint} />
      <Text style={[styles.problemText, wide && { fontSize: fz(16) }]} numberOfLines={wide ? 1 : 2}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Live seconds since `start`, ticking every second (old app's live counter). */
function useElapsed(start?: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!start) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [start]);
  return start ? Math.max(0, Math.floor((now - start) / 1000)) : 0;
}

/** 754 → "12:34", 4000 → "1:06:40" */
function formatElapsed(sec: number) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

const HERO_ILLO = COMPACT ? sz(66) : sz(76);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  scroll: { paddingHorizontal: Space.lg, paddingBottom: sz(150) },
  inner: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  barTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(6),
    height: sz(26),
    paddingHorizontal: sz(10),
    borderRadius: sz(13),
    backgroundColor: Colors.night,
  },
  barTimerText: { fontFamily: Font.semibold, fontSize: fz(13), color: '#FFC56B', fontVariant: ['tabular-nums'] },
  back: { width: sz(44), height: sz(44), borderRadius: Radius.md, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center' },

  hero: { borderRadius: Radius.xl, padding: Space.lg, paddingLeft: Space.lg + 4, overflow: 'hidden', backgroundColor: Colors.card },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  numberRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: Space.md, rowGap: Space.xs },
  heroLabelRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, minHeight: sz(26) },
  ctaRow: { flexDirection: 'row', alignItems: 'center', gap: sz(10) },
  problemBtn: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.hairline, alignItems: 'center', justifyContent: 'center', gap: 2 },
  stopBtn: { backgroundColor: Colors.rose.bg, borderColor: Colors.rose.border, borderWidth: 1.5, gap: sz(4) },
  stopIcon: { width: sz(32), height: sz(32), borderRadius: Radius.md, backgroundColor: Colors.rose.fg, alignItems: 'center', justifyContent: 'center' },
  stopText: { color: Colors.rose.fg, fontFamily: Font.bold, fontSize: fz(13) },
  problemWide: { flex: 1, flexDirection: 'row', gap: Space.sm },
  problemText: { fontFamily: Font.semibold, fontSize: fz(11), lineHeight: fz(13), color: Colors.inkSoft, textAlign: 'center', paddingHorizontal: 4 },
  heroLabel: { ...Type.overline, color: Colors.inkFaint },
  number: { fontFamily: Font.bold, fontSize: nf(sz(52)), letterSpacing: -2, lineHeight: nf(sz(60)), color: Colors.ink },

  timerDot: { width: sz(7), height: sz(7), borderRadius: 4, backgroundColor: '#FFB547', boxShadow: '0 0 8px #FFB547' } as object,

  factBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: sz(40),
    marginTop: Space.md,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(18,26,40,0.06)',
    overflow: 'hidden',
  },
  // parts may shrink (text shrinks, then ellipsizes) so the bar never runs past the card edge
  factPart: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sz(4),
    paddingHorizontal: sz(6),
  },
  factDivider: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.9)' },
  factText: { fontFamily: Font.semibold, fontSize: fz(13), flexShrink: 1 },
  rush: { flexDirection: 'row', alignItems: 'center', gap: sz(3) },
  rushText: { fontFamily: Font.semibold, fontSize: fz(13), color: Colors.rose.fg },
  live: { flexDirection: 'row', alignItems: 'center', gap: sz(7), height: sz(36), paddingHorizontal: sz(13), borderRadius: Radius.pill, borderWidth: 1 },
  liveLabel: { fontFamily: Font.semibold, fontSize: fz(15) },
  liveSep: { width: 1, height: sz(16) },
  liveTime: { fontFamily: Font.bold, fontSize: fz(15), fontVariant: ['tabular-nums'] },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    backgroundColor: Colors.amber.bg,
    borderWidth: 1,
    borderColor: Colors.amber.border,
    paddingVertical: Space.md,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.lg,
  },
  noteText: { ...Type.bodyStrong, color: Colors.ink, flex: 1 },
  state: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingVertical: Space.md,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  stateText: { ...Type.bodyStrong, flex: 1 },

  actions: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: sz(68), paddingVertical: Space.sm },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  confirmSub: { ...Type.body, color: Colors.inkSoft, marginTop: -Space.md, marginBottom: Space.lg },
  missing: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg },
  missingRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: sz(56) },
  missingText: { ...Type.body, fontFamily: Font.medium, color: Colors.ink, flex: 1 },
  actionText: { ...Type.bodyStrong, color: Colors.ink, flex: 1 },

  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: Space.lg, paddingTop: Space.xxl + Space.lg },

  issueGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  issueCell: { width: '30%', flexGrow: 1 },
  issue: {
    height: sz(124),
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    padding: Space.sm,
  },
  issueText: { ...Type.caption, fontFamily: Font.semibold, fontSize: fz(14), color: Colors.ink, textAlign: 'center' },

  toastWrap: { position: 'absolute', alignSelf: 'center' },
  stopChange: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: Space.sm, marginTop: Space.sm },
  stopNote: { ...Type.callout, color: Colors.inkFaint, textAlign: 'center', marginTop: Space.xs },
  undoWrap: { position: 'absolute', left: Space.lg, right: Space.lg, alignItems: 'center' },
  undo: {
    width: '100%',
    maxWidth: MaxWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    paddingLeft: Space.lg,
    paddingRight: sz(6),
    height: sz(60),
    borderRadius: Radius.pill,
    backgroundColor: Colors.night,
    overflow: 'hidden',
  },
  undoText: { flex: 1, fontFamily: Font.semibold, fontSize: fz(16), color: Colors.white },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(6),
    height: sz(48),
    paddingHorizontal: Space.lg,
    borderRadius: Radius.pill,
    backgroundColor: '#FFC56B',
  },
  undoBtnText: { fontFamily: Font.bold, fontSize: fz(16), color: Colors.night },
  undoFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,197,107,0.26)' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    backgroundColor: Colors.night,
    paddingHorizontal: Space.xl,
    height: sz(52),
    borderRadius: Radius.pill,
  },
  toastText: { fontFamily: Font.semibold, fontSize: fz(16), color: Colors.white },
});
