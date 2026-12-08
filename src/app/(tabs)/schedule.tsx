import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Appear } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { usePlay } from '@/components/use-play';
import { ScreenHeader } from '@/components/screen-header';
import { MonthSheet } from '@/components/month-sheet';
import { DayShiftsSheet, fmtDur, ShiftCard, toMin } from '@/components/shift-timeline';
import { Bone, ListSkeleton, Shimmer } from '@/components/skeleton';
import { stickyScroll } from '@/components/sticky-bar';
import { Frosted } from '@/components/frosted';
import { TAB_BAR_SPACE, TabBarBackdrop } from '@/components/tab-bar';
import { Tag } from '@/components/tag';
import { BlurHost, BlurTarget } from '@/components/blur-target';
import { Colors, Font, fz, hexA, MaxWidth, Radius, shadow, shadowSm, Space, sz, Type } from '@/constants/theme';
import { toISODate } from '@/data/mock';
import type { Shift } from '@/data/types';
import { localeTag, useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { api } from '@/services/api';
import { haptic } from '@/services/haptics';
import { useApp } from '@/state/app-context';
import { useFitScroll } from '@/hooks/use-fit-scroll';

/** "When do I work today?" first, then a simple list for the week. */
const WEEK_H = sz(64); // pinned week switcher row
const FOLD = 2; // shift cards shown per day before "View all"
const PANEL_FADE = 8; // soft bottom edge of the pinned panel
const PIN_TOP = sz(8); // gap above the pinned week switcher (no title in the pinned header)

export default function ScheduleScreen() {
  const fit = useFitScroll();
  const { t, lang } = useI18n();
  const { user, hotels } = useApp();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [today] = useState(() => new Date());
  // a live clock for the Today card ("2 h 55 min left", Now → Next → Done): ticks every 30 s
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const [scrollY] = useState(() => new Animated.Value(0));
  const scrollRef = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const [topH, setTopH] = useState(110);
  const [weekY, setWeekY] = useState(260);
  /** scroll position where the week switcher reaches its pinned spot */
  const weekAt = topH + weekY - PIN_TOP;
  const [weekPinned, setWeekPinned] = useState(false);
  // crisp: the pinned copy is either fully there or not (never half-faded)
  const weekIn = scrollY.interpolate({ inputRange: [weekAt - 0.5, weekAt], outputRange: [0, 1], extrapolate: 'clamp' });
  // pin/unpin the week switcher (state only changes on crossing → no re-render while scrolling)
  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      const pin = value >= weekAt;
      setWeekPinned((was) => {
        if (was !== pin) haptic.soft();
        return pin;
      });
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, weekAt]);
  const [prevTaps, prevTap] = usePlay();
  const [dir, setDir] = useState<'left' | 'right'>('right');
  const [nextTaps, nextTap] = usePlay();
  // tap a day → its shifts in a sheet (the day is kept while the sheet animates closed)
  const [sheetDay, setSheetDay] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // tap "This week" → the whole month; tap a day there → jump to its week
  const [monthOpen, setMonthOpen] = useState(false);
  const pickDay = (d: Date) => {
    haptic.select();
    const weekStartOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate() - x.getDay());
    const offset = Math.round((weekStartOf(d).getTime() - weekStartOf(today).getTime()) / (7 * 86_400_000));
    setDir(offset < weekOffset ? 'left' : 'right');
    setWeekOffset(offset);
    setMonthOpen(false);
  };
  // busy days show 2 shift cards, "View all" unfolds the rest in place
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const toggleDay = (iso: string) => {
    haptic.select();
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(iso)) next.delete(iso);
      else next.add(iso);
      return next;
    });
  };
  const openDay = (iso: string) => {
    haptic.tap();
    setSheetDay(iso);
    setSheetOpen(true);
  };

  useEffect(() => {
    if (user)
      api.shifts(user.id).then((list) => {
        setShifts(list);
        setLoaded(true);
      });
  }, [user]);

  const todayISO = toISODate(today);
  const tomorrowISO = toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1));
  const shiftsOn = (iso: string) => shifts.filter((x) => x.date === iso).sort((a, b) => a.start.localeCompare(b.start));
  const nowDate = new Date(nowMs);
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();

  const days = useMemo(() => {
    const start = new Date(today);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - start.getDay() + weekOffset * 7);
    return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [weekOffset, today]);

  const hotelOf = (id: string) => hotels.find((h) => h.id === id);
  const fmtTime = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString(localeTag(lang), { hour: 'numeric', minute: '2-digit' });
  };
  const hours = (s: Shift) => {
    const [sh, sm] = s.start.split(':').map(Number);
    const [eh, em] = s.end.split(':').map(Number);
    return Math.round(((eh * 60 + em - sh * 60 - sm) / 60) * 10) / 10;
  };

  // farther weeks (reachable from the month calendar) are named by their dates, not "Next week"
  const weekLabel: StringKey | null = weekOffset === 0 ? 'schedule.thisWeek' : weekOffset === 1 ? 'schedule.nextWeek' : weekOffset === -1 ? 'schedule.lastWeek' : null;
  const weekTotal = days.reduce((sum, d) => sum + shiftsOn(toISODate(d)).reduce((a, x) => a + hours(x), 0), 0);
  const fmtDay = (d: Date) => d.toLocaleDateString(localeTag(lang), { month: 'short', day: 'numeric' });

  const sheetShifts = sheetDay ? shiftsOn(sheetDay) : [];
  const sheetTitle = sheetDay
    ? (() => {
        const [y, m, dd] = sheetDay.split('-').map(Number);
        const d = new Date(y, m - 1, dd);
        const s2 = d.toLocaleDateString(localeTag(lang), { weekday: 'long', month: 'short', day: 'numeric' });
        return s2.charAt(0).toUpperCase() + s2.slice(1);
      })()
    : '';

  const panelAt = weekAt;
  // the fade never starts before scroll 0 — with no Today card the week sits right under the title,
  // so an unclamped start made the pinned header show half-faded over the page at rest
  const panelIn = scrollY.interpolate({ inputRange: [Math.max(0, panelAt - 24), Math.max(1, panelAt)], outputRange: [0, 1], extrapolate: 'clamp' });

  // This week ‹ › — rendered in the page, and again pinned under the pill once it reaches the top
  const weekBar = (
    <View style={styles.weekBar}>
      <PressableScale
        onPressIn={prevTap}
        onPress={() => {
          haptic.select();
          setDir('left');
          setWeekOffset((w) => w - 1);
        }}
        feedback={false}
        style={[styles.arrow, shadowSm]}
        accessibilityRole="button"
        accessibilityLabel="Previous week">
        <Icon name="chevron-left" size={sz(26)} color={Colors.ink} play={prevTaps} />
      </PressableScale>
      <PressableScale
        onPress={() => {
          haptic.tap();
          setMonthOpen(true);
        }}
        style={styles.weekTitle}
        accessibilityRole="button"
        accessibilityLabel={t('schedule.openMonth')}>
        <View style={styles.weekLabelRow}>
          <Text style={styles.weekLabel}>{weekLabel ? t(weekLabel) : `${fmtDay(days[0])} – ${fmtDay(days[6])}`}</Text>
          <Icon name="chevron-down" size={sz(18)} color={Colors.inkSoft} strokeWidth={2.4} />
        </View>
        <Text style={styles.weekSub}>
          {weekLabel ? `${fmtDay(days[0])} – ${fmtDay(days[6])} · ` : ''}
          {t('schedule.hours', { h: weekTotal })}
        </Text>
      </PressableScale>
      <PressableScale
        onPressIn={nextTap}
        onPress={() => {
          haptic.select();
          setDir('right');
          setWeekOffset((w) => w + 1);
        }}
        feedback={false}
        style={[styles.arrow, shadowSm]}
        accessibilityRole="button"
        accessibilityLabel="Next week">
        <Icon name="chevron-right" size={sz(26)} color={Colors.ink} play={nextTaps} />
      </PressableScale>
    </View>
  );

  return (
    <BlurHost>
      <View style={styles.root}>
        <BlurTarget style={{ flex: 1 }}>
          <Animated.ScrollView
            {...fit.props}
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            onScroll={stickyScroll(scrollY)}
            scrollEventThrottle={16}
            // Always leave enough room below to scroll the week switcher up to its pinned spot,
            // even when a week has few shifts (otherwise it could never pin).
            contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE, minHeight: winH + weekAt + 1 }}>
            <View onLayout={(e) => setTopH(e.nativeEvent.layout.height)}>
              <ScreenHeader title={t('schedule.title')} />
            </View>

            <View style={styles.body}>
              {!loaded ? (
                // loading: placeholders shaped like the Today card, week bar and day list
                <Shimmer>
                  <Bone h={sz(210)} r={sz(32)} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Space.xl }}>
                    <Bone w={sz(52)} h={sz(52)} r={sz(26)} />
                    <View style={{ alignItems: 'center', gap: sz(6) }}>
                      <Bone w={sz(110)} h={sz(18)} />
                      <Bone w={sz(150)} h={sz(11)} />
                    </View>
                    <Bone w={sz(52)} h={sz(52)} r={sz(26)} />
                  </View>
                  <View style={{ marginTop: Space.xl }}>
                    <ListSkeleton rows={6} avatar={52} round={false} />
                  </View>
                </Shimmer>
              ) : (
                <>

                  {/* Week switcher */}
                  <View onLayout={(e) => setWeekY(e.nativeEvent.layout.y)}>{weekBar}</View>

                  {/* Days */}
                  <Appear key={weekOffset} from={dir} distance={24} duration={280} style={[styles.list, shadow]}>
                    {days.map((d, i) => {
                      const iso = toISODate(d);
                      const list = shiftsOn(iso);
                      const isToday = iso === todayISO;
                      const past = iso < todayISO;
                      const name = isToday
                        ? t('schedule.today')
                        : iso === tomorrowISO
                          ? t('schedule.tomorrow')
                          : d.toLocaleDateString(localeTag(lang), { weekday: 'long' });
                      const total = list.reduce((a, x) => a + toMin(x.end) - toMin(x.start), 0);
                      return (
                        // each shift is a calendar-style card; busy days fold after FOLD with "View all"
                        <View
                          key={iso}
                          style={[styles.day, i < 6 && styles.divider, list.length > 0 && { alignItems: 'flex-start' }, past && { opacity: 0.45 }]}>
                          <View style={[styles.dateBox, isToday && styles.dateBoxToday]}>
                            <Text style={[styles.dateDow, isToday && { color: hexA(Colors.white, 0.75) }]}>
                              {d.toLocaleDateString(localeTag(lang), { weekday: 'short' }).toUpperCase().replace('.', '')}
                            </Text>
                            <Text style={[styles.dateNum, isToday && { color: Colors.white }]}>{d.getDate()}</Text>
                          </View>
                          <View style={{ flex: 1, gap: sz(7) }}>
                            <View style={styles.dayHead}>
                              <Text style={styles.dayName} numberOfLines={1}>
                                {name.charAt(0).toUpperCase() + name.slice(1)}
                              </Text>
                              {/* right-aligned, in the same spot as a working day's hours */}
                              {list.length === 0 && <Tag size="sm" icon="sofa-outline" label={t('schedule.off')} tint={Colors.green} style={{ marginLeft: 'auto' }} />}
                              {list.length > 0 && (
                                <View style={styles.dayTotal}>
                                  <Text style={styles.dayTotalText}>{fmtDur(total)}</Text>
                                </View>
                              )}
                            </View>
                            {list.length > 0 && (
                              <>
                                {/* calendar-style cards, one per shift; tap one for the day's breaks and moves */}
                                {(list.length > FOLD && !expanded.has(iso) ? list.slice(0, FOLD) : list).map((x) => (
                                  <ShiftCard
                                    key={x.id}
                                    shift={x}
                                    hotel={hotelOf(x.hotelId)}
                                    nowMin={isToday ? nowMin : undefined}
                                    onPress={() => openDay(iso)}
                                  />
                                ))}
                                {list.length > FOLD && (
                                  <PressableScale onPress={() => toggleDay(iso)} style={styles.viewAll} accessibilityRole="button">
                                    <Text style={styles.viewAllText}>
                                      {expanded.has(iso) ? t('schedule.showLess') : t('schedule.viewAll', { n: list.length })}
                                    </Text>
                                    <Icon name={expanded.has(iso) ? 'chevron-up' : 'chevron-down'} size={sz(16)} color={Colors.inkSoft} />
                                  </PressableScale>
                                )}
                              </>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </Appear>
                </>
              )}
            </View>
          </Animated.ScrollView>
        </BlurTarget>
        {/* soft blur behind the floating tab bar */}
        <TabBarBackdrop />
        {/* One frosted panel behind the pinned title + week switcher (appears as the week reaches the top) */}
        {/* thin soft edge only: a deep fade would wash out the first day of the week under the pinned switcher */}
        <Frosted fade="bottom" fadePx={PANEL_FADE + 4} opacity={panelIn} style={[styles.panel, { height: insets.top + PIN_TOP + WEEK_H + sz(10) + PANEL_FADE }]} />

        <MonthSheet
          visible={monthOpen}
          onClose={() => setMonthOpen(false)}
          today={today}
          weekStart={days[0]}
          shifts={shifts}
          hotels={hotels}
          onPickDay={pickDay}
        />
        <DayShiftsSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title={sheetTitle} shifts={sheetShifts} hotelOf={hotelOf} fmtTime={fmtTime} />
        {weekPinned && (
          // full-width layer that centres the switcher in the same column as the page (wide screens / web)
          <Animated.View pointerEvents="box-none" style={[styles.weekPinned, { top: insets.top + PIN_TOP, opacity: weekIn }]}>
            <View style={styles.weekPinnedInner}>{weekBar}</View>
          </Animated.View>
        )}
      </View>
    </BlurHost>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  body: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center', paddingHorizontal: Space.lg, gap: Space.xl },



  weekBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: sz(52), height: sz(52), borderRadius: Radius.md, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center' },
  weekTitle: { alignItems: 'center', gap: 2, paddingHorizontal: Space.sm, paddingVertical: sz(4), borderRadius: Radius.md },
  weekLabelRow: { flexDirection: 'row', alignItems: 'center', gap: sz(4) },
  weekLabel: { ...Type.headline, color: Colors.ink },
  weekSub: { ...Type.caption, color: Colors.inkSoft },

  list: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg },
  day: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingVertical: Space.md, minHeight: sz(76) },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  dateBox: {
    width: sz(52),
    height: sz(56),
    borderRadius: Radius.md,
    backgroundColor: Colors.cardAlt,
    borderWidth: 1,
    borderColor: Colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBoxToday: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  dateDow: { fontFamily: Font.semibold, fontSize: fz(11), letterSpacing: 0.6, color: Colors.inkFaint },
  dateNum: { fontFamily: Font.bold, fontSize: fz(20), color: Colors.ink, marginTop: -2 },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  dayTotal: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 2 },
  viewAll: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sz(4),
    height: sz(40),
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.hairline,
    backgroundColor: Colors.card,
  },
  viewAllText: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.inkSoft },
  dayTotalText: { fontFamily: Font.semibold, fontSize: fz(13), color: Colors.inkSoft, fontVariant: ['tabular-nums'] },
  dayName: { ...Type.bodyStrong, color: Colors.ink, flexShrink: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(8),
    height: sz(40),
    paddingHorizontal: sz(14),
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  panel: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 24 },
  weekPinned: { position: 'absolute', left: 0, right: 0, zIndex: 31, alignItems: 'center' },
  weekPinnedInner: { width: '100%', maxWidth: MaxWidth, paddingHorizontal: Space.lg, paddingTop: 4 },
});
