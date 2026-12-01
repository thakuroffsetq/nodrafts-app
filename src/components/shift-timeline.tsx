/**
 * Multi-shift days, made scannable.
 *
 *  - `ShiftChips`: a day's shifts as small calendar-style chips (hotel badge + short time).
 *  - `DayShiftsSheet`: tap a day → the shifts as cards (hotel, time, length) with the breaks between them,
 *    and a "go to <hotel>" line whenever the hotel changes.
 */
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Font, fz, hexA, Radius, Space, sz, Type } from '@/constants/theme';
import type { Hotel, Language, Shift } from '@/data/types';
import { useI18n } from '@/i18n';

import { HotelLogo } from './hotel-logo';
import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { Sheet } from './sheet';

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** 45 → "45 min", 60 → "1 h", 90 → "1 h 30 min" */
export const fmtDur = (min: number) => {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
};

/** First word of a hotel's name ("Hampton Inn Cotulla" → "Hampton"), for tight spots. */
export const shortName = (h?: Hotel) => h?.name.split(' ')[0] ?? '';

/** "7–9 AM", "11:30 AM–2 PM" — short, for chips (minutes only when needed) */
export function fmtRange(start: string, end: string, lang: Language) {
  const part = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    const h12 = ((h + 11) % 12) + 1;
    return { t: m ? `${h12}:${String(m).padStart(2, '0')}` : `${h12}`, am: h < 12 };
  };
  const sfx = (am: boolean) => (lang === 'es' ? (am ? 'a. m.' : 'p. m.') : am ? 'AM' : 'PM');
  const a = part(start);
  const b = part(end);
  return a.am === b.am ? `${a.t}–${b.t} ${sfx(b.am)}` : `${a.t} ${sfx(a.am)}–${b.t} ${sfx(b.am)}`;
}

/**
 * A day's shifts as small chips — hotel badge + short time — like calendar entries, wrapping on busy days.
 * Today (`nowMin`): finished shifts fade with a ✓, the current one is highlighted with a live dot.
 * `withName`: add the hotel's short name (single-shift days).
 */
export function ShiftChips({
  shifts,
  hotelOf,
  nowMin,
  dark = false,
  withName = false,
}: {
  shifts: Shift[];
  hotelOf: (id: string) => Hotel | undefined;
  nowMin?: number;
  dark?: boolean;
  withName?: boolean;
}) {
  const { lang } = useI18n();
  return (
    <View style={styles.chips}>
      {shifts.map((x) => {
        const h = hotelOf(x.hotelId);
        const color = h?.brandColor ?? Colors.plum;
        const s = toMin(x.start);
        const e = toMin(x.end);
        const done = nowMin !== undefined && e <= nowMin;
        const now = nowMin !== undefined && s <= nowMin && nowMin < e;
        return (
          <View
            key={x.id}
            style={[
              styles.chip,
              dark ? (now ? styles.chipDarkNow : styles.chipDark) : { backgroundColor: hexA(color, 0.08), borderColor: hexA(color, 0.22) },
              done && { opacity: dark ? 0.55 : 0.5 },
            ]}>
            {now ? (
              <View style={styles.liveDot} />
            ) : done ? (
              <Icon name="check" size={sz(13)} color={dark ? Colors.white : color} strokeWidth={3} />
            ) : h ? (
              <HotelLogo hotel={h} size={sz(16)} round />
            ) : null}
            <Text style={[styles.chipText, { color: dark ? (now ? Colors.plum : Colors.white) : color }, done && styles.chipDone]} numberOfLines={1}>
              {fmtRange(x.start, x.end, lang)}
              {withName && h ? ` · ${shortName(h)}` : ''}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/**
 * One shift as a soft tinted card (calendar-event style): hotel name as the title, the time in the
 * hotel's colour underneath, the hotel badge on the right. `nowMin` (today) marks the current one
 * with a live "Now" and fades finished ones; `length` adds the shift's duration.
 */
export function ShiftCard({
  shift,
  hotel,
  nowMin,
  length = false,
  onPress,
}: {
  shift: Shift;
  hotel?: Hotel;
  nowMin?: number;
  length?: boolean;
  onPress?: () => void;
}) {
  const { t, lang } = useI18n();
  const color = hotel?.brandColor ?? Colors.plum;
  const s = toMin(shift.start);
  const e = toMin(shift.end);
  const done = nowMin !== undefined && e <= nowMin;
  const now = nowMin !== undefined && s <= nowMin && nowMin < e;
  // a plain card when there's nothing to tap (a disabled button would render faded)
  const Box = onPress ? PressableScale : View;
  return (
    <Box
      onPress={onPress}
      style={[styles.event, { backgroundColor: hexA(color, 0.09), borderColor: hexA(color, now ? 0.45 : 0.14) }, done && { opacity: 0.5 }]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${hotel?.name ?? ''}, ${fmtRange(shift.start, shift.end, lang)}`}>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={[styles.eventTitle, done && styles.eventDone]} numberOfLines={1}>
          {hotel?.name}
        </Text>
        <View style={styles.eventTimeRow}>
          {now && <View style={styles.liveDot} />}
          <Text style={[styles.eventTime, { color }]}>
            {now ? `${t('schedule.now')} · ` : ''}
            {fmtRange(shift.start, shift.end, lang)}
          </Text>
        </View>
      </View>
      {length && <Text style={[styles.eventLen, { color }]}>{fmtDur(e - s)}</Text>}
      {done ? (
        <View style={[styles.eventCheck, { backgroundColor: color }]}>
          <Icon name="check" size={sz(14)} color={Colors.white} strokeWidth={3} />
        </View>
      ) : hotel ? (
        <View style={styles.eventLogo}>
          <HotelLogo hotel={hotel} size={sz(30)} round />
        </View>
      ) : null}
    </Box>
  );
}

export function DayShiftsSheet({
  visible,
  onClose,
  title,
  shifts,
  hotelOf,
  fmtTime,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  shifts: Shift[];
  hotelOf: (id: string) => Hotel | undefined;
  fmtTime: (hhmm: string) => string;
}) {
  const { t } = useI18n();
  const total = shifts.reduce((a, x) => a + toMin(x.end) - toMin(x.start), 0);
  return (
    <Sheet visible={visible} onClose={onClose} title={title} scroll>
      <Text style={styles.summary}>
        {fmtDur(total)} ·{' '}
        {shifts.length === 1 ? fmtTime(shifts[0]?.start ?? '00:00') + ' – ' + fmtTime(shifts[0]?.end ?? '00:00') : t('schedule.shifts', { n: shifts.length })}
      </Text>
      {shifts.map((x, i) => {
        const h = hotelOf(x.hotelId);
        const next = shifts[i + 1];
        const gap = next ? toMin(next.start) - toMin(x.end) : 0;
        const moves = next && next.hotelId !== x.hotelId;
        const nextHotel = next ? hotelOf(next.hotelId) : undefined;
        const tight = moves && gap < 30;
        return (
          <View key={x.id}>
            {/* the shift */}
            <ShiftCard shift={x} hotel={h} length />
            {/* the break before the next one (and where to go) */}
            {next && (
              <View style={styles.gap}>
                <View style={styles.gapRail} />
                <View style={[styles.gapChip, tight && styles.gapChipTight]}>
                  <Icon name={moves ? 'map-marker-outline' : 'coffee'} size={sz(15)} color={tight ? Colors.amber.fg : Colors.inkSoft} />
                  <Text style={[styles.gapText, tight && { color: Colors.amber.fg }]} numberOfLines={2}>
                    {gap > 0 ? t('schedule.break', { d: fmtDur(gap) }) : t('schedule.noBreak')}
                    {moves ? ` · ${t('schedule.goTo', { hotel: nextHotel?.name ?? '' })}` : ''}
                  </Text>
                </View>
              </View>
            )}
          </View>
        );
      })}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: sz(6) },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(5),
    height: sz(28),
    paddingLeft: sz(5),
    paddingRight: sz(10),
    borderRadius: sz(14),
    borderWidth: 1,
  },
  chipDark: { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.16)' },
  chipDarkNow: { backgroundColor: Colors.white, borderColor: Colors.white, boxShadow: '0 0 14px rgba(255,255,255,0.35)' } as object,
  chipText: { fontFamily: Font.semibold, fontSize: fz(13), fontVariant: ['tabular-nums'] },
  chipDone: { textDecorationLine: 'line-through' },
  liveDot: { width: sz(8), height: sz(8), marginHorizontal: sz(4), borderRadius: 4, backgroundColor: Colors.glowGreen, boxShadow: '0 0 6px #3DDC84' } as object,

  summary: { ...Type.callout, color: Colors.inkSoft, marginTop: -Space.xs, marginBottom: Space.lg },
  event: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    minHeight: sz(56),
    paddingVertical: sz(9),
    paddingLeft: sz(14),
    paddingRight: sz(10),
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  eventTitle: { fontFamily: Font.semibold, fontSize: fz(15), color: Colors.ink },
  eventDone: { textDecorationLine: 'line-through', color: Colors.inkSoft },
  eventTimeRow: { flexDirection: 'row', alignItems: 'center', gap: sz(5) },
  eventTime: { fontFamily: Font.semibold, fontSize: fz(13), fontVariant: ['tabular-nums'], letterSpacing: 0.1 },
  eventLen: { fontFamily: Font.semibold, fontSize: fz(12), opacity: 0.85, marginRight: sz(2) },
  eventLogo: { borderRadius: sz(17), borderWidth: 2, borderColor: Colors.white },
  eventCheck: { width: sz(28), height: sz(28), borderRadius: sz(14), alignItems: 'center', justifyContent: 'center' },
  gap: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingLeft: sz(24), paddingVertical: Space.xs, minHeight: sz(44) },
  gapRail: { position: 'absolute', left: sz(25), top: 0, bottom: 0, width: 2, borderRadius: 1, backgroundColor: Colors.plumLine },
  gapChip: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(6),
    marginLeft: Space.lg,
    paddingHorizontal: sz(10),
    paddingVertical: sz(6),
    borderRadius: sz(14),
    backgroundColor: Colors.cardAlt,
  },
  gapChipTight: { backgroundColor: Colors.amber.bg },
  gapText: { ...Type.caption, color: Colors.inkSoft, flexShrink: 1 },
});
