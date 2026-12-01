import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';

import { Colors, type Tint } from '@/constants/theme';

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

/** Every PNG in assets/illos is picked up automatically — just drop files in. */
type MetroContext = { keys(): string[]; (id: string): number };
const ctx = (require as unknown as { context(dir: string, recursive: boolean, filter: RegExp): MetroContext }).context('../../assets/illos', false, /\.png$/);
const SOURCES: Partial<Record<IlloName, number>> = {};
for (const key of ctx.keys()) {
  const name = key.replace('./', '').replace('.png', '') as IlloName;
  SOURCES[name] = ctx(key);
}

const FALLBACK: Record<IlloName, IconName> = {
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
  broken: 'hammer',
  bathtub: 'bath',
  soap: 'soap',
  'trash-bin': 'trash',
};

export const hasIllo = (name: IlloName) => !!SOURCES[name];

/**
 * 3D illustration slot. Renders the thiings.co image if present,
 * otherwise a soft tinted tile with a line icon (same footprint).
 */
export function Illo({ name, size = 64, tint = Colors.violet, bare = false }: { name: IlloName; size?: number; tint?: Tint; bare?: boolean }) {
  const src = SOURCES[name];
  if (src) {
    return <Image source={src} style={{ width: size, height: size }} contentFit="contain" accessibilityIgnoresInvertColors />;
  }
  if (bare) return <Icon name={FALLBACK[name]} size={size * 0.6} color={tint.fg} />;
  return (
    <LinearGradient
      colors={[Colors.white, tint.bg]}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        borderWidth: 1,
        borderColor: tint.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <View>
        <Icon name={FALLBACK[name]} size={size * 0.48} color={tint.fg} />
      </View>
    </LinearGradient>
  );
}
