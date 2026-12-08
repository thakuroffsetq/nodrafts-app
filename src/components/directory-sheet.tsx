import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import { Colors, Font, fz, Radius, Space, sz, Type } from '@/constants/theme';
import type { Person } from '@/data/types';
import { useI18n } from '@/i18n';
import { useApp } from '@/state/app-context';

import { Icon } from './icon';
import { Avatar } from './person-avatar';
import { PressableScale } from './pressable-scale';
import { Sheet } from './sheet';
import { ListSkeleton } from './skeleton';
import { useFitScroll } from '@/hooks/use-fit-scroll';

/**
 * "New message" — the whole staff directory, A–Z with sticky letter headers and search.
 * SectionList virtualises rows, so hundreds of people stay smooth.
 */
export function DirectorySheet({
  visible,
  people,
  initialQuery = '',
  onClose,
  onPick,
}: {
  visible: boolean;
  people: Person[];
  initialQuery?: string;
  onClose: () => void;
  onPick: (p: Person) => void;
}) {
  const fit = useFitScroll();
  const { t } = useI18n();
  const { hotels } = useApp();
  const { height } = useWindowDimensions();
  const [q, setQ] = useState(initialQuery);
  const [lastInitial, setLastInitial] = useState(initialQuery);
  if (initialQuery !== lastInitial) {
    setLastInitial(initialQuery);
    setQ(initialQuery);
  }

  const sections = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = people.filter((p) => !needle || p.name.toLowerCase().includes(needle));
    const map = new Map<string, Person[]>();
    for (const p of list) {
      const k = p.name[0].toUpperCase();
      map.set(k, [...(map.get(k) ?? []), p]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([title, data]) => ({ title, data }));
  }, [people, q]);

  const hotelName = (id: string) => hotels.find((h) => h.id === id)?.name ?? '';

  return (
    <Sheet visible={visible} onClose={onClose} title={t('chat.newMessage')}>
      <View style={styles.search}>
        <Icon name="magnify" size={sz(20)} color={Colors.inkFaint} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t('chat.searchPeople')}
          placeholderTextColor={Colors.inkFaint}
          style={styles.input}
          autoCorrect={false}
        />
        {q ? (
          <PressableScale onPress={() => setQ('')} style={styles.clear} accessibilityLabel="Clear">
            <Icon name="close" size={sz(14)} color={Colors.white} strokeWidth={3} />
          </PressableScale>
        ) : null}
      </View>
      <SectionList
        {...fit.props}
        style={{ height: height * 0.6, flexShrink: 1 }}
        sections={sections}
        keyExtractor={(p) => p.id}
        stickySectionHeadersEnabled
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        initialNumToRender={14}
        renderSectionHeader={({ section }) => (
          <View style={styles.letterRow}>
            <Text style={styles.letter}>{section.title}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <PressableScale onPress={() => onPick(item)} style={styles.row} accessibilityRole="button" accessibilityLabel={item.name}>
            <Avatar name={item.name} size={sz(44)} online={item.online} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {t(`role.${item.role}`)} · {hotelName(item.hotelId)}
              </Text>
            </View>
            {item.online && <Text style={styles.online}>{t('chat.online')}</Text>}
          </PressableScale>
        )}
        ListEmptyComponent={people.length === 0 ? <ListSkeleton rows={6} avatar={44} /> : <Text style={styles.empty}>{t('chat.empty')}</Text>}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.sm,
    height: sz(48),
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    paddingHorizontal: Space.lg,
    marginBottom: Space.sm,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  input: { flex: 1, fontFamily: Font.regular, fontSize: fz(16), color: Colors.ink, height: '100%', outlineStyle: 'none' } as object,
  clear: { width: sz(22), height: sz(22), borderRadius: sz(11), backgroundColor: Colors.inkFaint, alignItems: 'center', justifyContent: 'center' },
  letterRow: { backgroundColor: Colors.bg, paddingTop: Space.md, paddingBottom: 4 },
  letter: { ...Type.overline, color: Colors.accent },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: sz(64) },
  name: { ...Type.bodyStrong, color: Colors.ink },
  meta: { ...Type.caption, color: Colors.inkSoft },
  online: { fontFamily: Font.semibold, fontSize: fz(12), color: Colors.green.fg },
  empty: { ...Type.body, color: Colors.inkSoft, textAlign: 'center', marginTop: Space.xl },
});
