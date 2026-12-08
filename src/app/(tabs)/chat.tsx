import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { SectionLabel } from '@/components/card';
import { ListSkeleton, Shimmer } from '@/components/skeleton';
import { DirectorySheet } from '@/components/directory-sheet';
import { Icon } from '@/components/icon';
import { Appear } from '@/components/motion';
import { Avatar } from '@/components/person-avatar';
import { PressableScale } from '@/components/pressable-scale';
import { ReadTicks } from '@/components/read-ticks';
import { ScreenHeader } from '@/components/screen-header';
import { stickyScroll } from '@/components/sticky-bar';
import { STICKY_FADE, StickyHeader } from '@/components/sticky-header';
import { TAB_BAR_SPACE, TabBarBackdrop } from '@/components/tab-bar';
import { usePlay } from '@/components/use-play';
import { BlurHost, BlurTarget } from '@/components/blur-target';
import { Colors, Font, fz, hexA, MaxWidth, Radius, shadow, shadowSm, Space, sz, Type } from '@/constants/theme';
import type { ChatThread, Person } from '@/data/types';
import { localeTag, useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { api } from '@/services/api';
import { haptic } from '@/services/haptics';
import { useFitScroll } from '@/hooks/use-fit-scroll';

type Filter = 'all' | 'unread' | 'groups' | 'people';
const FILTERS: { id: Filter; label: StringKey }[] = [
  { id: 'all', label: 'chat.filter.all' },
  { id: 'unread', label: 'chat.filter.unread' },
  { id: 'groups', label: 'chat.filter.groups' },
  { id: 'people', label: 'chat.filter.people' },
];
const SEARCH_PEOPLE_LIMIT = 6;

/**
 * Chats, built to scale to a big team:
 *  - filter chips (All / Unread / Groups / People)
 *  - Pinned + Recent, sorted by latest message
 *  - search covers your chats AND the whole staff directory
 *  - ✎ opens the A–Z directory (virtualised) to start a new chat with anyone
 */
export default function ChatListScreen() {
  const fit = useFitScroll();
  const { t } = useI18n();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [people, setPeople] = useState<Person[]>([]);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [dirOpen, setDirOpen] = useState(false);
  const [dirQuery, setDirQuery] = useState('');
  const [scrollY] = useState(() => new Animated.Value(0));
  const [headerH, setHeaderH] = useState(230);
  const [composeTaps, composeTap] = usePlay();

  useFocusEffect(
    useCallback(() => {
      api.threads().then((list) => {
        setThreads(list);
        setLoaded(true);
      });
      api.people().then(setPeople);
    }, [])
  );

  const personOf = useCallback((id?: string) => people.find((p) => p.id === id), [people]);
  const openThread = (th: ChatThread) => router.push({ pathname: '/chat/[id]', params: { id: th.id, name: th.name } });
  const openPerson = async (p: Person) => {
    setDirOpen(false);
    const th = await api.openDirect(p.id);
    openThread(th);
  };

  const needle = q.trim().toLowerCase();
  const searching = needle.length > 0;

  const counts = useMemo(
    () => ({
      all: threads.length,
      unread: threads.filter((x) => x.unread > 0).length,
      groups: threads.filter((x) => x.kind !== 'direct').length,
      people: threads.filter((x) => x.kind === 'direct').length,
    }),
    [threads]
  );

  const visible = threads.filter((x) => {
    if (searching) return x.name.toLowerCase().includes(needle);
    if (filter === 'unread') return x.unread > 0;
    if (filter === 'groups') return x.kind !== 'direct';
    if (filter === 'people') return x.kind === 'direct';
    return true;
  });
  const pinned = !searching && filter === 'all' ? visible.filter((x) => x.pinned) : [];
  const recent = visible.filter((x) => !pinned.includes(x)).sort((a, b) => b.lastAt - a.lastAt);

  // Search also finds people you haven't chatted with yet.
  const chattedWith = new Set(threads.map((x) => x.personId).filter(Boolean));
  const peopleHits = searching ? people.filter((p) => !chattedWith.has(p.id) && p.name.toLowerCase().includes(needle)) : [];

  return (
    <BlurHost>
      <View style={styles.root}>
        <BlurTarget style={{ flex: 1 }}>
          <Animated.ScrollView
            {...fit.props}
            showsVerticalScrollIndicator={false}
            onScroll={stickyScroll(scrollY)}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingTop: headerH - STICKY_FADE + Space.sm, paddingBottom: TAB_BAR_SPACE }}>
            <View style={styles.body}>
              {!loaded && (
                <Shimmer>
                  <ListSkeleton rows={6} />
                </Shimmer>
              )}

              {pinned.length > 0 && (
                <>
                  <SectionLabel>{t('chat.pinned')}</SectionLabel>
                  <Group>
                    {pinned.map((th, i) => (
                      <Row key={th.id} thread={th} person={personOf(th.personId)} last={i === pinned.length - 1} onPress={() => openThread(th)} />
                    ))}
                  </Group>
                </>
              )}

              {recent.length > 0 && (
                <>
                  <SectionLabel>{searching ? t('chat.chats') : t('chat.recent')}</SectionLabel>
                  <Group>
                    {recent.map((th, i) => (
                      <Appear key={`${filter}-${th.id}`} delay={i < 8 ? i * 30 : 0}>
                        <Row thread={th} person={personOf(th.personId)} last={i === recent.length - 1} onPress={() => openThread(th)} />
                      </Appear>
                    ))}
                  </Group>
                </>
              )}

              {/* People from the directory that match the search */}
              {peopleHits.length > 0 && (
                <>
                  <SectionLabel>{t('chat.everyone')}</SectionLabel>
                  <Group>
                    {peopleHits.slice(0, SEARCH_PEOPLE_LIMIT).map((p, i, arr) => (
                      <PersonRow key={p.id} person={p} last={i === arr.length - 1} onPress={() => openPerson(p)} />
                    ))}
                  </Group>
                  {peopleHits.length > SEARCH_PEOPLE_LIMIT && (
                    <PressableScale
                      onPress={() => {
                        setDirQuery(q);
                        setDirOpen(true);
                      }}
                      style={styles.seeAll}>
                      <Text style={styles.seeAllText}>{t('chat.seeAll', { n: peopleHits.length })}</Text>
                      <Icon name="chevron-right" size={sz(18)} color={Colors.accent} />
                    </PressableScale>
                  )}
                </>
              )}

              {loaded && pinned.length + recent.length + peopleHits.length === 0 && (
                <Appear from="scale">
                  <Text style={styles.empty}>{searching ? t('chat.empty') : t('chat.noChats')}</Text>
                </Appear>
              )}
            </View>
          </Animated.ScrollView>
        </BlurTarget>
        {/* soft blur behind the floating tab bar */}
        <TabBarBackdrop />

        {/* Fixed header: title, search and filters stay put; chats scroll under */}
        <StickyHeader scrollY={scrollY} onHeight={setHeaderH}>
          <ScreenHeader
            title={t('chat.title')}
            right={
              <PressableScale
                onPressIn={composeTap}
                onPress={() => {
                  setDirQuery('');
                  setDirOpen(true);
                }}
                style={[styles.compose, shadowSm]}
                accessibilityRole="button"
                accessibilityLabel={t('chat.newMessage')}>
                <Icon name="compose" size={sz(22)} color={Colors.accent} play={composeTaps} />
              </PressableScale>
            }>
            <View style={[styles.search, shadowSm]}>
              <Icon name="magnify" size={sz(22)} color={Colors.inkFaint} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder={t('chat.search')}
                placeholderTextColor={Colors.inkFaint}
                style={styles.searchInput}
                autoCorrect={false}
              />
              {searching && (
                <PressableScale onPress={() => setQ('')} style={styles.clear} accessibilityLabel="Clear">
                  <Icon name="close" size={sz(14)} color={Colors.white} strokeWidth={3} />
                </PressableScale>
              )}
            </View>
          </ScreenHeader>
          <View style={styles.headerBody}>
            {/* Filters */}
            {!searching && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsRow}>
                {FILTERS.map((f) => {
                  const on = filter === f.id;
                  const n = counts[f.id];
                  return (
                    <PressableScale
                      key={f.id}
                      feedback={false}
                      onPress={() => {
                        haptic.select();
                        setFilter(f.id);
                      }}
                      role="tab"
                      accessibilityState={{ selected: on }}
                      style={[styles.chip, on ? styles.chipOn : shadowSm]}>
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>{t(f.label)}</Text>
                      {n > 0 && (
                        <View style={[styles.chipCount, on && styles.chipCountOn, f.id === 'unread' && !on && styles.chipCountHot]}>
                          <Text style={[styles.chipCountText, (on || f.id === 'unread') && { color: Colors.white }]}>{n}</Text>
                        </View>
                      )}
                    </PressableScale>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </StickyHeader>
        <DirectorySheet visible={dirOpen} people={people} initialQuery={dirQuery} onClose={() => setDirOpen(false)} onPick={openPerson} />
      </View>
    </BlurHost>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  return <View style={[styles.group, shadow]}>{children}</View>;
}

function Row({ thread, person, last, onPress }: { thread: ChatThread; person?: Person; last: boolean; onPress: () => void }) {
  const { t, lang } = useI18n();
  const unread = thread.unread > 0;
  const sub = thread.kind === 'channel' && thread.members ? t('chat.members', { n: thread.members }) : null;

  return (
    <PressableScale onPress={onPress} style={[styles.row, !last && styles.divider]} accessibilityRole="button" accessibilityLabel={thread.name}>
      <Avatar name={thread.name} kind={thread.kind} size={sz(44)} online={person?.online} />
      <View style={{ flex: 1, gap: sz(4) }}>
        <View style={styles.rowTop}>
          <Text style={[styles.name, unread && { fontFamily: Font.semibold }]} numberOfLines={1}>
            {thread.kind === 'channel' ? `# ${thread.name}` : thread.name}
          </Text>
          {thread.pinned && <Icon name="pin" size={sz(13)} color={Colors.inkFaint} />}
          {thread.muted && <Icon name="bell-off" size={sz(13)} color={Colors.inkFaint} />}
          <Text style={[styles.time, unread && { color: Colors.accent, fontFamily: Font.medium }]}>
            {thread.lastMessage ? relTime(thread.lastAt, lang, t('chat.now')) : ''}
          </Text>
        </View>
        <View style={styles.rowTop}>
          {thread.lastMine && thread.lastStatus && <ReadTicks status={thread.lastStatus} color={Colors.inkFaint} readColor={Colors.readTick} size={sz(17)} />}
          <Text style={[styles.preview, unread && { color: Colors.ink }]} numberOfLines={1}>
            {thread.lastMine ? (
              <Text style={styles.from}>{t('chat.you')}: </Text>
            ) : thread.lastFrom ? (
              <Text style={styles.from}>{thread.lastFrom}: </Text>
            ) : null}
            {thread.lastMessage || t('chat.sayHi')}
          </Text>
          {unread ? (
            <View style={[styles.badge, thread.muted && { backgroundColor: Colors.inkFaint }]}>
              <Text style={styles.badgeText}>{thread.unread}</Text>
            </View>
          ) : sub ? (
            <Text style={styles.members}>{sub}</Text>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}

function PersonRow({ person, last, onPress }: { person: Person; last: boolean; onPress: () => void }) {
  const { t } = useI18n();
  return (
    <PressableScale onPress={onPress} style={[styles.row, !last && styles.divider]} accessibilityRole="button" accessibilityLabel={person.name}>
      <Avatar name={person.name} size={sz(44)} online={person.online} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={styles.name} numberOfLines={1}>
          {person.name}
        </Text>
        <Text style={styles.preview} numberOfLines={1}>
          {t(`role.${person.role}`)}
          {person.online ? ` · ${t('chat.online')}` : ''}
        </Text>
      </View>
      <View style={styles.sayHi}>
        <Icon name="send" size={sz(16)} color={Colors.accent} />
      </View>
    </PressableScale>
  );
}

function relTime(at: number, lang: 'en' | 'es', now: string) {
  const m = Math.floor((Date.now() - at) / 60_000);
  if (m < 1) return now;
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return new Date(at).toLocaleDateString(localeTag(lang), { month: 'short', day: 'numeric' });
}

const CHIP_SHADOW = 12;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  compose: {
    width: sz(46),
    height: sz(46),
    borderRadius: Radius.lg,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  // same left/right edge as the cards on the other pages (the header itself is inset a little more)
  search: {
    marginHorizontal: Space.lg - Space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    backgroundColor: Colors.card,
    borderRadius: Radius.pill,
    paddingHorizontal: Space.lg,
    height: sz(44),
  },
  searchInput: { flex: 1, fontFamily: Font.regular, fontSize: fz(16), color: Colors.ink, height: '100%', outlineStyle: 'none' } as object,
  clear: { width: sz(22), height: sz(22), borderRadius: sz(11), backgroundColor: Colors.inkFaint, alignItems: 'center', justifyContent: 'center' },

  body: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center', paddingHorizontal: Space.lg, gap: Space.xs },
  // a scrolling row clips whatever is drawn outside it — pad it so the chips' shadows fit,
  // and pull it back with a negative margin so the layout doesn't move
  chips: { gap: Space.sm, paddingHorizontal: Space.lg, paddingVertical: CHIP_SHADOW },
  chipsRow: { marginHorizontal: -Space.lg, marginVertical: -CHIP_SHADOW },
  headerBody: { width: '100%', maxWidth: MaxWidth, alignSelf: 'center', paddingHorizontal: Space.lg },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: sz(6),
    height: sz(34),
    paddingHorizontal: sz(12),
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
  },
  chipOn: { backgroundColor: Colors.accent },
  chipText: { fontFamily: Font.medium, fontSize: fz(14), color: Colors.inkSoft },
  chipTextOn: { color: Colors.white },
  chipCount: {
    minWidth: sz(20),
    height: sz(20),
    borderRadius: sz(10),
    paddingHorizontal: sz(6),
    backgroundColor: hexA(Colors.ink, 0.07),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipCountOn: { backgroundColor: hexA(Colors.white, 0.22) },
  chipCountHot: { backgroundColor: Colors.accent },
  chipCountText: { fontFamily: Font.medium, fontSize: fz(11), color: Colors.inkSoft },

  group: { backgroundColor: Colors.card, borderRadius: Radius.lg, paddingHorizontal: Space.lg, marginBottom: Space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingVertical: sz(16), minHeight: sz(72) },
  divider: { borderBottomWidth: 1, borderBottomColor: Colors.hairline },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: sz(6) },
  name: { fontFamily: Font.medium, fontSize: fz(16), lineHeight: fz(21), color: Colors.ink, flexShrink: 1, marginRight: 'auto' },
  time: { fontFamily: Font.regular, fontSize: fz(12), color: Colors.inkFaint, marginLeft: Space.sm },
  preview: { fontFamily: Font.regular, fontSize: fz(14), lineHeight: fz(19), color: Colors.inkSoft, flex: 1 },
  from: { fontFamily: Font.medium, color: Colors.inkSoft },
  members: { ...Type.caption, color: Colors.inkFaint },
  badge: {
    minWidth: sz(22),
    height: sz(22),
    borderRadius: sz(11),
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: sz(6),
  },
  badgeText: { fontFamily: Font.semibold, fontSize: fz(12), color: Colors.white },
  sayHi: { width: sz(36), height: sz(36), borderRadius: Radius.md, backgroundColor: Colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  seeAll: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, height: sz(44), marginBottom: Space.md },
  seeAllText: { fontFamily: Font.semibold, fontSize: fz(15), color: Colors.accent },
  empty: { ...Type.body, color: Colors.inkSoft, textAlign: 'center', marginTop: Space.xl },
});
