import { Tabs } from 'expo-router';
import { TabBar } from '@/demo/components/TabBar';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, animation: 'none' }} tabBar={(props) => <TabBar active={props.state.routes[props.state.index].name} />}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="groups" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
