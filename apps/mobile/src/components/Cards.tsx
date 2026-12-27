import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { brand } from '@/constants/colors';
import { ME, person, positionOf, type Person } from '@/data/people';
import { useTheme } from '@/hooks/useTheme';
import { distance, formatDuration, formatKm, getRoute } from '@/lib/geo';
import { useApp, type Group, type Message, type SavedRoute } from '@/store/useApp';
import { Avatar, AvatarStack } from './Avatar';
import { MiniMap } from './MiniMap';
import { Press } from './Press';
import { Txt } from './Txt';

export function useDistance(who: Person) {
  // Rounded in the selector so cards only re-render when the label changes.
  return useApp((s) => formatKm(distance(positionOf(who, s.t), positionOf(ME, s.t))));
}

export function TravelerRow({ who, onPress }: { who: Person; onPress: () => void }) {
  const away = useDistance(who);
  const connected = useApp((s) => s.connected.includes(who.id));
  return (
    <Press onPress={onPress} scale={0.99} style={styles.row}>
      <Avatar name={who.name} />
      <View style={styles.grow}>
        <Txt v="strong">{who.name}</Txt>
        <Txt v="small" c="sub">{who.trip}{connected ? ', connected' : ''}</Txt>
      </View>
      <Txt v="small" c="sub">{who.offline ? 'Offline' : away}</Txt>
    </Press>
  );
}

export function LiveBadge() {
  const theme = useTheme();
  return (
    <View style={styles.live}>
      <View style={styles.liveDot} />
      <Txt v="caption" c={theme.live} style={styles.bold}>Live</Txt>
    </View>
  );
}

function preview(m?: Message) {
  if (!m) return '';
  const who = m.from === 'me' ? 'You' : person(m.from).name;
  if (m.kind === 'text') return `${who}: ${m.text}`;
  if (m.kind === 'system') return m.text;
  return { location: `${who} shared a live location`, route: `${who} shared a route`, sos: `${who} sent an SOS alert` }[m.kind];
}

export function GroupRow({ group }: { group: Group }) {
  const theme = useTheme();
  const last = useApp((s) => s.messages[group.id]?.at(-1));
  return (
    <Press onPress={() => router.push(`/chat/${group.id}`)} scale={0.99} style={[styles.item, { borderColor: theme.border }]}>
      <View style={styles.grow}>
        <View style={styles.line}>
          <Txt v="strong" numberOfLines={1} style={styles.shrink}>{group.name}</Txt>
          {group.live && <LiveBadge />}
        </View>
        <Txt v="small" c="sub" numberOfLines={1}>{preview(last)}</Txt>
      </View>
      <AvatarStack names={group.members.map((m) => person(m).name)} size={30} />
    </Press>
  );
}

export function RouteRow({ item }: { item: SavedRoute }) {
  const theme = useTheme();
  const { km, min } = getRoute(item.route);
  const names = item.people.map((p) => person(p).name);
  return (
    <Press onPress={() => router.push(`/map?route=${item.route}`)} scale={0.99} style={[styles.item, { borderColor: theme.border }]}>
      <View style={styles.grow}>
        <Txt v="strong" numberOfLines={1}>{item.name}</Txt>
        <Txt v="small" c="sub">{item.route.replace('-', ' to ')}, {km} km</Txt>
        <Txt v="small" c="sub">About {formatDuration(min)}</Txt>
        {names.length > 0 && (
          <View style={[styles.line, { marginTop: 8 }]}>
            <AvatarStack names={names} size={22} />
            <Txt v="caption" c="sub" numberOfLines={1} style={styles.grow}>
              {item.tab === 'mine' ? `Shared with ${names.length}` : item.tab === 'group' ? item.group : `From ${names[0]}`}
            </Txt>
          </View>
        )}
      </View>
      <MiniMap route={item.route} style={styles.thumb} />
    </Press>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  bold: { fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: brand.pathGreen },
  thumb: { width: 96, height: 84, borderRadius: 6 },
});
