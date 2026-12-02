import { StyleSheet, Text, View } from 'react-native';

import { Colors, Font, fz, Radius, Space, sz, Type } from '@/constants/theme';
import type { Room } from '@/data/types';
import { useI18n } from '@/i18n';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';
import { BED, CHECKLIST, STATUS } from './status';
import { Tag } from './tag';

/** Calm white tile: room number is the hero, then bed type and status. Checkout/stayover is on the room screen. */
export function RoomCard({ room, onPress }: { room: Room; onPress: () => void }) {
  const { t } = useI18n();
  const s = STATUS[room.status];
  const active = room.status === 'in_progress';
  const doneTasks = (room.checks ?? []).filter(Boolean).length;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('room.title', { n: room.number })}, ${t(s.label)}`}
      style={[styles.card, { backgroundColor: s.tint.wash }]}>
      <View style={styles.top}>
        {/* "Do first" sits beside the number (top-right), so urgent cards are no taller than the rest */}
        <View style={styles.numberRow}>
          <Text style={styles.number}>{room.number}</Text>
          {room.rush && (
            <View style={styles.rush}>
              <Icon name="fire" size={sz(14)} color={Colors.rose.fg} />
              <Text style={styles.rushText} numberOfLines={1}>
                {t('rooms.first')}
              </Text>
            </View>
          )}
        </View>
        <Text style={styles.meta} numberOfLines={1}>
          {t(BED[room.bed].label)}
        </Text>
      </View>
      <View style={styles.bottom}>
        {/* same size pill on every card; long statuses use their short card word ("DND") */}
        {/* while cleaning, the chip IS the progress bar: "Cleaning 4/5", its background filled 4/5 — no extra line */}
        <Tag
          chip
          label={active ? `${t(s.label)} ${doneTasks}/${CHECKLIST.length}` : t(s.short ?? s.label)}
          icon={s.icon}
          tint={s.tint}
          progress={active ? doneTasks / CHECKLIST.length : undefined}
        />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: Space.lg,
    gap: Space.lg,
  },
  top: { gap: 2 },
  number: { fontFamily: Font.bold, fontSize: fz(30), letterSpacing: -1, color: Colors.ink },
  meta: { ...Type.caption, color: Colors.inkSoft },
  numberRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: sz(6) },
  rush: { flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 },
  rushText: { ...Type.caption, fontFamily: Font.semibold, color: Colors.rose.fg },
  bottom: { gap: Space.sm },
});
