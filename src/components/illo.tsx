import { View } from 'react-native';

import { Colors, Radius, type Tint } from '@/constants/theme';

import { Icon } from './icon';
import type { IconName } from './status';

export type IlloName =
  | 'broom'
  | 'bed'
  | 'suitcase'
  | 'hotel'
  | 'calendar'
  | 'stopwatch'
  | 'sparkles'
  | 'door-hanger'
  | 'toolbox'
  | 'toilet-paper'
  | 'wallet'
  | 'bug'
  | 'magnifier'
  | 'chat'
  | 'party'
  | 'couch'
  | 'map-pin'
  | 'key-card'
  | 'padlock'
  | 'cleaning-cart'
  | 'warning'
  | 'broken'
  | 'bathtub'
  | 'soap'
  | 'trash-bin';

/** Each picture slot is drawn with a Lucide line icon (see icon.tsx). */
const ICON: Record<IlloName, IconName> = {
  broom: 'broom',
  bed: 'bed-outline',
  suitcase: 'bag-suitcase-outline',
  hotel: 'office-building-outline',
  calendar: 'calendar-blank-outline',
  stopwatch: 'timer-outline',
  sparkles: 'shimmer',
  'door-hanger': 'hand-back-left-outline',
  toolbox: 'hammer-wrench',
  'toilet-paper': 'paper-roll-outline',
  wallet: 'wallet-outline',
  bug: 'bug-outline',
  magnifier: 'magnify',
  chat: 'chat-outline',
  party: 'party-popper',
  couch: 'sofa-outline',
  'map-pin': 'map-marker-outline',
  'key-card': 'card-account-details-outline',
  padlock: 'lock-outline',
  'cleaning-cart': 'cart-outline',
  warning: 'alert-outline',
  broken: 'package-x',
  bathtub: 'bath',
  soap: 'soap',
  'trash-bin': 'trash',
};

/**
 * Picture slot: a flat, softly tinted tile with a Lucide line icon. (Replaced the 3D
 * illustrations, which read as too cartoony for an enterprise app.) Same footprint as before.
 * `bare` drops the tile; `play` passes through to the icon's small lucide-animated motion.
 */
export function Illo({
  name,
  size = 64,
  tint = Colors.slate,
  bare = false,
  play,
}: {
  name: IlloName;
  size?: number;
  tint?: Tint;
  bare?: boolean;
  play?: unknown;
}) {
  if (bare) return <Icon name={ICON[name]} size={size * 0.6} color={tint.fg} play={play} />;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.min(Radius.lg, size * 0.24),
        backgroundColor: tint.bg,
        borderWidth: 1,
        borderColor: tint.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name={ICON[name]} size={size * 0.46} color={tint.fg} play={play} />
    </View>
  );
}
