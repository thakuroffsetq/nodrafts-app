import { Colors, type Tint } from '@/constants/theme';
import type { BedType, CleanType, IssueKind, RoomStatus, Severity } from '@/data/types';
import type { StringKey } from '@/i18n/strings';

import type { IconName } from './icon';
import type { IlloName } from './illo';

export type { IconName };

/** Each status = soft tint + line icon + word + 3D object. Readable without text or colour. */
export const STATUS: Record<RoomStatus, { tint: Tint; icon: IconName; label: StringKey; illo: IlloName; short?: StringKey }> = {
  dirty: { tint: Colors.toClean, icon: 'broom', label: 'status.dirty', illo: 'broom' },
  in_progress: { tint: Colors.amber, icon: 'timer-sand', label: 'status.in_progress', illo: 'stopwatch' },
  clean: { tint: Colors.green, icon: 'check-circle-outline', label: 'status.clean', illo: 'sparkles' },
  inspected: { tint: Colors.checked, icon: 'check-decagram-outline', label: 'status.inspected', illo: 'sparkles' },
  // `short`: the word on half-width room cards, so every card pill can stay the same size
  dnd: { tint: Colors.stone, icon: 'hand-back-left-outline', label: 'status.dnd', illo: 'door-hanger', short: 'status.dndShort' },
};

export const CLEAN_TYPE: Record<CleanType, { icon: IconName; label: StringKey; illo: IlloName }> = {
  checkout: { icon: 'bag-suitcase-outline', label: 'clean.checkout', illo: 'suitcase' },
  stayover: { icon: 'bed-outline', label: 'clean.stayover', illo: 'bed' },
};

export const BED: Record<BedType, { icon: IconName; label: StringKey }> = {
  king: { icon: 'bed-king-outline', label: 'bed.king' },
  queen: { icon: 'bed-queen-outline', label: 'bed.queen' },
  two_queens: { icon: 'bed-double-outline', label: 'bed.two_queens' },
  suite: { icon: 'sofa-outline', label: 'bed.suite' },
};

export const ISSUES: { kind: IssueKind; illo: IlloName; label: StringKey; tint: Tint }[] = [
  { kind: 'broken', illo: 'broken', label: 'issue.broken', tint: Colors.rose },
  { kind: 'missing', illo: 'magnifier', label: 'issue.missing', tint: Colors.blue },
  { kind: 'repair', illo: 'toolbox', label: 'issue.repair', tint: Colors.amber },
  { kind: 'safety', illo: 'warning', label: 'issue.safety', tint: Colors.rose },
  { kind: 'other', illo: 'chat', label: 'issue.other', tint: Colors.slate },
];

export const SEVERITY: { id: Severity; label: StringKey; icon: IconName; tint: Tint }[] = [
  { id: 'low', label: 'sev.low', icon: 'signal-low', tint: Colors.green },
  { id: 'medium', label: 'sev.medium', icon: 'signal-medium', tint: Colors.amber },
  { id: 'high', label: 'sev.high', icon: 'signal-high', tint: Colors.rose },
];

/** The standard cleaning checklist (same 5 tasks as the existing app). */
export const CHECKLIST: { key: string; icon: IconName; illo: IlloName; label: StringKey }[] = [
  { key: 'beds', icon: 'bed-double-outline', illo: 'bed', label: 'task.beds' },
  { key: 'bath', icon: 'bath', illo: 'bathtub', label: 'task.bath' },
  { key: 'soap', icon: 'soap', illo: 'soap', label: 'task.soap' },
  { key: 'trash', icon: 'trash', illo: 'trash-bin', label: 'task.trash' },
  { key: 'floor', icon: 'broom', illo: 'broom', label: 'task.floor' },
];

export const allChecked = () => CHECKLIST.map(() => true);
export const noneChecked = () => CHECKLIST.map(() => false);

export const isDone = (s: RoomStatus) => s === 'clean' || s === 'inspected';
