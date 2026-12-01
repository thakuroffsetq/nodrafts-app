import { StyleSheet, Text, View } from 'react-native';

import { Colors, Font, fz, Radius, shadow, Space, sz, Type } from '@/constants/theme';
import type { Room } from '@/data/types';
import { useI18n } from '@/i18n';

import { Icon } from './icon';
import { Illo } from './illo';
import { PressableScale } from './pressable-scale';
import { BED, CHECKLIST, CLEAN_TYPE, STATUS } from './status';
import { Tag } from './tag';

/** Calm white tile: room number is the hero, the 3D object says checkout vs stayover. */
export function RoomCard({ room, onPress }: { room: Room; onPress: () => void }) {
  const { t } = useI18n();
  const s = STATUS[room.status];
  const ct = CLEAN_TYPE[room.cleanType];
  const active = room.status === 'in_progress';
  const doneTasks = (room.checks ?? []).filter(Boolean).length;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${t('room.title', { n: room.number })}, ${t(s.label)}`}
      style={[styles.card, active && styles.active]}>
      <View style={styles.top}>
        <View style={{ gap: 2 }}>
          <Text style={styles.number}>{room.number}</Text>
          {room.rush ? (
            <View style={styles.rush}>
              <Icon name="fire" size={sz(14)} color={Colors.rose.fg} loop />
              <Text style={styles.rushText}>{t('rooms.first')}</Text>
            </View>
          ) : (
            <Text style={styles.meta} numberOfLines={1}>
              {t(BED[room.bed].label)}
            </Text>
          )}
        </View>
        <Illo name={ct.illo} size={sz(60)} tint={Colors.violet} />
      </View>
      <View style={styles.bottom}>
        {/* same size pill on every card; long statuses use their short card word ("DND") */}
        <Tag label={t(s.short ?? s.label)} icon={s.icon} tint={s.tint} loop={active} />
        {active && (
          <View style={styles.progress} accessibilityLabel={t('check.count', { done: doneTasks, total: CHECKLIST.length })}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${(doneTasks / CHECKLIST.length) * 100}%` }]} />
            </View>
            <Text style={styles.progressText}>
              {doneTasks}/{CHECKLIST.length}
            </Text>
          </View>
        )}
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
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...shadow,
  },
  active: { borderColor: Colors.amber.border, backgroundColor: '#FFFDF8' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  number: { fontFamily: Font.bold, fontSize: fz(30), letterSpacing: -1, color: Colors.ink },
  meta: { ...Type.caption, color: Colors.inkFaint },
  rush: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  rushText: { ...Type.caption, fontFamily: Font.semibold, color: Colors.rose.fg },
  bottom: { gap: Space.sm },
  progress: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  progressTrack: { flex: 1, height: 5, borderRadius: 3, backgroundColor: Colors.amber.border, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3, backgroundColor: Colors.amber.fg },
  progressText: { fontFamily: Font.semibold, fontSize: fz(12), color: Colors.amber.fg },
});
