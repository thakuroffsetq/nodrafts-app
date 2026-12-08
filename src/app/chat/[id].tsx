import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Avatar } from '@/components/person-avatar';
import { useKeyboardShown } from '@/hooks/use-keyboard-shown';
import { useKeyboardViewport } from '@/hooks/use-keyboard-viewport';
import { Frosted } from '@/components/frosted';
import { Illo } from '@/components/illo';
import { BubblesSkeleton } from '@/components/skeleton';
import { Appear, useReducedMotion } from '@/components/motion';
import { PressableScale } from '@/components/pressable-scale';
import { ReadTicks } from '@/components/read-ticks';
import { usePlay } from '@/components/use-play';
import { BlurHost, BlurTarget } from '@/components/blur-target';
import { Colors, Font, fz, hexA, MaxWidth, MutedPalette, Radius, shadowSm, Space, sz, Type } from '@/constants/theme';
import type { ChatMessage, ChatThread, Person } from '@/data/types';
import { localeTag, useI18n } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { api } from '@/services/api';
import { haptic } from '@/services/haptics';

/** One-tap replies so nobody has to type for the common cases. */
const QUICK: StringKey[] = ['chat.quick.ok', 'chat.quick.done', 'chat.quick.supplies', 'chat.quick.help', 'chat.quick.late'];

export default function ChatThreadScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const [backTaps, backTap] = usePlay();
  const [sends, sendTap] = usePlay();
  const [focused, setFocused] = useState(false);
  const [headerH, setHeaderH] = useState(96);
  const kbViewport = useKeyboardViewport();
  // keyboard up: it already covers the navigation bar, so the composer sits right on it
  const bottomInset = useKeyboardShown() ? 0 : insets.bottom;
  const [composerH, setComposerH] = useState(120);

  // Header info: avatar + "Online" / role / member count.
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [person, setPerson] = useState<Person | null>(null);
  useEffect(() => {
    api.thread(id).then((th) => {
      setThread(th);
      if (th?.personId) api.people().then((ps) => setPerson(ps.find((p) => p.id === th.personId) ?? null));
    });
  }, [id]);
  const headerSub =
    thread?.kind === 'channel' && thread.members
      ? t('chat.members', { n: thread.members })
      : thread?.kind === 'assistant'
        ? 'AI'
        : person
          ? person.online
            ? t('chat.online')
            : t(`role.${person.role}`)
          : null;

  // Messages present on open don't animate; new ones slide in.
  const [initialIds, setInitialIds] = useState<Set<string> | null>(null);
  useEffect(() => {
    api.messages(id).then((list) => {
      setInitialIds(new Set(list.map((m) => m.id)));
      setMessages(list);
    });
  }, [id]);

  const send = async (body: string) => {
    const clean = body.trim();
    if (!clean) return;
    haptic.press();
    sendTap();
    setText('');
    const msg = await api.sendMessage(id, clean);
    setMessages((m) => [...m, msg]);
    // Mock delivery receipts (real app: from the server): delivered ✓✓, then read ✓✓ blue.
    const mark = (status: 'delivered' | 'read') => setMessages((m) => m.map((x) => (x.id === msg.id ? { ...x, status } : x)));
    setTimeout(() => mark('delivered'), 800);
    setTimeout(() => mark('read'), 2400);
    requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
  };

  const loading = !initialIds;
  const firstName = (name ?? '').split(' ')[0];

  return (
    // web: size to the area above the keyboard so the header never gets pushed off-screen
    <BlurHost>
      <View style={[styles.root, kbViewport && { height: kbViewport.height, flex: undefined, transform: [{ translateY: kbViewport.top }] }]}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
          {/* The keyboard padding only moves in-flow children: this inner view shrinks, and the
              absolutely-placed list, header and composer are positioned inside it. */}
          <View style={{ flex: 1 }}>
            {/* Messages scroll *under* the frosted header and composer */}
            <BlurTarget style={StyleSheet.absoluteFill}>
              <FlatList
                showsVerticalScrollIndicator={false}
                ref={listRef}
                style={StyleSheet.absoluteFill}
                data={loading ? [] : messages}
                keyExtractor={(m) => m.id}
                // start below the header's soft fade band (its paddingBottom), so the first item ("Today") isn't blurred
                contentContainerStyle={[styles.list, { paddingTop: headerH + HEADER_FADE + Space.xs, paddingBottom: composerH + Space.md }]}
                onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
                keyboardShouldPersistTaps="handled"
                ListHeaderComponent={
                  messages.length ? (
                    <View style={styles.dayChip}>
                      <Text style={styles.dayText}>{t('schedule.today')}</Text>
                    </View>
                  ) : undefined
                }
                ListEmptyComponent={
                  loading ? (
                    <BubblesSkeleton />
                  ) : (
                    <Appear from="scale" style={styles.empty}>
                      <Illo name="chat" size={sz(104)} />
                      <Text style={styles.emptyTitle}>{t('chat.emptyTitle')}</Text>
                      <Text style={styles.emptySub}>
                        {thread?.kind === 'direct' && firstName ? t('chat.emptySub', { name: firstName }) : t('chat.emptySubGroup')}
                      </Text>
                      <View style={styles.starters}>
                        {STARTERS.map((k, i) => (
                          <Appear key={k} from="up" delay={150 + i * 70}>
                            <PressableScale feedback={false} onPress={() => send(t(k))} style={[styles.starter, shadowSm]} accessibilityRole="button">
                              <Text style={styles.starterText}>{t(k)}</Text>
                            </PressableScale>
                          </Appear>
                        ))}
                      </View>
                    </Appear>
                  )
                }
                renderItem={({ item, index }) => {
                  const prev = messages[index - 1];
                  const first = !prev || prev.fromMe !== item.fromMe || prev.author !== item.author || item.at - prev.at > 5 * 60_000;
                  return (
                    <Bubble
                      animate={!!initialIds && !initialIds.has(item.id)}
                      msg={item}
                      first={first}
                      // sender names only where several people post (channels); in a 1:1 chat it's obvious who wrote it
                      showAuthor={thread?.kind === 'channel'}
                      time={new Date(item.at).toLocaleTimeString(localeTag(lang), { hour: 'numeric', minute: '2-digit' })}
                    />
                  );
                }}
              />
            </BlurTarget>

            {/* Floating frosted header — blur dissolves downward, no divider line */}
            <Frosted fade="bottom" style={[styles.header, { paddingTop: insets.top + Space.sm }]}>
              <View style={styles.headerInner} onLayout={(e) => setHeaderH(e.nativeEvent.layout.height + insets.top + Space.sm)}>
                <PressableScale
                  onPressIn={backTap}
                  onPress={() => router.back()}
                  style={[styles.back, shadowSm]}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.back')}>
                  <Icon name="arrow-left" size={sz(22)} color={Colors.ink} play={backTaps} />
                </PressableScale>
                <Avatar name={name ?? thread?.name ?? ''} kind={thread?.kind ?? 'direct'} size={sz(40)} online={person?.online} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.title} numberOfLines={1}>
                    {thread?.kind === 'channel' ? `# ${name}` : name}
                  </Text>
                  {headerSub ? (
                    <Text style={[styles.headerSub, person?.online && { color: Colors.green.fg }]} numberOfLines={1}>
                      {headerSub}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Frosted>

            {/* Floating frosted composer — blur dissolves upward */}
            <Frosted fade="top" style={[styles.composer, { paddingBottom: bottomInset + Space.sm }]}>
              <View onLayout={(e) => setComposerH(e.nativeEvent.layout.height + bottomInset + Space.sm + Space.xl)}>
                {messages.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.quickRow}
                    contentContainerStyle={styles.quick}
                    keyboardShouldPersistTaps="handled">
                    {QUICK.map((k) => (
                      <PressableScale key={k} feedback={false} onPress={() => send(t(k))} style={[styles.chip, shadowSm]} accessibilityRole="button">
                        <Text style={styles.chipText}>{t(k)}</Text>
                      </PressableScale>
                    ))}
                  </ScrollView>
                )}
                <View style={styles.inputRow}>
                  <View style={[styles.inputBox, shadowSm, focused && styles.inputBoxFocused]}>
                    <TextInput
                      value={text}
                      onChangeText={setText}
                      placeholder={t('chat.typePh')}
                      placeholderTextColor={Colors.inkFaint}
                      selectionColor={Colors.accent}
                      style={styles.input}
                      multiline
                      // web renders a 2-row textarea by default — keep it one line until it grows
                      {...(Platform.OS === 'web' ? { rows: 1 } : {})}
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      onSubmitEditing={() => send(text)}
                      blurOnSubmit={Platform.OS === 'web'}
                    />
                  </View>
                  <SendButton active={!!text.trim()} plays={sends} onPress={() => send(text)} />
                </View>
              </View>
            </Frosted>
          </View>
        </KeyboardAvoidingView>
      </View>
    </BlurHost>
  );
}

/** Big one-tap openers for an empty chat. */
const STARTERS: StringKey[] = ['chat.quick.hi', 'chat.quick.ok', 'chat.quick.help'];

// muted tones (same family as the avatars) — tells senders apart without loud colour
const AUTHOR_COLORS = MutedPalette;
const authorColor = (name: string) => AUTHOR_COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AUTHOR_COLORS.length];

/** WhatsApp-style bubble: time (and ✓✓ for mine) sit inside the bubble, bottom-right. */
function SendButton({ active, plays, onPress }: { active: boolean; plays: number; onPress: () => void }) {
  const reduced = useReducedMotion();
  const [v] = useState(() => new Animated.Value(active ? 1 : 0));
  useEffect(() => {
    if (reduced) v.setValue(active ? 1 : 0);
    else Animated.spring(v, { toValue: active ? 1 : 0, useNativeDriver: true, speed: 20, bounciness: 8 }).start();
  }, [active, v, reduced]);
  return (
    <Animated.View
      style={{
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }],
      }}>
      <PressableScale
        feedback={false}
        onPress={onPress}
        disabled={!active}
        style={styles.send}
        accessibilityRole="button"
        accessibilityLabel="Send">
        <Icon name="arrow-up" size={sz(24)} color={Colors.white} strokeWidth={2.6} play={plays} />
      </PressableScale>
    </Animated.View>
  );
}

function Bubble({ msg, first, time, animate, showAuthor }: { msg: ChatMessage; first: boolean; time: string; animate: boolean; showAuthor: boolean }) {
  const mine = msg.fromMe;
  const body = (
    <>
      {!mine && first && showAuthor && <Text style={[styles.author, { color: authorColor(msg.author) }]}>{msg.author}</Text>}
      {/* Text + meta wrap together: same line when it fits, meta drops below-right when it doesn't. */}
      <View style={styles.content}>
        <Text style={[styles.msg, mine && { color: Colors.white }]}>{msg.text}</Text>
        <View style={styles.meta} pointerEvents="none">
          <Text style={[styles.metaTime, mine && { color: hexA(Colors.white, 0.7) }]}>{time}</Text>
          {mine && <ReadTicks status={msg.status ?? 'sent'} color={hexA(Colors.white, 0.75)} />}
        </View>
      </View>
    </>
  );
  const bubble = mine ? (
    <LinearGradient colors={[Colors.accent, Colors.accent]} style={[styles.bubble, styles.mine, first && styles.mineTail, animate && styles.fill]}>
      {body}
    </LinearGradient>
  ) : (
    <View style={[styles.bubble, styles.theirs, first && styles.theirsTail, shadowSm, animate && styles.fill]}>{body}</View>
  );
  return (
    <View style={[styles.row, { justifyContent: mine ? 'flex-end' : 'flex-start', marginTop: first ? Space.md : 3 }]}>
      {animate ? (
        <Appear from={mine ? 'right' : 'left'} distance={14} duration={260} style={styles.bubbleWrapAnim}>
          {bubble}
        </Appear>
      ) : (
        bubble
      )}
    </View>
  );
}

/** soft fade band under the frosted header — content starts below it */
const HEADER_FADE = Space.xl + Space.sm;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  // floating header: extra bottom padding is where the blur fades out
  header: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: Space.lg, paddingBottom: HEADER_FADE, zIndex: 5 },
  headerInner: { flexDirection: 'row', alignItems: 'center', gap: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  back: { width: sz(44), height: sz(44), borderRadius: Radius.md, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center' },
  headerSub: { ...Type.caption, color: Colors.inkSoft, marginTop: -1 },
  title: { ...Type.headline, fontFamily: Font.medium, color: Colors.ink, flex: 1 },
  list: { flexGrow: 1, paddingHorizontal: Space.md, width: '100%', maxWidth: MaxWidth, alignSelf: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Space.xl, gap: Space.sm },
  emptyTitle: { ...Type.headline, color: Colors.ink, marginTop: Space.md },
  emptySub: { ...Type.body, color: Colors.inkSoft, textAlign: 'center' },
  starters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Space.sm, marginTop: Space.lg },
  starter: { height: sz(48), paddingHorizontal: Space.lg, borderRadius: Radius.pill, backgroundColor: Colors.card, justifyContent: 'center' },
  starterText: { fontFamily: Font.medium, fontSize: fz(16), color: Colors.ink },
  dayChip: {
    alignSelf: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.pill,
    paddingHorizontal: Space.md,
    paddingVertical: 5,
    marginBottom: Space.xs,
    ...shadowSm,
  },
  dayText: { ...Type.caption, fontFamily: Font.semibold, color: Colors.inkSoft },
  row: { flexDirection: 'row' },
  bubble: { maxWidth: '80%', paddingLeft: sz(12), paddingRight: sz(10), paddingTop: sz(7), paddingBottom: sz(6), borderRadius: Radius.md },
  mine: {},
  mineTail: { borderTopRightRadius: 4 },
  theirs: { backgroundColor: Colors.card },
  theirsTail: { borderTopLeftRadius: 4 },
  author: { fontFamily: Font.medium, fontSize: fz(13), marginBottom: 2 },
  msg: { fontFamily: Font.regular, fontSize: fz(17), lineHeight: fz(23), color: Colors.ink, flexShrink: 1 },
  content: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: sz(10) },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 'auto', marginBottom: -1, height: sz(18) },
  metaTime: { fontFamily: Font.medium, fontSize: fz(11), color: Colors.inkFaint },
  // floating composer: extra top padding is where the blur fades in
  composer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: Space.xl, zIndex: 5 },
  // room above for the chips' shadows (a scrolling row clips them), pulled back so nothing moves
  quick: { gap: Space.sm, paddingHorizontal: Space.lg, paddingBottom: Space.md, paddingTop: 10 },
  quickRow: { marginTop: -10 },
  chip: { paddingHorizontal: Space.lg, height: sz(42), borderRadius: Radius.pill, backgroundColor: Colors.card, justifyContent: 'center' },
  chipText: { fontFamily: Font.medium, fontSize: fz(15), color: Colors.ink },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Space.sm,
    paddingHorizontal: Space.lg,
    width: '100%',
    maxWidth: MaxWidth,
    alignSelf: 'center',
  },
  inputBox: {
    flex: 1,
    minHeight: sz(52),
    maxHeight: 132,
    justifyContent: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.hairline,
    paddingHorizontal: Space.lg,
    paddingVertical: sz(13),
  },
  inputBoxFocused: { borderColor: Colors.accentLine },
  input: {
    fontFamily: Font.regular,
    fontSize: fz(17),
    lineHeight: fz(22),
    color: Colors.ink,
    padding: 0,
    margin: 0,
    maxHeight: 104,
    outlineStyle: 'none',
  } as object,
  bubbleWrapAnim: { maxWidth: '80%', flexDirection: 'row' },
  fill: { maxWidth: '100%' },
  send: { width: sz(52), height: sz(52), borderRadius: Radius.lg, backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center' },
});
