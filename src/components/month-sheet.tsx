import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Font, fz, Radius, Space, sz, Type } from '@/constants/theme';
import { toISODate } from '@/data/mock';
import type { Hotel, Shift } from '@/data/types';
import { localeTag, useI18n } from '@/i18n';
import { haptic } from '@/services/haptics';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { Sheet } from './sheet';
import { fmtDur, toMin } from './shift-timeline';
import { usePlay } from './use-play';

const MAX_DOTS = 3; // shift dots under a day number; busier days still show 3

/**
 * The whole month at a glance (opened by tapping "This week").
 * Dots = shifts, coloured by hotel. The week on screen is shaded; tap any day to jump to its week.
 */
export function MonthSheet({
  visible,
  onClose,
  today,
  weekStart,
  shifts,
  hotels,
  onPickDay,
}: {
  visible: boolean;
  onClose: () => void;
  today: Date;
  /** Sunday of the week the schedule is showing */
  weekStart: Date;
  shifts: Shift[];
  hotels: Hotel[];
  onPickDay: (d: Date) => void;
}) {
  const { t, lang } = useI18n();
  const [prevTaps, prevTap] = usePlay();
  const [nextTaps, nextTap] = usePlay();
  // which month is shown: opens on the month of the week being viewed
  const [month, setMonth] = useState(() => new Date(weekStart.getFullYear(), weekStart.getMonth(), 1));
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      // the week's Thursday decides its month (a week spanning two months opens on the one with more of it)
      const mid = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 3);
      setMonth(new Date(mid.getFullYear(), mid.getMonth(), 1));
    }
  }

  const todayISO = toISODate(today);
  const weekFrom = toISODate(weekStart);
  const weekTo = toISODate(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6));
  const byDay = new Map<string, Shift[]>();
  for (const s of shifts) byDay.set(s.date, [...(byDay.get(s.date) ?? []), s]);
  const colorOf = (id: string) => hotels.find((h) => h.id === id)?.brandColor ?? Colors.accent;

  // 6 rows × 7 days, starting on the Sunday on/before the 1st (trailing empty row dropped)
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const gridStart = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const rows = Math.ceil((first.getDay() + daysInMonth) / 7);
  const cells = Array.from({ length: rows * 7 }, (_, i) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
  const dows = cells.slice(0, 7).map((d) => d.toLocaleDateString(localeTag(lang), { weekday: 'narrow' }));

  // month totals (only this month's days)
  const inMonth = shifts.filter((s) => s.date.startsWith(toISODate(first).slice(0, 7)));
  const monthMin = inMonth.reduce((a, s) => a + toMin(s.end) - toMin(s.start), 0);
  const workDays = new Set(inMonth.map((s) => s.date)).size;

  const title = first.toLocaleDateString(localeTag(lang), { month: 'long', year: 'numeric' });
  const usedHotels = hotels.filter((h) => inMonth.some((s) => s.hotelId === h.id));
  const isThisMonth = first.getFullYear() === today.getFullYear() && first.getMonth() === today.getMonth();

  const shift = (n: number) => {
    haptic.select();
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title.charAt(0).toUpperCase() + title.slice(1)} scroll>
      {/* ‹ month totals › */}
      <View style={styles.nav}>
        <PressableScale onPressIn={prevTap} onPress={() => shift(-1)} feedback={false} style={styles.arrow} accessibilityRole="button" accessibilityLabel="Previous month">
          <Icon name="chevron-left" size={sz(22)} color={Colors.ink} play={prevTaps} />
        </PressableScale>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={styles.total}>{fmtDur(monthMin)}</Text>
          <Text style={styles.totalSub}>{t('schedule.workDays', { n: workDays })}</Text>
        </View>
        <PressableScale onPressIn={nextTap} onPress={() => shift(1)} feedback={false} style={styles.arrow} accessibilityRole="button" accessibilityLabel="Next month">
          <Icon name="chevron-right" size={sz(22)} color={Colors.ink} play={nextTaps} />
        </PressableScale>
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          {dows.map((d, i) => (
            <Text key={i} style={styles.dow}>
              {d.toUpperCase()}
            </Text>
          ))}
        </View>
        {Array.from({ length: rows }, (_, r) => {
          const week = cells.slice(r * 7, r * 7 + 7);
          const shown = toISODate(week[0]) === weekFrom;
          return (
            <View key={r} style={[styles.row, styles.weekRow, shown && styles.weekShown]}>
              {week.map((d) => {
                const iso = toISODate(d);
                const out = d.getMonth() !== first.getMonth();
                const list = byDay.get(iso) ?? [];
                const isToday = iso === todayISO;
                const past = iso < todayISO;
                const inWeek = iso >= weekFrom && iso <= weekTo;
                return (
                  <PressableScale
                    key={iso}
                    onPress={() => onPickDay(d)}
                    style={styles.cell}
                    accessibilityRole="button"
                    accessibilityLabel={d.toLocaleDateString(localeTag(lang), { weekday: 'long', month: 'long', day: 'numeric' })}>
                    <View style={[styles.num, isToday && styles.numToday]}>
                      <Text
                        style={[
                          styles.numText,
                          (out || past) && !isToday && { color: Colors.inkFaint },
                          inWeek && !isToday && { color: Colors.accentDeep },
                          isToday && { color: Colors.white },
                        ]}>
                        {d.getDate()}
                      </Text>
                    </View>
                    <View style={styles.dots}>
                      {list.slice(0, MAX_DOTS).map((s) => (
                        <View key={s.id} style={[styles.dot, { backgroundColor: colorOf(s.hotelId) }, (out || past) && { opacity: 0.4 }]} />
                      ))}
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          );
        })}
      </View>

      {/* which colour is which hotel */}
      {usedHotels.length > 0 && (
        <View style={styles.legend}>
          {usedHotels.map((h) => (
            <View key={h.id} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: h.brandColor ?? Colors.accent }]} />
              <Text style={styles.legendText} numberOfLines={1}>
                {h.name}
              </Text>
            </View>
          ))}
        </View>
      )}

      {!isThisMonth && (
        <PressableScale
          onPress={() => {
            haptic.select();
            setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
          }}
          style={styles.todayBtn}
          accessibilityRole="button">
          <Icon name="calendar-check" size={sz(18)} color={Colors.accent} />
          <Text style={styles.todayText}>{t('schedule.backToToday')}</Text>
        </PressableScale>
      )}
      <Text style={styles.hint}>{t('schedule.monthHint')}</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', marginBottom: Space.md },
  arrow: { width: sz(44), height: sz(44), borderRadius: Radius.md, backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.hairline, alignItems: 'center', justifyContent: 'center' },
  total: { ...Type.headline, color: Colors.ink, fontVariant: ['tabular-nums'] },
  totalSub: { ...Type.caption, color: Colors.inkSoft },

  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.hairline, padding: Space.sm },
  row: { flexDirection: 'row' },
  weekRow: { borderRadius: Radius.md },
  weekShown: { backgroundColor: Colors.accentSoft },
  dow: { flex: 1, textAlign: 'center', fontFamily: Font.semibold, fontSize: fz(11), letterSpacing: 0.6, color: Colors.inkFaint, paddingVertical: sz(6) },
  cell: { flex: 1, alignItems: 'center', paddingTop: sz(6), height: sz(56) },
  num: { width: sz(34), height: sz(34), borderRadius: sz(17), alignItems: 'center', justifyContent: 'center' },
  numToday: { backgroundColor: Colors.accent },
  numText: { fontFamily: Font.semibold, fontSize: fz(16), color: Colors.ink, fontVariant: ['tabular-nums'] },
  dots: { flexDirection: 'row', gap: 3, marginTop: sz(3), height: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },

  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Space.lg, rowGap: Space.sm, marginTop: Space.md, paddingHorizontal: Space.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: sz(6), maxWidth: '100%' },
  legendText: { ...Type.caption, color: Colors.inkSoft, flexShrink: 1 },

  todayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sz(6),
    height: sz(44),
    marginTop: Space.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.accentSoft,
  },
  todayText: { fontFamily: Font.semibold, fontSize: fz(15), color: Colors.accent },
  hint: { ...Type.caption, color: Colors.inkFaint, textAlign: 'center', marginTop: Space.md },
});
