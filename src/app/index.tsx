import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { Colors } from '@/constants/theme';
import { useApp } from '@/state/app-context';

/** Entry: routes to login, hotel picker or rooms. The splash overlay covers this. */
export default function Index() {
  const { boot, hotel } = useApp();
  if (boot === 'loading') return <View style={{ flex: 1, backgroundColor: Colors.accent }} />;
  if (boot !== 'signedIn') return <Redirect href="/login" />;
  if (!hotel) return <Redirect href="/select-hotel" />;
  return <Redirect href="/rooms" />;
}
