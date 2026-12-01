import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HotelLogo } from '@/components/hotel-logo';
import { Icon } from '@/components/icon';
import { DateIllo } from '@/components/date-illo';
import { Illo } from '@/components/illo';
import { Appear } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { usePlay } from '@/components/use-play';
import { ScreenHeader } from '@/components/screen-header';
import { Bone, ListSkeleton, Shimmer } from '@/components/skeleton';
import { STICKY_BAR_H, stickyScroll } from '@/components/sticky-bar';
import { Frosted } from '@/components/frosted';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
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
const PANEL_FADE = 8; // soft bottom edge of the pinned panel

export default function ScheduleScreen() {
  const fit = useFitScroll();
  const { t, lang } = useI18n();
  const { user, hotels } = useApp();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [today] = useState(() => new Date());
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
  const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  const nowMin = today.getHours() * 60 + today.getMinutes();
  const phase = (x: Shift): 'done' | 'now' | 'later' => (toMin(x.end) <= nowMin ? 'done' : toMin(x.start) <= nowMin ? 'now' : 'later');
  // Hero = the shift happening now, else the next one, else the last one of the day.
  const hero = todayShifts.find((x) => phase(x) === 'now') ?? todayShifts.find((x) => phase(x) === 'later') ?? todayShifts[todayShifts.length - 1];
  const heroPhase = hero ? phase(hero) : 'later';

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

  const weekLabel: StringKey = weekOffset === 0 ? 'schedule.thisWeek' : weekOffset > 0 ? 'schedule.nextWeek' : 'schedule.lastWeek';
  const weekTotal = days.reduce((sum, d) => sum + shiftsOn(toISODate(d)).reduce((a, x) => a + hours(x), 0), 0);
  const heroHotel = hero ? hotelOf(hero.hotelId) : undefined;
  const fmtDay = (d: Date) => d.toLocaleDateString(localeTag(lang), { month: 'short', day: 'numeric' });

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
                        <View style={[styles.today, glow(Colors.plum, 0.25)]}>
                          <LinearGradient
                            colors={['#5E2766', Colors.plum, '#31103A']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                          <View style={styles.todayBlob} />
                          <View style={styles.todayIllo}>
                            <DateIllo day={today.getDate()} size={sz(88)} />
                          </View>
                          <View style={styles.todayLabelRow}>
                            <Text style={styles.todayLabel}>{t('schedule.today').toUpperCase()}</Text>
                            {todayShifts.length > 1 && <Text style={styles.todayLabel}>· {t('schedule.shifts', { n: todayShifts.length }).toUpperCase()}</Text>}
                            {todayShifts.length > 1 && (
                              <View style={[styles.phasePill, heroPhase === 'now' && styles.phasePillNow]}>
                                {heroPhase === 'now' && <View style={styles.liveDot} />}
                                <Text style={styles.phaseText}>
                                  {t(heroPhase === 'now' ? 'schedule.now' : heroPhase === 'later' ? 'schedule.next' : 'schedule.dayDone')}
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.todayTime}>{fmtTime(hero.start)}</Text>
                          <Text style={styles.todayEnd}>→ {fmtTime(hero.end)}</Text>
                          {heroHotel && (
                            <View style={styles.todayHotel}>
                              <HotelLogo hotel={heroHotel} size={sz(26)} round />
                              <Text style={styles.todayHotelText} numberOfLines={1}>
                                {heroHotel.name}
                              </Text>
                            </View>
                          )}

                          {/* The whole day at a glance when it's split into several shifts */}
                          {todayShifts.length > 1 && (
                            <View style={styles.timeline}>
                              {todayShifts.map((x, i) => {
                                const p = phase(x);
                                const h = hotelOf(x.hotelId);
                                const isHero = x.id === hero.id;
                                return (
                                  <View key={x.id} style={[styles.tlRow, isHero && styles.tlRowHero]}>
                                    <View style={styles.tlRail}>
                                      <View style={[styles.tlDot, p === 'done' && styles.tlDotDone, p === 'now' && styles.tlDotNow]}>
                                        {p === 'done' && <Icon name="check" size={sz(10)} color={Colors.plum} strokeWidth={3.4} />}
                                      </View>
                                      {i < todayShifts.length - 1 && <View style={styles.tlLine} />}
                                    </View>
                                    <Text style={[styles.tlTime, p === 'done' && styles.tlDone]}>
                                      {fmtTime(x.start)} – {fmtTime(x.end)}
                                    </Text>
                                    {h && <HotelLogo hotel={h} size={sz(22)} round />}
                                  </View>
                                );
                              })}
                            </View>
                          )}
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
                      return (
                        <View
                          key={iso}
                          style={[styles.day, i < 6 && styles.divider, list.length > 1 && { alignItems: 'flex-start' }, past && { opacity: 0.45 }]}>
                          <View style={[styles.dateBox, isToday && styles.dateBoxToday]}>
                            <Text style={[styles.dateDow, isToday && { color: 'rgba(255,255,255,0.75)' }]}>
                              {d.toLocaleDateString(localeTag(lang), { weekday: 'short' }).toUpperCase().replace('.', '')}
                            </Text>
                            <Text style={[styles.dateNum, isToday && { color: Colors.white }]}>{d.getDate()}</Text>
                          </View>
                          <View style={{ flex: 1, gap: sz(6) }}>
                            <View style={styles.dayHead}>
                              <Text style={styles.dayName}>{name.charAt(0).toUpperCase() + name.slice(1)}</Text>
                              {list.length > 1 && <Tag size="sm" label={t('schedule.shifts', { n: list.length })} tint={Colors.violet} />}
                              {list.length === 0 && <Tag size="sm" icon="sofa-outline" label={t('schedule.off')} tint={Colors.green} />}
                            </View>
                            {/* one line per shift: hotel + time — scales to any number of shifts */}
                            {list.map((x) => {
                              const h = hotelOf(x.hotelId);
                              return (
                                <View key={x.id} style={styles.shiftRow}>
                                  {h && <HotelLogo hotel={h} size={sz(20)} round />}
                                  <Text style={styles.shiftTime}>
                                    {fmtTime(x.start)} – {fmtTime(x.end)}
                                  </Text>
                                </View>
                              );
                            })}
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
              style={[styles.pill, glow(Colors.plum, 0.25)]}
              accessibilityRole="button"
              accessibilityLabel={`${t('schedule.today')} ${fmtTime(hero.start)} – ${fmtTime(hero.end)}`}>
              <LinearGradient colors={['#5E2766', Colors.plum]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              {heroPhase === 'now' ? <View style={styles.liveDot} /> : <Icon name="calendar-blank-outline" size={sz(15)} color="rgba(255,255,255,0.8)" />}
              <Text style={styles.pillLabel}>{t(heroPhase === 'now' ? 'schedule.now' : 'schedule.today')}</Text>
              <Text style={styles.pillTime}>
                {fmtTime(hero.start)} – {fmtTime(hero.end)}
              </Text>
              {heroHotel && <HotelLogo hotel={heroHotel} size={sz(22)} round />}
            </PressableScale>
          </Animated.View>
        )}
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

  today: { borderRadius: Radius.xl, padding: Space.xl, overflow: 'hidden', minHeight: sz(200) },
  todayBlob: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: sz(220),
    height: sz(220),
    borderRadius: sz(110),
    backgroundColor: 'rgba(196,128,206,0.35)',
    filter: 'blur(50px)',
  } as object,
  todayIllo: { position: 'absolute', right: Space.lg, top: Space.lg },
  todayLabelRow: { flexDirection: 'row', alignItems: 'center', gap: sz(6), flexWrap: 'wrap', paddingRight: sz(96) },
  todayLabel: { ...Type.overline, color: 'rgba(255,255,255,0.65)' },
  phasePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: sz(22),
    paddingHorizontal: sz(8),
    borderRadius: sz(11),
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  phasePillNow: { backgroundColor: 'rgba(61,220,132,0.22)' },
  liveDot: { width: sz(6), height: sz(6), borderRadius: 3, backgroundColor: Colors.glowGreen, boxShadow: '0 0 6px #3DDC84' } as object,
  phaseText: { fontFamily: Font.semibold, fontSize: fz(11), letterSpacing: 0.4, color: Colors.white },
  timeline: { marginTop: Space.lg, paddingTop: Space.md, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)', gap: 2 },
  tlRow: { flexDirection: 'row', alignItems: 'center', gap: Space.md, height: sz(34), paddingHorizontal: sz(8), borderRadius: sz(10) },
  tlRowHero: { backgroundColor: 'rgba(255,255,255,0.10)' },
  tlRail: { width: sz(14), alignItems: 'center', alignSelf: 'stretch', justifyContent: 'center' },
  tlDot: {
    width: sz(14),
    height: sz(14),
    borderRadius: sz(7),
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tlDotDone: { backgroundColor: 'rgba(255,255,255,0.85)', borderColor: 'rgba(255,255,255,0.85)' },
  tlDotNow: { backgroundColor: Colors.glowGreen, borderColor: Colors.glowGreen, boxShadow: '0 0 8px #3DDC84' } as object,
  tlLine: { position: 'absolute', top: sz(24), bottom: -12, width: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  tlTime: { flex: 1, fontFamily: Font.semibold, fontSize: fz(14), color: Colors.white, fontVariant: ['tabular-nums'] },
  tlDone: { color: 'rgba(255,255,255,0.5)', textDecorationLine: 'line-through' },
  todayTime: { fontFamily: Font.bold, fontSize: fz(44), letterSpacing: -1.5, color: Colors.white, marginTop: Space.sm },
  todayEnd: { fontFamily: Font.medium, fontSize: fz(20), color: 'rgba(255,255,255,0.75)' },
  todayHotel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    marginTop: Space.lg,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingLeft: 5,
    paddingRight: Space.md,
    height: sz(36),
    borderRadius: Radius.pill,
  },
  todayHotelText: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.white },

  off: { flexDirection: 'row', alignItems: 'center', gap: Space.lg, backgroundColor: Colors.card, borderRadius: Radius.xl, padding: Space.xl },
  offLabel: { ...Type.overline, color: Colors.inkFaint },
  offText: { ...Type.headline, color: Colors.ink, marginTop: 2 },

  weekBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: sz(52), height: sz(52), borderRadius: sz(26), backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center' },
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
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, flexWrap: 'wrap' },
  dayName: { ...Type.bodyStrong, color: Colors.ink },
  shiftRow: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  shiftTime: { ...Type.callout, color: Colors.inkSoft },
  pillWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 30 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(8),
    height: sz(40),
    paddingLeft: sz(14),
    paddingRight: sz(8),
    borderRadius: sz(20),
    overflow: 'hidden',
  },
  pillLabel: { fontFamily: Font.semibold, fontSize: fz(12), letterSpacing: 0.5, color: 'rgba(255,255,255,0.75)', textTransform: 'uppercase' },
  pillTime: { fontFamily: Font.bold, fontSize: fz(15), color: Colors.white, fontVariant: ['tabular-nums'] },
  panel: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 24 },
  panelTitle: { fontFamily: Font.semibold, fontSize: fz(17), color: Colors.ink, lineHeight: fz(40) },
  weekPinned: { position: 'absolute', left: 0, right: 0, zIndex: 31, alignItems: 'center' },
  weekPinnedInner: { width: '100%', maxWidth: MaxWidth, paddingHorizontal: Space.lg, paddingTop: 4 },
});
