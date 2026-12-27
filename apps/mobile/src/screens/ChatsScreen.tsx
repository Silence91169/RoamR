import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { fill } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { ago } from '@/lib/format';
import { useChats } from '@/lib/queries';
import type { Chat } from '@/lib/types';
import { useMe } from '@/store/session';
import { Avatar } from '@/parts/Avatar';
import { Empty, Header, IconButton, Saved, Screen, Status } from '@/parts/Screen';

export function preview(c: Chat, me: string) {
  const l = c.last;
  if (!l) return 'No messages yet';
  const text = l.deleted ? 'Message deleted' : l.kind === 'trip' ? 'Shared a trip' : l.kind === 'location' ? 'Shared a location' : l.body;
  return l.kind === 'system' ? text : `${l.sender === me ? 'You' : l.name}: ${text}`;
}

export function ChatsScreen() {
  const me = useMe();
  const q = useChats();
  return (
    <Screen header={<Header title="Chats" right={<IconButton icon="users" label="Connections" onPress={() => router.push('/people')} />} />} onRefresh={q.refresh}>
      <Saved of={q} />
      <View>
        <Status of={q} empty={<Empty title="No chats yet" body="Every trip you publish or join gets a crew chat. You can also message people you are connected to." action="See your connections" onPress={() => router.push('/people')} />} />
        {q.data?.map((c) => <ChatRow key={c.id} chat={c} me={me} />)}
      </View>
    </Screen>
  );
}

function ChatRow({ chat: c, me }: { chat: Chat; me: string }) {
  const theme = useTheme();
  return (
    <Press onPress={() => router.push(`/chat/${c.id}`)} scale={0.985} style={styles.row}>
      {c.kind === 'trip' ? <View style={[styles.trip, { backgroundColor: fill.sign }]}><Icon name="route" color="#fff" /></View> : <Avatar name={c.title} size={48} />}
      <View style={styles.grow}>
        <View style={styles.line}>
          <Txt v="strong" numberOfLines={1} style={styles.grow}>{c.title}</Txt>
          {c.last && <Txt v="caption" c="sub">{ago(c.last.at)}</Txt>}
        </View>
        <View style={styles.line}>
          <Txt v="small" c={c.unread ? 'text' : 'sub'} numberOfLines={1} style={styles.grow}>{preview(c, me)}</Txt>
          {c.muted && <Icon name="muted" size={16} color={theme.sub} />}
          {!!c.unread && <View accessibilityLabel={`${c.unread} unread`} style={[styles.count, { backgroundColor: c.muted ? theme.sub : theme.link }]}><Txt v="caption" c={theme.surface} style={styles.bold}>{c.unread > 99 ? '99+' : c.unread}</Txt></View>}
        </View>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  trip: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  count: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  bold: { fontWeight: '700' },
});
