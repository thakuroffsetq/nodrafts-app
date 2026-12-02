import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SoftGlow } from '@/components/soft-glow';
import { HotelLogo } from '@/components/hotel-logo';
import { Icon } from '@/components/icon';
import { DateIllo } from '@/components/date-illo';
import { Illo } from '@/components/illo';
import { Appear } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { usePlay } from '@/components/use-play';
import { ScreenHeader } from '@/components/screen-header';
import { DayShiftsSheet, fmtDur, ShiftCard, shortName, toMin } from '@/components/shift-timeline';
import { fmtShort, ShiftRing } from '@/components/shift-ring';
import { Bone, ListSkeleton, Shimmer } from '@/components/skeleton';
import { STICKY_BAR_H, stickyScroll } from '@/components/sticky-bar';
import { Frosted } from '@/components/frosted';
import { TAB_BAR_SPACE, TabBarBackdrop } from '@/components/tab-bar';
import { Tag } from '@/components/tag';
import { BlurHost, BlurTarget } from '@/components/blur-target';
import { Colors, Font, fz, glow, MaxWidth, Radius, shadow, shadowSm, Space, sz, Type } from '@/constants/theme';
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
  const [cardBottom, setCardBottom] = useState(230);
  /** scroll position where the Today card has left the screen (under the sticky bar) */
  const pillAt = topH + cardBottom - STICKY_BAR_H;
  const [weekY, setWeekY] = useState(260);
  /** scroll position where the week switcher reaches its pinned spot */
  const weekAt = topH + weekY - STICKY_BAR_H;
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
  const todayShifts = shiftsOn(todayISO);
  const nowDate = new Date(nowMs);
  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  const phase = (x: Shift): 'done' | 'now' | 'later' => (toMin(x.end) <= nowMin ? 'done' : toMin(x.start) <= nowMin ? 'now' : 'later');
  // Hero = the shift happening now, else the next one, else the last one of the day.
  const hero = todayShifts.find((x) => phase(x) === 'now') ?? todayShifts.find((x) => phase(x) === 'later') ?? todayShifts[todayShifts.length - 1];
  const heroPhase = hero ? phase(hero) : 'later';
  // what comes after the hero shift: the "Next" line on the Today card
  const nextShift = hero ? todayShifts[todayShifts.indexOf(hero) + 1] : undefined;
  const heroIndex = hero ? todayShifts.indexOf(hero) : 0;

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
  /** "1:00 – 5:00 PM" (AM/PM once when both ends share it) */
  const fmtSpan = (a: string, b: string) => {
    // minutes only when needed: "1 – 5 PM", "8 AM – 12 PM", "7:30 – 11:45 AM"
    const one = (hhmm: string) => {
      const [h, m] = hhmm.split(':').map(Number);
      return new Date(2000, 0, 1, h, m).toLocaleTimeString(localeTag(lang), m ? { hour: 'numeric', minute: '2-digit' } : { hour: 'numeric' });
    };
    const x = one(a);
    const y = one(b);
    const sx = x.slice(x.indexOf(' '));
    return sx === y.slice(y.indexOf(' ')) ? `${x.slice(0, x.indexOf(' '))} – ${y}` : `${x} – ${y}`;
  };
  const hours = (s: Shift) => {
    const [sh, sm] = s.start.split(':').map(Number);
    const [eh, em] = s.end.split(':').map(Number);
    return Math.round(((eh * 60 + em - sh * 60 - sm) / 60) * 10) / 10;
  };

  const weekLabel: StringKey = weekOffset === 0 ? 'schedule.thisWeek' : weekOffset > 0 ? 'schedule.nextWeek' : 'schedule.lastWeek';
  const weekTotal = days.reduce((sum, d) => sum + shiftsOn(toISODate(d)).reduce((a, x) => a + hours(x), 0), 0);
  const heroHotel = hero ? hotelOf(hero.hotelId) : undefined;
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

  const panelAt = hero ? Math.min(pillAt, weekAt) : weekAt;
  const panelIn = scrollY.interpolate({ inputRange: [panelAt - 24, panelAt], outputRange: [0, 1], extrapolate: 'clamp' });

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
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Text style={styles.weekLabel}>{t(weekLabel)}</Text>
        <Text style={styles.weekSub}>
          {fmtDay(days[0])} – {fmtDay(days[6])} · {t('schedule.hours', { h: weekTotal })}
        </Text>
      </View>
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
                  {/* Today */}
                  <View onLayout={(e) => setCardBottom(e.nativeEvent.layout.y + e.nativeEvent.layout.height)}>
                    <Appear from="scale">
                      {hero ? (
                        // The gradient IS the card, with the content inside it. As a separate full-size layer, iOS
                        // stacked the gradient over the card's text (only the big time showed). Tap layer on top.
                        <View style={[styles.todayShadow, glow(Colors.plum, 0.25)]}>
                          <LinearGradient colors={['#3A72DC', Colors.plum, '#1F47A2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.today}>
                            <SoftGlow width={sz(320)} color="#8EB5EF" opacity={0.42} style={styles.todayBlob} />

                            {/* header: which shift of the day + Now/Next, and the calendar */}
                            <View style={styles.todayTop}>
                              <View style={{ flex: 1, gap: sz(8) }}>
                                <Text style={styles.todayLabel} numberOfLines={1}>
                                  {t('schedule.today').toUpperCase()}
                                  {todayShifts.length > 1 ? ` · ${t('schedule.shiftOf', { i: heroIndex + 1, n: todayShifts.length }).toUpperCase()}` : ''}
                                </Text>
                                <View style={[styles.phasePill, heroPhase === 'now' && styles.phasePillNow]}>
                                  {heroPhase === 'now' && <View style={styles.liveDot} />}
                                  <Text style={styles.phaseText}>
                                    {t(heroPhase === 'now' ? 'schedule.now' : heroPhase === 'later' ? 'schedule.next' : 'schedule.dayDone')}
                                  </Text>
                                </View>
                              </View>
                              <DateIllo day={today.getDate()} size={sz(68)} />
                            </View>

                            {/* the time and where, with the shift's progress ring beside them */}
                            <View style={styles.todayMain}>
                              <View style={{ flex: 1, minWidth: 0 }}>
                                {(() => {
                                  const span = fmtSpan(hero.start, hero.end);
                                  // longer spans step down a size so they always fit on one line
                                  const size = span.length <= 8 ? 38 : span.length <= 13 ? 30 : 24;
                                  return (
                                    <Text style={[styles.todayTime, { fontSize: fz(size) }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                                      {span}
                                    </Text>
                                  );
                                })()}
                                {heroHotel && (
                                  <View style={styles.todayHotel}>
                                    <HotelLogo hotel={heroHotel} size={sz(24)} round />
                                    <Text style={styles.todayHotelText} numberOfLines={1}>
                                      {heroHotel.name}
                                    </Text>
                                  </View>
                                )}
                              </View>
                              {heroPhase === 'now' ? (
                                <ShiftRing
                                  frac={(nowMin - toMin(hero.start)) / (toMin(hero.end) - toMin(hero.start))}
                                  time={fmtShort(Math.max(0, toMin(hero.end) - nowMin))}
                                  caption={t('schedule.leftShort')}
                                />
                              ) : heroPhase === 'later' ? (
                                <ShiftRing frac={0} time={fmtShort(Math.max(0, toMin(hero.start) - nowMin))} caption={t('schedule.toStart')} />
                              ) : (
                                <ShiftRing frac={1} done />
                              )}
                            </View>

                            {/* what comes next (only when there is a next shift) */}
                            {heroPhase !== 'done' && nextShift && (
                              <View style={styles.todayPanel}>
                                {(() => {
                                  const nh = hotelOf(nextShift.hotelId);
                                  const gap = toMin(nextShift.start) - toMin(hero.end);
                                  const moves = nextShift.hotelId !== hero.hotelId;
                                  return (
                                    <View style={styles.nextRow}>
                                      <Text style={styles.nextLabel}>{t('schedule.next').toUpperCase()}</Text>
                                      <Text style={styles.nextTime}>{fmtTime(nextShift.start)}</Text>
                                      {nh && <HotelLogo hotel={nh} size={sz(20)} round />}
                                      <Text style={styles.nextText} numberOfLines={1}>
                                        {moves ? shortName(nh) + ' · ' : ''}
                                        {gap > 0 ? t('schedule.break', { d: fmtDur(gap) }) : t('schedule.noBreak')}
                                      </Text>
                                      {moves && <Icon name="map-marker-outline" size={sz(15)} color="rgba(255,255,255,0.8)" />}
                                    </View>
                                  );
                                })()}
                              </View>
                            )}
                            <Pressable
                              onPress={() => {
                                haptic.tap();
                                openDay(todayISO);
                              }}
                              style={StyleSheet.absoluteFill}
                              accessibilityRole="button"
                              accessibilityLabel={t('schedule.today')}
                              accessibilityHint={t('schedule.dayDetails')}
                            />
                          </LinearGradient>
                        </View>
                      ) : (
                        <View style={[styles.off, shadow]}>
                          <Illo name="couch" size={sz(72)} tint={Colors.green} />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.offLabel}>{t('schedule.today')}</Text>
                            <Text style={styles.offText}>{t('schedule.offToday')}</Text>
                          </View>
                        </View>
                      )}
                    </Appear>
                  </View>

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
                            <Text style={[styles.dateDow, isToday && { color: 'rgba(255,255,255,0.75)' }]}>
                              {d.toLocaleDateString(localeTag(lang), { weekday: 'short' }).toUpperCase().replace('.', '')}
                            </Text>
                            <Text style={[styles.dateNum, isToday && { color: Colors.white }]}>{d.getDate()}</Text>
                          </View>
                          <View style={{ flex: 1, gap: sz(7) }}>
                            <View style={styles.dayHead}>
                              <Text style={styles.dayName} numberOfLines={1}>
                                {name.charAt(0).toUpperCase() + name.slice(1)}
                              </Text>
                              {list.length === 0 && <Tag size="sm" icon="sofa-outline" label={t('schedule.off')} tint={Colors.green} />}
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
        {/* One frosted panel behind the pinned pill + week switcher (appears as the card leaves) */}
        {/* thin soft edge only: a deep fade would wash out the first day of the week under the pinned switcher */}
        <Frosted fade="bottom" fadePx={PANEL_FADE + 4} opacity={panelIn} style={[styles.panel, { height: insets.top + STICKY_BAR_H + WEEK_H + PANEL_FADE }]} />
        {!hero && (
          <Animated.View pointerEvents="none" style={[styles.pillWrap, { top: insets.top + 8, opacity: panelIn }]}>
            <Text style={styles.panelTitle}>{t('schedule.title')}</Text>
          </Animated.View>
        )}

        {/* When the big Today card scrolls away, it comes back as a pill at the top */}
        {hero && (
          <Animated.View
            pointerEvents="box-none"
            style={[
              styles.pillWrap,
              { top: insets.top + 8 },
              {
                opacity: scrollY.interpolate({ inputRange: [pillAt - 30, pillAt], outputRange: [0, 1], extrapolate: 'clamp' }),
                transform: [
                  { translateY: scrollY.interpolate({ inputRange: [pillAt - 30, pillAt], outputRange: [-14, 0], extrapolate: 'clamp' }) },
                  { scale: scrollY.interpolate({ inputRange: [pillAt - 30, pillAt], outputRange: [0.86, 1], extrapolate: 'clamp' }) },
                ],
              },
            ]}>
            <PressableScale
              onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
              style={[styles.pillShell, glow(Colors.plum, 0.25)]}
              accessibilityRole="button"
              accessibilityLabel={`${t('schedule.today')} ${fmtTime(hero.start)} – ${fmtTime(hero.end)}`}>
              {/* gradient as the container (as a separate full-size layer iOS draws it over the text) */}
              <LinearGradient colors={['#3A72DC', Colors.plum]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.pill}>
                {heroPhase === 'now' ? <View style={styles.liveDot} /> : <Icon name="calendar-blank-outline" size={sz(15)} color="rgba(255,255,255,0.8)" />}
                <Text style={styles.pillLabel}>{t(heroPhase === 'now' ? 'schedule.now' : 'schedule.today')}</Text>
                <Text style={styles.pillTime}>
                  {fmtTime(hero.start)} – {fmtTime(hero.end)}
                </Text>
                {heroHotel && <HotelLogo hotel={heroHotel} size={sz(22)} round />}
              </LinearGradient>
            </PressableScale>
          </Animated.View>
        )}
        <DayShiftsSheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title={sheetTitle} shifts={sheetShifts} hotelOf={hotelOf} fmtTime={fmtTime} />
        {weekPinned && (
          // full-width layer that centres the switcher in the same column as the page (wide screens / web)
          <Animated.View pointerEvents="box-none" style={[styles.weekPinned, { top: insets.top + STICKY_BAR_H, opacity: weekIn }]}>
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

  todayShadow: { borderRadius: Radius.xl },
  today: { borderRadius: Radius.xl, padding: Space.xl, overflow: 'hidden' },
  todayBlob: { position: 'absolute', right: -sz(90), top: -sz(90) },
  todayTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Space.md },
  todayLabel: { ...Type.overline, color: 'rgba(255,255,255,0.65)' },
  phasePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    height: sz(24),
    paddingHorizontal: sz(10),
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  phasePillNow: { backgroundColor: 'rgba(61,220,132,0.22)' },
  liveDot: { width: sz(6), height: sz(6), borderRadius: 3, backgroundColor: Colors.glowGreen, boxShadow: '0 0 6px #3DDC84' } as object,
  phaseText: { fontFamily: Font.semibold, fontSize: fz(12), letterSpacing: 0.3, color: Colors.white },
  todayTime: { fontFamily: Font.bold, letterSpacing: Platform.OS === 'ios' ? 0 : -1.2, color: Colors.white },
  todayMain: { flexDirection: 'row', alignItems: 'center', gap: Space.md, marginTop: Space.md },
  todayHotel: { flexDirection: 'row', alignItems: 'center', gap: sz(8), marginTop: Space.sm },
  todayHotelText: { flexShrink: 1, fontFamily: Font.semibold, fontSize: fz(16), color: Colors.white },
  todayPanel: {
    marginTop: Space.lg,
    paddingVertical: Space.sm + 2,
    paddingHorizontal: Space.md,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: sz(8) },
  nextLabel: { fontFamily: Font.semibold, fontSize: fz(11), letterSpacing: 0.8, color: 'rgba(255,255,255,0.6)' },
  nextTime: { fontFamily: Font.bold, fontSize: fz(15), color: Colors.white, fontVariant: ['tabular-nums'] },
  nextText: { flexShrink: 1, fontFamily: Font.medium, fontSize: fz(14), color: 'rgba(255,255,255,0.85)' },

  off: { flexDirection: 'row', alignItems: 'center', gap: Space.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: Space.xl },
  offLabel: { ...Type.overline, color: Colors.inkFaint },
  offText: { ...Type.headline, color: Colors.ink, marginTop: 2 },

  weekBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: sz(52), height: sz(52), borderRadius: Radius.md, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center' },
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
  dateBoxToday: { backgroundColor: Colors.plum, borderColor: Colors.plum },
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
  shiftRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  shiftTime: { ...Type.callout, color: Colors.inkSoft, flexShrink: 1 },
  pillWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 30 },
  pillShell: { borderRadius: Radius.md },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(8),
    height: sz(40),
    paddingLeft: sz(14),
    paddingRight: sz(8),
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  pillLabel: { fontFamily: Font.semibold, fontSize: fz(12), letterSpacing: 0.5, color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase' },
  pillTime: { fontFamily: Font.bold, fontSize: fz(15), color: Colors.white, fontVariant: ['tabular-nums'] },
  panel: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 24 },
  panelTitle: { fontFamily: Font.semibold, fontSize: fz(17), color: Colors.ink, lineHeight: fz(40) },
  weekPinned: { position: 'absolute', left: 0, right: 0, zIndex: 31, alignItems: 'center' },
  weekPinnedInner: { width: '100%', maxWidth: MaxWidth, paddingHorizontal: Space.lg, paddingTop: 4 },
});
