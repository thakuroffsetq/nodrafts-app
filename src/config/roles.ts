/**
 * Which bottom tabs each role sees.
 *
 * The app is housekeeping-only today, but other roles (supervisor, GM…) will log in later.
 * To add a role-specific screen: create src/app/(tabs)/<name>.tsx, add it to TAB_META,
 * then list it for the roles that should see it. Chat and Profile stay for everyone.
 */
import type { IconName } from '@/components/icon';
import type { Role } from '@/data/types';
import type { StringKey } from '@/i18n/strings';

export type TabName = 'rooms' | 'schedule' | 'chat' | 'profile';

export const TAB_META: Record<TabName, { label: StringKey; icon: IconName; iconActive: IconName }> = {
  rooms: { label: 'tab.rooms', icon: 'bed-outline', iconActive: 'bed' },
  schedule: { label: 'tab.schedule', icon: 'calendar-blank-outline', iconActive: 'calendar-check' },
  chat: { label: 'tab.chat', icon: 'chat-outline', iconActive: 'chat' },
  profile: { label: 'tab.profile', icon: 'account-outline', iconActive: 'account' },
};

export const ROLE_TABS: Record<Role, TabName[]> = {
  housekeeper: ['rooms', 'schedule', 'chat', 'profile'],
  supervisor: ['rooms', 'schedule', 'chat', 'profile'],
  general_manager: ['schedule', 'chat', 'profile'],
  admin: ['rooms', 'schedule', 'chat', 'profile'],
};

export const ALL_TABS: TabName[] = ['rooms', 'schedule', 'chat', 'profile'];
