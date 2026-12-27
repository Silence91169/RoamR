import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { useChats } from '@/lib/queries';

const tabs: { name: string; label: string; icon: IconName }[] = [
  { name: 'home', label: 'Trips', icon: 'route' }, { name: 'find', label: 'Find', icon: 'search' }, { name: 'chats', label: 'Chats', icon: 'chat' }, { name: 'you', label: 'You', icon: 'user' },
];

export function TabBar({ active }: { active: string }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const unread = useChats().data?.reduce((n, c) => n + (c.muted ? 0 : c.unread), 0) ?? 0;
  return (
    <View role="tablist" style={[styles.bar, { paddingBottom: bottom, height: 66 + bottom, backgroundColor: theme.surface, borderColor: theme.border }]}>
      {tabs.map((t) => {
        const on = t.name === active;
        const count = t.name === 'chats' ? unread : 0;
        return (
          <Press key={t.name} role="tab" aria-selected={on} accessibilityLabel={count ? `${t.label}, ${count} unread` : t.label} scale={0.94} onPress={() => router.navigate(`/${t.name}` as '/')} style={styles.tab}>
            <View>
              <Icon name={t.icon} size={25} color={on ? theme.link : theme.sub} weight={on ? 2.3 : 1.8} />
              {!!count && <View style={[styles.badge, { backgroundColor: theme.link }]}><Txt v="caption" c={theme.surface} style={styles.count}>{count > 99 ? '99+' : count}</Txt></View>}
            </View>
            <Txt v="caption" c={on ? 'link' : 'sub'} style={[styles.label, on && styles.on]}>{t.label}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
  on: { fontWeight: '700' },
  badge: { position: 'absolute', left: 15, top: -5, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center' },
  count: { fontSize: 12, lineHeight: 18, fontWeight: '700' },
});
