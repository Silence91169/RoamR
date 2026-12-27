import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { Icon, type IconName } from '@/components/Icon';
import { Press } from '@/components/Press';
import { SosButton } from './SosButton';
import { Txt } from '@/components/Txt';

type Tab = { name: string; label: string; icon: IconName };
const left: Tab[] = [{ name: 'home', label: 'Home', icon: 'home' }, { name: 'map', label: 'Map', icon: 'map' }];
const right: Tab[] = [{ name: 'groups', label: 'Groups', icon: 'users' }, { name: 'profile', label: 'Profile', icon: 'user' }];

/** SOS sits in the middle so it is one tap away on every tab and never covers content. The map is full screen, so its tab opens it over the tabs. */
export function TabBar({ active }: { active: string }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const item = (t: Tab) => {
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
        <Icon name={t.icon} size={25} color={on ? theme.link : theme.sub} weight={on ? 2.2 : 1.8} solid={on ? `${theme.link}33` : undefined} />
        <Txt v="caption" c={on ? 'link' : 'sub'} style={[styles.label, on && styles.on]}>{t.label}</Txt>
      </Press>
    );
  };
  return (
    <View role="tablist" style={[styles.bar, { paddingBottom: bottom, height: 70 + bottom, backgroundColor: theme.surface, borderColor: theme.border }]}>
      {left.map(item)}
      <View style={styles.middle}><SosButton style={[styles.sos, { borderColor: theme.surface }]} /></View>
      {right.map(item)}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  on: { fontWeight: '700' },
  middle: { width: 80, alignItems: 'center' },
  sos: { marginTop: -20, width: 72, height: 72, borderRadius: 36, borderWidth: 5, boxShadow: 'none' },
});
