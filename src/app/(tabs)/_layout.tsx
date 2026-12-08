import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';

import { Navbar } from '@/components/Navbar';
import { useSettingsHydrated } from '@/hooks/useHydrated';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';

export default function TabsLayout() {
  const { colors } = useTheme();
  // Back / a stale link into We-chat while We-gram is the chosen interface → stay in We-gram
  const mode = useSettings((s) => s.appMode);
  const hydrated = useSettingsHydrated();
  if (hydrated && mode === 'wegram') return <Redirect href="/wegram/chats" />;
  return (
    <Tabs
      tabBar={(props) => <Navbar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg }, animation: 'shift' }}>
      <Tabs.Screen name="chats" />
      <Tabs.Screen name="groups" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
