import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

const tabs: { name: string; label: string; icon: IconName }[] = [
  { name: 'home', label: 'Home', icon: 'home' },
  { name: 'map', label: 'Map', icon: 'map' },
  { name: 'groups', label: 'Groups', icon: 'users' },
  { name: 'profile', label: 'Profile', icon: 'user' },
];

/** The map is full screen, so its tab opens it over the tabs. */
export function TabBar({ active }: { active: string }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <View role="tablist" style={[styles.bar, { paddingBottom: bottom, height: 64 + bottom, backgroundColor: theme.surface, borderColor: theme.border }]}>
      {tabs.map((t) => {
        const on = t.name === active;
        return (
          <Press
            key={t.name}
            role="tab"
            aria-selected={on}
            scale={0.94}
            onPress={() => (t.name === 'map' ? router.push('/map') : router.navigate(`/${t.name}` as '/home'))}
            style={styles.tab}
          >
            <Icon name={t.icon} color={on ? theme.link : theme.sub} weight={on ? 2.2 : 1.8} />
            <Txt v="caption" c={on ? 'link' : 'sub'} style={styles.label}>{t.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
});
