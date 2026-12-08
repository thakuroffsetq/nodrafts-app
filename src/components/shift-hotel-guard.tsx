/**
 * Picks the hotel from the schedule, so nobody has to switch it by hand.
 *
 * Schedule = the plan, GPS = the reality check (only while the app is open — no background tracking):
 *  - shift running at hotel X, nothing says otherwise      → switch to X, toast "rooms switched"
 *  - arrived at the next shift's hotel early (GPS on site)  → switch early, toast "you're at X"
 *  - shift at X started but GPS says they're elsewhere,
 *    or a room here is still being cleaned                  → ASK in a sheet: [Go to X] / [Stay here]
 *  - between shifts / no shift                              → keep the current hotel
 *  - they chose a hotel themselves                          → respected until the next shift starts
 *
 * Checks when the app comes to the front and every minute while it's open (GPS at most every 3 min).
 * Web test hook: add ?at=h2 (or ?at=none) to the URL to fake where the phone is.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Font, fz, hexA, Radius, Space, sz, Type } from '@/constants/theme';
import { toISODate } from '@/data/mock';
import type { Hotel, Room, Shift } from '@/data/types';
import { localeTag, useI18n } from '@/i18n';
import { api } from '@/services/api';
import { haptic } from '@/services/haptics';
import { findNearestHotel, withTimeout } from '@/services/location';
import { useApp } from '@/state/app-context';

import { ConfirmSheet } from './confirm-sheet';
import { HotelLogo } from './hotel-logo';
import { Icon } from './icon';
import { Appear } from './motion';
import { shortName, toMin } from './shift-timeline';

const GPS_EVERY_MS = 3 * 60_000;
/** web test hook, read once on page load (the router rewrites the URL after login) */
const FAKE_AT = Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('at') : null;

type Ask = { shift: Shift; to: Hotel; from: Hotel | null; minutes: number; busyRoom?: string };

export function ShiftHotelGuard() {
  const { user, hotels, hotel, rooms, roomsReady, selectHotel } = useApp();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  // latest values for the timer-driven check (kept in refs so the interval doesn't restart)
  const latest = useRef({ hotel, hotels, rooms, roomsReady, shifts });
  useEffect(() => {
    latest.current = { hotel, hotels, rooms, roomsReady, shifts };
  }, [hotel, hotels, rooms, roomsReady, shifts]);
  /** shifts already dealt with (switched, asked or the user stayed) — never nag twice for one shift */
  const handled = useRef(new Set<string>());
  const gps = useRef<{ at: string | null; when: number }>({ at: null, when: 0 });

  useEffect(() => {
    if (user) api.shifts(user.id).then(setShifts);
  }, [user]);

  const showToast = useCallback((text: string) => {
    haptic.soft();
    setToast({ id: Date.now(), text });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(id);
  }, [toast]);

  /** Which of the user's hotels the phone is at right now (null = not at any / unknown). */
  const whereAmI = useCallback(async (list: Hotel[]): Promise<string | null> => {
    if (FAKE_AT) return FAKE_AT === 'none' ? null : FAKE_AT;
    if (Date.now() - gps.current.when < GPS_EVERY_MS) return gps.current.at;
    const near = await withTimeout(findNearestHotel(list, false), 4000, { status: 'error' } as const);
    const at = near.status === 'ok' && near.onSite ? near.hotel.id : null;
    gps.current = { at, when: Date.now() };
    return at;
  }, []);

  const check = useCallback(async () => {
    const { hotel: cur, hotels: list, rooms: here, roomsReady: ready, shifts: all } = latest.current;
    // wait for this hotel's rooms, so a room still being cleaned here is known before deciding
    if (!all.length || !list.length || !ready) return;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const today = all.filter((s) => s.date === toISODate(now)).sort((a, b) => a.start.localeCompare(b.start));
    const current = today.find((s) => toMin(s.start) <= nowMin && nowMin < toMin(s.end));
    const next = today.find((s) => toMin(s.start) > nowMin);
    const byId = (id: string) => list.find((h) => h.id === id);
    const busy: Room | undefined = here.find((r) => r.status === 'in_progress');
    const at = await whereAmI(list);

    // Between shifts and already standing in the next shift's hotel: switch early.
    // (GPS is strong evidence here, so an unfinished room back at the old hotel doesn't block it)
    if (!current && next && at === next.hotelId && cur?.id !== at && !handled.current.has(next.id)) {
      handled.current.add(next.id);
      selectHotel(next.hotelId, true);
      showToast(t('auto.arrived', { hotel: byId(next.hotelId)?.name ?? '' }));
      return;
    }
    if (!current || handled.current.has(current.id)) return;
    if (current.hotelId === cur?.id) {
      handled.current.add(current.id); // already in the right place
      return;
    }
    const to = byId(current.hotelId);
    if (!to) return;
    handled.current.add(current.id);

    // Something says "not yet": they're still somewhere else, or a room here is mid-clean → ask.
    if ((at && at !== current.hotelId) || busy) {
      haptic.warning();
      setAsk({ shift: current, to, from: cur, minutes: nowMin - toMin(current.start), busyRoom: busy?.number });
      setAskOpen(true);
      return;
    }
    selectHotel(current.hotelId, at === current.hotelId);
    showToast(t(at === current.hotelId ? 'auto.arrived' : 'auto.switched', { hotel: to.name }));
  }, [selectHotel, showToast, t, whereAmI]);

  // run: when shifts arrive, every minute, and whenever the app comes back to the front
  useEffect(() => {
    check();
    const tick = setInterval(check, 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearInterval(tick);
      sub.remove();
    };
  }, [check, shifts, roomsReady]);

  const fmtTime = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return new Date(2000, 0, 1, h, m).toLocaleTimeString(localeTag(lang), { hour: 'numeric', minute: '2-digit' });
  };

  return (
    <>
      {ask && (
        <ConfirmSheet
          visible={askOpen}
          onClose={() => setAskOpen(false)}
          icon="map-marker-radius-outline"
          tint={Colors.slate}
          title={t('auto.title', { time: fmtTime(ask.shift.start), hotel: ask.to.name })}
          message={ask.minutes > 0 ? t('auto.started', { m: ask.minutes }) : t('auto.startsNow')}
          confirm={{
            label: t('auto.go', { hotel: shortName(ask.to) }),
            icon: 'map-marker-check-outline',
            onPress: () => {
              selectHotel(ask.to.id);
              haptic.success();
            },
          }}
          cancelLabel={ask.from ? t('auto.stay', { hotel: shortName(ask.from) }) : undefined}>
          {/* where they are → where the shift is */}
          <View style={styles.move}>
            {ask.from && (
              <View style={[styles.place, { opacity: 0.6 }]}>
                <HotelLogo hotel={ask.from} size={sz(26)} round />
                <Text style={styles.placeText} numberOfLines={1}>
                  {shortName(ask.from)}
                </Text>
              </View>
            )}
            <Icon name="arrow-right" size={sz(20)} color={Colors.inkFaint} playOnMount />
            <View style={styles.place}>
              <HotelLogo hotel={ask.to} size={sz(26)} round />
              <Text style={[styles.placeText, { color: Colors.ink }]} numberOfLines={1}>
                {shortName(ask.to)}
              </Text>
            </View>
          </View>
          {ask.busyRoom && (
            <View style={styles.busy}>
              <Icon name="timer-sand" size={sz(16)} color={Colors.amber.fg} />
              <Text style={styles.busyText}>{t('auto.busy', { n: ask.busyRoom })}</Text>
            </View>
          )}
        </ConfirmSheet>
      )}

      {toast && (
        <Appear key={toast.id} from="down" distance={14} style={[styles.toastWrap, { top: insets.top + Space.sm }]}>
          <View style={styles.toast} pointerEvents="none">
            <Icon name="map-marker-check-outline" size={sz(18)} color={Colors.green.fg} />
            <Text style={styles.toastText} numberOfLines={2}>
              {toast.text}
            </Text>
          </View>
        </Appear>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  move: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Space.sm, marginTop: Space.sm },
  place: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(6),
    height: sz(38),
    paddingLeft: sz(6),
    paddingRight: Space.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.hairline,
    flexShrink: 1,
  },
  placeText: { fontFamily: Font.semibold, fontSize: fz(14), color: Colors.inkSoft, flexShrink: 1 },
  busy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(6),
    alignSelf: 'center',
    marginTop: Space.md,
    paddingHorizontal: Space.md,
    paddingVertical: sz(7),
    borderRadius: Radius.pill,
    backgroundColor: Colors.amber.bg,
  },
  busyText: { ...Type.caption, fontFamily: Font.semibold, color: Colors.amber.fg },
  toastWrap: { position: 'absolute', left: Space.lg, right: Space.lg, alignItems: 'center', zIndex: 60 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    maxWidth: 480,
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    borderRadius: Radius.lg,
    backgroundColor: Colors.green.bg,
    borderWidth: 1,
    borderColor: Colors.green.border,
    boxShadow: `0 6px 18px ${hexA(Colors.shade, 0.1)}`,
  } as object,
  toastText: { flexShrink: 1, fontFamily: Font.semibold, fontSize: fz(14), color: Colors.green.fg },
});
