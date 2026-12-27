import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { brand } from '@/constants/colors';
import { ME, person, positionOf, type Person } from '@/demo/data/people';
import { useTheme } from '@/hooks/useTheme';
import { distance, fit, formatDuration, formatKm, getRoute } from '@/demo/lib/geo';
import { useApp, type Group, type Message, type SavedRoute } from '@/demo/store/useApp';
import { Avatar, AvatarStack } from './Avatar';
import { Button } from '@/components/Button';
import { MeDot, PersonDot } from './Dots';
import { Icon } from '@/components/Icon';
import { MiniMap } from './MiniMap';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';

export function useDistance(who: Person) {
  // Rounded in the selector so cards only re-render when the label changes.
  return useApp((s) => formatKm(distance(positionOf(who, s.t), positionOf(ME, s.t))));
}

export function TravelerRow({ who, onPress }: { who: Person; onPress: () => void }) {
  const theme = useTheme();
  const away = useDistance(who);
  const connected = useApp((s) => s.connected.includes(who.id));
  return (
    <Press onPress={onPress} scale={0.99} style={styles.row}>
      <Avatar name={who.name} status={who.offline ? 'offline' : undefined} />
      <View style={styles.grow}>
        <Txt v="strong" numberOfLines={1}>{who.name}{connected ? ', connected' : ''}</Txt>
        <View style={styles.line}>
          <Icon name={who.by} size={18} color={theme.sub} />
          <Txt v="small" c="sub" numberOfLines={1} style={styles.shrink}>{who.offline ?? who.trip}</Txt>
        </View>
      </View>
      <Txt v="number" c={who.offline ? 'sub' : 'text'}>{who.offline ? 'Offline' : away}</Txt>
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
  const [a, b] = group.members.length ? group.members.map((m) => person(m).name) : [ME.name];
  return (
    <Press onPress={() => router.push(`/chat/${group.id}`)} scale={0.99} style={styles.group}>
      <View style={styles.pair}>
        <Avatar name={a} size={b ? 36 : 48} />
        {b && <View style={styles.second}><Avatar name={b} size={36} ring={theme.surface} /></View>}
      </View>
      <View style={styles.grow}>
        <View style={styles.line}>
          <Txt v="strong" numberOfLines={1} style={styles.grow}>{group.name}</Txt>
          {group.live ? <LiveBadge /> : <Txt v="caption" c="sub" numberOfLines={1}>{group.last}</Txt>}
        </View>
        <Txt v="small" c="sub" numberOfLines={1}>{preview(last)}</Txt>
      </View>
    </Press>
  );
}

/** The trip that is happening now: where the crew is, what they last said, and the two ways in. */
export function LiveGroupCard({ group }: { group: Group }) {
  const theme = useTheme();
  const last = useApp((s) => s.messages[group.id]?.at(-1));
  // Five second steps are enough for a preview.
  const t = useApp((s) => Math.floor(s.t / 5) * 5);
  const crew = group.members.map(person);
  const moving = crew.filter((p) => !p.offline).length;
  const { camera, dots } = useMemo(() => {
    const me = positionOf(ME, t);
    const people = group.members.map(person).filter((p) => !p.offline && p.route === ME.route);
    const spots = [me, ...people.map((p) => positionOf(p, t))];
    return {
      camera: { ...fit(spots, 330, 190, 52, 0.2), cy: fit(spots, 330, 190, 52, 0.2).cy - 90 },
      dots: [
        ...people.map((p) => ({ key: p.id, point: positionOf(p, t), node: <PersonDot who={p} crew bare /> })),
        { key: 'me', point: me, node: <MeDot size={24} /> },
      ],
    };
  }, [group.members, t]);
  return (
    <View style={[styles.liveCard, { backgroundColor: theme.surface, boxShadow: theme.shadow }]}>
      <Press onPress={() => router.push(`/map?group=${group.id}`)} accessibilityLabel={`${group.name} on the map`} scale={1}>
        <MiniMap detailed dark camera={camera} route={ME.route} dots={dots} style={styles.liveMap} />
      </Press>
      <View style={styles.liveBody}>
        <View style={styles.line}>
          <Txt v="heading" numberOfLines={1} style={styles.shrink}>{group.name}</Txt>
          <LiveBadge />
        </View>
        <View style={styles.line}>
          {crew.length > 0 && <AvatarStack names={crew.map((p) => p.name)} />}
          <Txt v="small" c="sub" style={styles.grow}>{crew.length ? `${moving} of ${crew.length} friends moving now` : 'Waiting for friends to join'}</Txt>
        </View>
        <Txt v="small" numberOfLines={2}>{preview(last)}</Txt>
        <View style={styles.actions}>
          <Button small icon="chat" label="Open chat" style={styles.grow} onPress={() => router.push(`/chat/${group.id}`)} />
          <Button small kind="tonal" icon="map" label="Map" onPress={() => router.push(`/map?group=${group.id}`)} />
        </View>
      </View>
    </View>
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
        <Txt v="small" c="sub">{formatDuration(min)} without traffic</Txt>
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
  bold: { fontWeight: '700' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 70 },
  pair: { width: 48, height: 48, flexShrink: 0 },
  second: { position: 'absolute', right: -2, bottom: -2 },
  group: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 78 },
  liveCard: { borderRadius: 22, overflow: 'hidden' },
  liveMap: { height: 190 },
  liveBody: { padding: 16, gap: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: brand.pathGreen },
  thumb: { width: 100, height: 92, borderRadius: 14 },
});
