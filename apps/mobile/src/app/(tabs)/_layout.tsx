import { Tabs } from 'expo-router';
import { TabBar } from '@/parts/TabBar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={({ state }) => <TabBar active={state.routes[state.index].name} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" /><Tabs.Screen name="find" /><Tabs.Screen name="chats" /><Tabs.Screen name="you" />
    </Tabs>
  );
}
