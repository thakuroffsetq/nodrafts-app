import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, Easing, FlatList, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AllDoneMoment } from '@/components/all-done-moment';
import { EmptyState } from '@/components/card';
import { HotelSwitchSheet } from '@/components/hotel-switch-sheet';
import { Icon } from '@/components/icon';
import { Appear } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { ProgressPill } from '@/components/progress-pill';
import { RoomCard } from '@/components/room-card';
import { ScreenHeader } from '@/components/screen-header';
import { stickyScroll } from '@/components/sticky-bar';
import { Frosted } from '@/components/frosted';
import { ProgressRing } from '@/components/progress-ring';
import { Segmented } from '@/components/segmented';
import { Bone, RoomsSkeleton, Shimmer } from '@/components/skeleton';
import { isDone } from '@/components/status';
import { TAB_BAR_SPACE, TabBarBackdrop } from '@/components/tab-bar';
import { usePlay } from '@/components/use-play';
import { BlurHost, BlurTarget } from '@/components/blur-target';
import { Colors, Font, fz, MaxWidth, Space, sz, Type } from '@/constants/theme';
import type { Room } from '@/data/types';
import { localeTag, useI18n } from '@/i18n';
import { haptic } from '@/services/haptics';
import type { StringKey } from '@/i18n/strings';
import { useApp } from '@/state/app-context';
import { useCelebration } from '@/state/celebration';
import { useFitScroll } from '@/hooks/use-fit-scroll';

type Filter = 'todo' | 'done' | 'all';

/** Order rooms by what the housekeeper should do next. */
const ORDER: Record<Room['status'], number> = { in_progress: 0, dirty: 1, dnd: 2, clean: 3, inspected: 4 };
const sortRooms = (a: Room, b: Room) => ORDER[a.status] - ORDER[b.status] || Number(b.rush) - Number(a.rush) || a.number.localeCompare(b.number);

function greetingKey(): StringKey {
  const h = new Date().getHours();
  return h < 12 ? 'rooms.morning' : h < 18 ? 'rooms.afternoon' : 'rooms.evening';
}

export default function RoomsScreen() {
  const fit = useFitScroll({ keepBounce: true });
  const { t, lang } = useI18n();
  const { user, hotel, hotels, hotelByLocation, rooms, roomsLoading, roomsReady, refreshRooms } = useApp();
  const [filter, setFilter] = useState<Filter>('todo');
  const [hotelSheet, setHotelSheet] = useState(false);
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const listRef = useRef<FlatList<Room>>(null);
  const [headerH, setHeaderH] = useState(0);
  const [scrollY] = useState(() => new Animated.Value(0));
  const [hotelTaps, hotelTap] = usePlay();

  const { heldDone, pulse } = useCelebration();
  // While a "Nice work!" coin is in the air, show the old count; it ticks up when the coin lands.
  const done = heldDone ?? rooms.filter((r) => isDone(r.status)).length;
  const todo = rooms.length - done;
  const allDone = rooms.length > 0 && todo === 0;

  // ── Compact bar ──────────────────────────────────────────────────────────
  // The full header scrolls away with the cards like normal content. Once the filters have
  // gone under the top edge, a slim bar (ring + small filters) glides in with its own easing,
  // instead of the header being dragged and stopped dead against the screen edge.
  const barTop = insets.top + Space.sm + 2;
  const barH = barTop + BAR_ROW + Space.sm;
  // the moment the big filters start sliding under the bar (header ends with filters + bottom padding)
  const compactAt = Math.max(1, headerH - Space.lg - FILTERS_H - barH + Space.sm);
  const [compact, setCompact] = useState(false);
  const [show] = useState(() => new Animated.Value(0));
  const compactRef = useRef(false);
  useEffect(() => {
    if (!roomsReady || !headerH) return;
    const id = scrollY.addListener(({ value }) => {
      // small hysteresis so it doesn't flicker when resting right at the edge
      const next = compactRef.current ? value > compactAt - 16 : value > compactAt;
      if (next === compactRef.current) return;
      compactRef.current = next;
      setCompact(next);
      haptic.soft();
    });
    return () => scrollY.removeListener(id);
  }, [scrollY, compactAt, roomsReady, headerH]);
  useEffect(() => {
    Animated.timing(show, {
      toValue: compact ? 1 : 0,
      duration: compact ? 320 : 220,
      easing: compact ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [compact, show]);
  // The last room just got done (the coin landed): glide back up so the pill's bloom is seen,
  // and play the centre-stage moment in sync with the pill's check. Only for a real transition —
  // not when the app simply opens on a day that's already finished.
  const prevAllDone = useRef<boolean | null>(null);
  const [celebrating, setCelebrating] = useState(false); // empty-state picture hidden until the sparkles land
  const [moment, setMoment] = useState(0);
  const sparklesSpot = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!roomsReady) return;
    const prev = prevAllDone.current;
    prevAllDone.current = allDone;
    if (prev !== false || !allDone) return;
    if (compactRef.current) listRef.current?.scrollToOffset({ offset: 0, animated: true });
    setCelebrating(true);
    const id = setTimeout(() => setMoment(Date.now()), 1450);
    return () => clearTimeout(id);
  }, [allDone, roomsReady]);

  // switching filters from the slim bar: keep the bar, show the new list from its first card
  const pickFromBar = (v: Filter) => {
    setFilter(v);
    requestAnimationFrame(() => listRef.current?.scrollToOffset({ offset: compactAt + 1, animated: false }));
  };
  const rowY = show.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] });
  const rowScale = show.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] });
  // phones: frost the status-bar strip as soon as content starts moving under it
  const statusBg = scrollY.interpolate({ inputRange: [0, 12], outputRange: [0, 1], extrapolate: 'clamp' });

  const list = useMemo(
    () => rooms.filter((r) => (filter === 'all' ? true : filter === 'done' ? isDone(r.status) : !isDone(r.status))).sort(sortRooms),
    [rooms, filter]
  );

  const firstName = user?.name.split(' ')[0] ?? '';
  const date = new Date().toLocaleDateString(localeTag(lang), { weekday: 'long', month: 'short', day: 'numeric' });

  const multiHotel = hotels.length > 1;
  const filterItems = [
    { id: 'todo' as const, label: t('rooms.filter.todo'), count: todo },
    { id: 'done' as const, label: t('rooms.filter.done'), count: done },
    { id: 'all' as const, label: t('rooms.filter.all'), count: rooms.length },
  ];
  // full header: scrolls with the list
  const header = (
    <View onLayout={(e) => setHeaderH(Math.round(e.nativeEvent.layout.height))} style={{ paddingBottom: Space.lg }}>
      <ScreenHeader>
        <View style={{ gap: 2 }}>
          {hotel && (
            <PressableScale
              onPressIn={hotelTap}
              onPress={() => multiHotel && setHotelSheet(true)}
              disabled={!multiHotel}
              style={styles.hotelLine}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`${hotel.name}. ${t('hotel.switch')}`}>
              <Icon
                name={hotelByLocation ? 'map-marker-check-outline' : 'map-marker-outline'}
                size={sz(17)}
                color={Colors.plum}
                strokeWidth={2.3}
                play={hotelTaps}
              />
              <Text style={styles.hotelName} numberOfLines={1}>
                {hotel.name}
              </Text>
              {multiHotel && <Icon name="chevron-down" size={sz(16)} color={Colors.plum} strokeWidth={2.4} play={hotelTaps} />}
            </PressableScale>
          )}
          <Text style={styles.date}>{date.charAt(0).toUpperCase() + date.slice(1)}</Text>
          <Text style={styles.greeting}>
            {t(greetingKey())}, {firstName}
          </Text>
        </View>
      </ScreenHeader>
      <View style={[styles.body, { marginTop: Space.md }]}>
        {roomsReady ? (
          <>
            <ProgressPill
              pulse={pulse}
              done={done}
              total={rooms.length}
              rightLabel={allDone ? t('rooms.done') : t('rooms.left', { n: todo })}
              doneTitle={t('rooms.allDonePill')}
              doneSub={t('rooms.progress', { done, total: rooms.length })}
            />
            <View style={{ marginTop: Space.md }}>
              <Segmented<Filter> value={filter} onChange={setFilter} items={filterItems} />
            </View>
          </>
        ) : (
          // loading: placeholder pill + filters
          <Shimmer>
            <Bone h={sz(44)} r={sz(22)} />
            <Bone h={sz(54)} r={sz(27)} style={{ marginTop: Space.md }} />
          </Shimmer>
        )}
      </View>
    </View>
  );

  return (
    <BlurHost>
      <View style={styles.root}>
        <BlurTarget style={{ flex: 1 }}>
          <Animated.FlatList
            {...fit.props}
            ref={listRef}
            showsVerticalScrollIndicator={false}
            onScroll={stickyScroll(scrollY)}
            scrollEventThrottle={16}
            data={roomsReady ? list : []}
            numColumns={2}
            keyExtractor={(r) => r.id}
            columnWrapperStyle={styles.row}
            ListHeaderComponent={header}
            // only while the slim bar is showing: stay tall enough that a short filtered list still sits under it
            contentContainerStyle={{ flexGrow: 1, paddingBottom: TAB_BAR_SPACE, minHeight: compact ? winH + compactAt + barH : undefined }}
            refreshControl={
              <RefreshControl
                refreshing={roomsLoading}
                onRefresh={() => {
                  haptic.select();
                  refreshRooms();
                }}
                tintColor={Colors.plum}
                progressViewOffset={insets.top}
              />
            }
            renderItem={({ item, index }) => (
              <Appear delay={Math.min(index, 8) * 35} style={{ flex: 1 / 2 }}>
                <RoomCard room={item} onPress={() => router.push({ pathname: '/room/[id]', params: { id: item.id } })} />
              </Appear>
            )}
            ListEmptyComponent={
              !roomsReady ? (
                <RoomsSkeleton />
              ) : roomsLoading ? undefined : (
                // fills the space between the filters and the tab bar, message centred in it
                <View style={[styles.body, styles.emptyFill]}>
                  <Appear from="scale">
                    {filter === 'todo' && rooms.length ? (
                      <EmptyState
                        illo="sparkles"
                        tint={Colors.green}
                        title={t('rooms.nothingLeft')}
                        sub={t('rooms.allDoneSub')}
                        illoRef={sparklesSpot}
                        hideIllo={celebrating}
                      />
                    ) : (
                      <EmptyState illo="bed" title={t('rooms.empty')} sub={t('rooms.emptySub')} />
                    )}
                  </Appear>
                </View>
              )
            }
          />
        </BlurTarget>
        {/* soft blur behind the floating tab bar */}
        <TabBarBackdrop />
        {insets.top > 0 && <Frosted fade="bottom" fadePx={8} opacity={statusBg} style={[styles.overlay, { height: insets.top + 8 }]} />}
        {/* Slim pinned bar: progress ring + compact filters, glides in once the big header is gone */}
        <View style={[styles.overlay, { height: barH + BAR_FADE }]} pointerEvents={compact ? 'box-none' : 'none'}>
          <Frosted fade="bottom" fadePx={BAR_FADE + 8} opacity={show} style={StyleSheet.absoluteFill} />
          <Animated.View style={[styles.body, styles.barRow, { marginTop: barTop, opacity: show, transform: [{ translateY: rowY }, { scale: rowScale }] }]}>
            <ProgressRing done={done} total={rooms.length} pulse={pulse} target={compact} />
            <View style={{ flex: 1 }}>
              <Segmented<Filter> compact value={filter} onChange={pickFromBar} items={filterItems} />
            </View>
          </Animated.View>
        </View>
        {/* every room done: sparkles + confetti from the centre, then the sparkles settle into the empty state */}
        {moment !== 0 && (
          <AllDoneMoment
            key={moment}
            title={t('rooms.allDoneBig')}
            sub={t('rooms.allDoneCheer', { name: firstName })}
            targetRef={sparklesSpot}
            onDone={() => {
              setMoment(0);
              setCelebrating(false);
            }}
          />
        )}
        <HotelSwitchSheet visible={hotelSheet} onClose={() => setHotelSheet(false)} />
      </View>
    </BlurHost>
  );
}

const BAR_ROW = sz(40);
const BAR_FADE = 22;
/** Height of the full-size filter control (Segmented default). */
const FILTERS_H = sz(46) + 8;

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20 },
  barRow: { height: BAR_ROW, flexDirection: 'row', alignItems: 'center', gap: Space.md },
  root: { flex: 1, backgroundColor: Colors.bg },
  hotelLine: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', maxWidth: '100%', minHeight: sz(32), marginBottom: 2 },
  hotelName: { fontFamily: Font.semibold, fontSize: fz(15), color: Colors.plum, flexShrink: 1 },
  date: { ...Type.title, color: Colors.ink },
  greeting: { ...Type.callout, color: Colors.inkSoft },
  body: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center', paddingHorizontal: Space.lg },
  emptyFill: { flex: 1, justifyContent: 'center', paddingBottom: Space.xl },
  row: { gap: Space.md, paddingHorizontal: Space.lg, marginBottom: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
});
