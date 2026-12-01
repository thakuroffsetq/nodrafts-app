import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';

import { ShiftHotelGuard } from '@/components/shift-hotel-guard';
import { TabBar } from '@/components/tab-bar';
import { ALL_TABS, ROLE_TABS } from '@/config/roles';
import { useApp } from '@/state/app-context';

/**
 * Bottom tabs. Which tabs show is decided by the user's role (config/roles.ts),
 * so new roles can get different first tabs without touching the screens.
 */
export default function TabsLayout() {
  const { user } = useApp();
  const allowed = ROLE_TABS[user?.role ?? 'housekeeper'];
  return (
    <View style={{ flex: 1 }}>
      <Tabs screenOptions={{ headerShown: false, animation: 'fade' }} tabBar={(props) => <TabBar {...props} />}>
        {ALL_TABS.map((name) => (
          <Tabs.Screen key={name} name={name} options={{ href: allowed.includes(name) ? undefined : null }} />
        ))}
      </Tabs>
      {/* follows the schedule: switches the hotel when a shift starts (or asks, when GPS says otherwise) */}
      <ShiftHotelGuard />
    </View>
  );
}
