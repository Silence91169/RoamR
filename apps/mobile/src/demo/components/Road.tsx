import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { brand, fill } from '@/constants/colors';
import { FRIENDS, ME, person, positionOf, TRAVELERS, vehicles, type Person } from '@/demo/data/people';
import { useTheme } from '@/hooks/useTheme';
import { distance, formatDuration, formatKm, getRoute } from '@/demo/lib/geo';
import { useApp } from '@/demo/store/useApp';
import { Avatar } from './Avatar';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { sign, Txt } from '@/components/Txt';

const along = (p: Person, t: number) => p.startKm * 100 + p.speed * t;

/** Green highway sign: where you are going, large, with the next exits below it. */
export function HighwaySign() {
  const done = useApp((s) => Math.floor(along(ME, s.t) / 100));
  const trip = getRoute(ME.route);
  const narrow = useWindowDimensions().width < 360;
  const left = Math.max(0, trip.km - done);
  const exits = [
    { name: 'Khopoli', km: trip.km - getRoute('Khopoli-Lonavala').km - done },
    { name: 'Pune', km: getRoute('Mumbai-Pune').km - done },
  ].filter((x) => x.km > 0);
  return (
    <View style={styles.gantry}>
      <View style={styles.posts}><View style={styles.post} /><View style={styles.post} /></View>
      <Press onPress={() => router.push(`/map?route=${ME.route}`)} accessibilityLabel={`Lonavala, ${left} km to go. See the route`} scale={0.985} style={styles.sign}>
        <View style={styles.edge}>
          <View style={styles.main}>
            <Icon name="ahead" size={narrow ? 24 : 34} color="#fff" weight={3} />
            <View style={styles.grow}>
              <Txt c="#fff" numberOfLines={1} style={[styles.town, narrow && styles.townNarrow]}>Lonavala</Txt>
              <Txt v="small" c="#fff">{left ? `${formatDuration(Math.max(1, Math.round((trip.min * left) / trip.km)))} to go` : 'You have arrived'}</Txt>
            </View>
            <Txt c="#fff" style={[styles.km, narrow && styles.kmNarrow]}>{left}<Txt c="#fff" style={styles.unit}> km</Txt></Txt>
          </View>
          <View style={styles.exits}>
            {exits.map((x, i) => (
              <View key={x.name} style={[styles.exit, i > 0 && styles.divided]}>
                <Txt v="number" c="#fff">{x.name}</Txt>
                <Txt v="number" c="#fff">{x.km}</Txt>
              </View>
            ))}
          </View>
        </View>
      </Press>
    </View>
  );
}

const SPAN = 620;
const FACE = 46;
const DASH = 44;
const drive = { from: { transform: [{ translateX: 0 }] }, to: { transform: [{ translateX: -DASH }] } };

/** The highway seen from the side: crew above it, travelers below, everyone spaced by their real distance from you. */
export function RoadStrip() {
  const theme = useTheme();
  const still = useReducedMotion();
  const [w, setW] = useState(0);
  const t = useApp((s) => s.t);
  const me = positionOf(ME, t);
  // Both routes follow the expressway here, so progress along them is comparable.
  const near = (list: Person[]) =>
    list
      .filter((p) => p.route === 'Mumbai-Pune' || p.route === 'Mumbai-Lonavala')
      .map((p) => ({ p, d: distance(positionOf(p, t), me), ahead: along(p, t) > along(ME, t) }))
      .filter((x) => x.d < SPAN);
  const crew = near(FRIENDS);
  const travelers = near(TRAVELERS);
  const everyone = [...travelers, ...crew];
  const [picked, setPicked] = useState(() => [...travelers].sort((a, b) => a.d - b.d)[0]?.p.id);
  const chosen = everyone.find((x) => x.p.id === picked) ?? everyone[0];

  const place = (list: typeof crew) => {
    const half = w / 2 - FACE / 2 - 14;
    const row = list.map((x) => ({ ...x, x: (x.ahead ? 1 : -1) * (x.d / SPAN) * half })).sort((a, b) => a.x - b.x);
    // Neighbours who are closer than a face apart sit side by side instead of overlapping.
    for (let i = 1; i < row.length; i++) row[i].x = Math.max(row[i].x, row[i - 1].x + FACE + 4);
    for (let i = row.length - 1, max = half; i >= 0; i--, max = row[i + 1].x - FACE - 4) row[i].x = Math.min(row[i].x, max);
    return row;
  };
  const lane = (list: typeof crew, side: 'over' | 'under') => (
    <View style={[styles.lane, side === 'over' ? styles.over : styles.under]}>
      {w > 0 && place(list).map(({ p, x, d, ahead }) => (
        <Animated.View key={p.id} style={[styles.face, { transform: [{ translateX: w / 2 + x - FACE / 2 }], transitionProperty: 'transform', transitionDuration: 1000, transitionTimingFunction: 'linear' }]}>
          <Press
            onPress={() => setPicked(p.id)}
            aria-pressed={p.id === chosen?.p.id}
            accessibilityLabel={`${p.name}, ${formatKm(d)} ${ahead ? 'ahead' : 'behind'}`}
            scale={0.92}
            style={side === 'under' && styles.flip}
          >
            <Avatar name={p.name} size={FACE} ring={p.id === chosen?.p.id ? theme.text : 'transparent'} />
            <View style={[styles.stem, { backgroundColor: p.id === chosen?.p.id ? theme.text : theme.sub }]} />
          </Press>
        </Animated.View>
      ))}
    </View>
  );

  return (
    <View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={styles.strip}>
        {lane(crew, 'over')}
        <View style={[styles.road, { backgroundColor: theme.asphalt }]}>
          <Animated.View
            style={[styles.dashes, !still && { animationName: drive, animationDuration: 1300, animationIterationCount: 'infinite', animationTimingFunction: 'linear' }]}
          >
            {Array.from({ length: Math.ceil(w / DASH) + 2 }, (_, i) => <View key={i} style={styles.dash} />)}
          </Animated.View>
          <View style={styles.me}><View style={styles.turn}><Icon name="ahead" size={18} color={brand.deepNight} weight={3} /></View></View>
        </View>
        {lane(travelers, 'under')}
        <Txt v="caption" c="sub" style={[styles.end, styles.start]}>Behind</Txt>
        <Txt v="caption" c="sub" style={[styles.end, styles.finish]}>Ahead</Txt>
      </View>
      {chosen && <Chosen key={chosen.p.id} who={chosen.p} km={formatKm(chosen.d)} side={chosen.ahead ? 'ahead' : 'behind'} />}
    </View>
  );
}

function Chosen({ who, km, side }: { who: Person; km: string; side: string }) {
  const theme = useTheme();
  const crew = FRIENDS.some((f) => f.id === who.id);
  return (
    <Press onPress={() => router.push(`/map?who=${who.id}`)} scale={0.985} style={[styles.chosen, { backgroundColor: theme.surface, boxShadow: theme.shadow }]}>
      <View style={styles.grow}>
        <View style={styles.line}>
          <Txt v="heading" numberOfLines={1}>{who.name}</Txt>
          <Txt v="small" c={crew ? 'crew' : 'link'} style={styles.bold}>{crew ? 'Your crew' : 'Traveler'}</Txt>
        </View>
        <Txt v="small" c="sub">{who.note}</Txt>
        <View style={[styles.line, styles.vehicle]}>
          <Icon name={who.by} size={20} color={theme.sub} />
          <Txt v="small" c="sub">{vehicles[who.by]}</Txt>
        </View>
      </View>
      <View style={styles.away}>
        <Txt v="heading">{km}</Txt>
        <Txt v="small" c="sub">{side}</Txt>
      </View>
      <Icon name="right" size={20} color={theme.sub} />
    </Press>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  bold: { fontWeight: '600' },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  gantry: { marginHorizontal: 16, marginTop: -56, paddingBottom: 20 },
  posts: { position: 'absolute', left: 44, right: 44, bottom: 0, height: 28, flexDirection: 'row', justifyContent: 'space-between' },
  post: { width: 12, backgroundColor: '#8896A3' },
  sign: { backgroundColor: fill.sign, borderRadius: 16, padding: 5, boxShadow: '0 8px 22px rgba(0,0,0,0.26)' },
  edge: { borderWidth: 2.5, borderColor: '#fff', borderRadius: 11 },
  main: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12 },
  town: { fontFamily: sign.heavy, fontSize: 32, lineHeight: 37, letterSpacing: -0.3 },
  townNarrow: { fontSize: 25, lineHeight: 30 },
  kmNarrow: { fontSize: 35, lineHeight: 42 },
  km: { fontFamily: sign.heavy, fontSize: 44, lineHeight: 50, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: sign.bold, fontSize: 19, letterSpacing: 0 },
  exits: { flexDirection: 'row', borderTopWidth: 2, borderColor: 'rgba(255,255,255,0.45)' },
  exit: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 9 },
  divided: { borderLeftWidth: 2, borderColor: 'rgba(255,255,255,0.45)' },
  strip: { overflow: 'hidden' },
  lane: { height: FACE + 14 },
  over: { justifyContent: 'flex-end' },
  under: {},
  face: { position: 'absolute', left: 0, width: FACE },
  flip: { flexDirection: 'column-reverse' },
  stem: { width: 3, height: 14, alignSelf: 'center' },
  road: { height: 46, justifyContent: 'center', borderTopWidth: 3, borderBottomWidth: 3, borderColor: 'rgba(255,255,255,0.55)' },
  dashes: { position: 'absolute', left: 0, flexDirection: 'row', gap: DASH - 22 },
  dash: { width: 22, height: 4, backgroundColor: 'rgba(255,255,255,0.8)' },
  me: { alignSelf: 'center', width: 34, height: 34, borderRadius: 17, borderWidth: 3, borderColor: '#fff', backgroundColor: brand.roamrBlue, alignItems: 'center', justifyContent: 'center' },
  turn: { transform: [{ rotate: '90deg' }] },
  end: { position: 'absolute', top: 0 },
  start: { left: 20 },
  finish: { right: 20 },
  chosen: { marginHorizontal: 16, marginTop: 14, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  vehicle: { alignItems: 'center', marginTop: 6 },
  away: { alignItems: 'flex-end' },
});
