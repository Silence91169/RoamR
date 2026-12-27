import { router } from 'expo-router';
import { View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { useTheme } from '@/hooks/useTheme';
import { rpc } from '@/lib/api';
import { ago } from '@/lib/format';
import { announce } from '@/lib/live';
import { useNotices } from '@/lib/queries';
import type { Notice } from '@/lib/types';
import { Row } from '@/parts/Controls';
import { Empty, Header, Saved, Screen, Status, TextAction } from '@/parts/Screen';

const icons: Record<Notice['kind'], IconName> = { trip: 'route', invite: 'users', message: 'chat', call: 'phone' };

export function NoticesScreen() {
  const theme = useTheme();
  const q = useNotices();
  const read = (ids: string[] | null) => rpc('read_notifications', { ids }).then(() => announce('notifications')).catch(() => {});
  const open = (n: Notice) => { if (!n.read_at) read([n.id]); if (n.link.startsWith('/')) router.push(n.link as '/'); };
  return (
    <Screen header={<Header back title="Notifications" right={q.data?.some((n) => !n.read_at) ? <TextAction label="Mark all read" onPress={() => read(null)} /> : undefined} />} onRefresh={q.refresh}>
      <Saved of={q} />
      <View>
        <Status of={q} empty={<Empty title="Nothing yet" body="Trip changes, requests, messages and missed calls show up here for 60 days." />} />
        {q.data?.map((n) => <Row key={n.id} left={<Icon name={icons[n.kind]} color={n.read_at ? theme.sub : theme.link} weight={n.read_at ? 1.8 : 2.4} />} title={n.title} sub={`${n.body} ${ago(n.created_at)}`} label={`${n.read_at ? '' : 'Unread. '}${n.title}. ${n.body}`} onPress={() => open(n)} />)}
      </View>
    </Screen>
  );
}
