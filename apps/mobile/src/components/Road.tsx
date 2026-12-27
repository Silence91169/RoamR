import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { brand } from '@/constants/colors';
import { FRIENDS, ME, person, positionOf, TRAVELERS, type Person } from '@/data/people';
import { useTheme } from '@/hooks/useTheme';
import { distance, getRoute } from '@/lib/geo';
import { useApp } from '@/store/useApp';
import { Avatar } from './Avatar';
import { Press } from './Press';
import { Txt } from './Txt';

const along = (p: Person, t: number) => p.startKm * 100 + p.speed * t;

/** Green highway sign with live distances to the towns ahead. */
export function HighwaySign() {
  const done = useApp((s) => Math.floor(along(ME, s.t) / 100));
  const trip = getRoute('Mumbai-Lonavala').km;
  const towns = [
    { name: 'Khopoli', km: trip - getRoute('Khopoli-Lonavala').km - done },
    { name: 'Lonavala', km: trip - done },
    { name: 'Pune', km: getRoute('Mumbai-Pune').km - done },
  ].filter((x) => x.km > 0);
  return (
    <View style={styles.sign}>
      <View style={styles.signEdge}>
        {towns.map((x) => (
          <View key={x.name} style={styles.signRow}>
            <Txt c="#fff" style={styles.signText}>{x.name}</Txt>
            <Txt c="#fff" style={styles.signText}>{x.km}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/** People on the same highway, in road order: ahead of you, you, then behind you. */
export function RoadList() {
  const theme = useTheme();
  const order = useApp((s) => {
    const me = positionOf(ME, s.t);
    // Both routes follow the expressway here, so progress along them is comparable.
    return [...TRAVELERS, ...FRIENDS]
      .filter((p) => (p.route === 'Mumbai-Pune' || p.route === 'Mumbai-Lonavala') && distance(positionOf(p, s.t), me) < 650)
      .sort((a, b) => along(b, s.t) - along(a, s.t))
      .map((p) => `${along(p, s.t) > along(ME, s.t) ? '+' : '-'}${p.id}`)
      .join();
  });
  const people = order ? order.split(',') : [];
  const ahead = people.filter((p) => p[0] === '+').map((p) => p.slice(1));
  const behind = people.filter((p) => p[0] === '-').map((p) => p.slice(1));
  return (
    <View style={styles.list}>
      <View style={[styles.road, { backgroundColor: theme.dark ? '#2B3846' : '#5B6976' }]}>
        {Array.from({ length: 14 }, (_, i) => <View key={i} style={styles.dash} />)}
      </View>
      {ahead.map((id) => <Stop key={id} who={person(id)} side="ahead" />)}
      <View style={styles.stop}>
        <View style={styles.slot}><View style={styles.me} /></View>
        <Txt v="strong" c="link">You, heading to Lonavala</Txt>
      </View>
      {behind.map((id) => <Stop key={id} who={person(id)} side="behind" />)}
    </View>
  );
}

function Stop({ who, side }: { who: Person; side: 'ahead' | 'behind' }) {
  const theme = useTheme();
  const km = useApp((s) => (distance(positionOf(who, s.t), positionOf(ME, s.t)) / 100).toFixed(1));
  const friend = FRIENDS.some((f) => f.id === who.id);
  return (
    <Press onPress={() => router.push(`/map?who=${who.id}`)} scale={0.99} style={styles.stop}>
      <View style={styles.slot}>
        <View style={[styles.stone, { borderColor: theme.bg }]}>
          <View style={styles.cap} />
          <Txt c={brand.deepNight} style={styles.stoneText}>{km}</Txt>
        </View>
      </View>
      <View style={styles.grow}>
        <Txt v="strong">{who.name}{friend ? ', your crew' : ''}</Txt>
        <Txt v="small" c="sub" numberOfLines={1}>{km} km {side}. {who.note}</Txt>
      </View>
      <Avatar name={who.name} size={36} />
    </Press>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  sign: { marginHorizontal: 20, marginTop: -34, backgroundColor: '#0F7A57', borderRadius: 8, padding: 4 },
  signEdge: { borderWidth: 2, borderColor: '#fff', borderRadius: 5, paddingHorizontal: 16, paddingVertical: 8 },
  signRow: { flexDirection: 'row', justifyContent: 'space-between' },
  signText: { fontSize: 22, lineHeight: 32, fontWeight: '600', fontVariant: ['tabular-nums'] },
  list: { paddingRight: 20 },
  road: { position: 'absolute', left: 20, top: 0, bottom: 0, width: 48, alignItems: 'center', justifyContent: 'space-around', overflow: 'hidden' },
  dash: { width: 3, height: 16, backgroundColor: 'rgba(255,255,255,0.75)' },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 72 },
  slot: { width: 48, marginLeft: 20, alignItems: 'center' },
  stone: { width: 42, height: 48, borderTopLeftRadius: 21, borderTopRightRadius: 21, backgroundColor: '#fff', overflow: 'hidden', alignItems: 'center' },
  cap: { alignSelf: 'stretch', height: 18, backgroundColor: brand.pathGreen },
  stoneText: { fontSize: 15, lineHeight: 28, fontWeight: '700', fontVariant: ['tabular-nums'] },
  me: { width: 26, height: 26, borderRadius: 13, borderWidth: 4, borderColor: '#fff', backgroundColor: brand.roamrBlue },
});
