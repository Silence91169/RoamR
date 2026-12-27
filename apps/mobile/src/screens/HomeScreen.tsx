import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { GroupRow, TravelerRow } from '@/components/Cards';
import { TinyDot } from '@/components/Dots';
import { TextAction } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { MiniMap } from '@/components/MiniMap';
import { Press } from '@/components/Press';
import { HighwaySign, RoadList } from '@/components/Road';
import { Roamy } from '@/components/Roamy';
import { Sheet } from '@/components/Sheet';
import { SosButton } from '@/components/SosButton';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { FRIENDS, ME, person, positionOf, TRAVELERS } from '@/data/people';
import { useTheme } from '@/hooks/useTheme';
import { distance } from '@/lib/geo';
import { LIVE_GROUP, useApp } from '@/store/useApp';

const nearby = [...TRAVELERS].sort((a, b) => distance(positionOf(a, 0), positionOf(ME, 0)) - distance(positionOf(b, 0), positionOf(ME, 0)));

export function HomeScreen() {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();
  const groups = useApp((s) => s.groups);
  const incoming = useApp((s) => s.incoming);
  const [alerts, setAlerts] = useState(false);
  const active = groups.filter((g) => !g.past);
  const within = useApp((s) => TRAVELERS.filter((p) => distance(positionOf(p, s.t), positionOf(ME, s.t)) <= 500).length);

  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 12, paddingBottom: 96 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Txt v="title" role="heading" style={styles.grow}>Hi, {ME.name}</Txt>
          <Press onPress={() => setAlerts(true)} accessibilityLabel="Notifications" style={[styles.bell, { backgroundColor: theme.surface }]}>
            <Icon name="bell" color={theme.text} />
            <View style={[styles.badge, { borderColor: theme.surface }]} />
          </Press>
        </View>

        <Press onPress={() => router.push('/map?search=1')} scale={0.99} style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Icon name="search" size={20} color={theme.sub} />
          <Txt c="sub">Search places, people...</Txt>
        </Press>

        <TripMap />
        <HighwaySign />

        <View style={styles.section}>
          <Txt v="heading" role="heading" style={styles.grow}>On the road with you</Txt>
          <TextAction label="See map" tone="link" onPress={() => router.push('/map')} />
        </View>
        <RoadList />
        <Txt v="small" c="sub" style={styles.more}>{TRAVELERS.length} travelers are around you, {within} of them within 5 km.</Txt>

        <View style={styles.section}>
          <Txt v="heading" role="heading" style={styles.grow}>Active groups</Txt>
          <TextAction label="New group" onPress={() => router.navigate('/groups?create=1')} />
        </View>
        <View style={styles.list}>
          {active.length ? (
            active.map((g) => <GroupRow key={g.id} group={g} />)
          ) : (
            <View style={styles.empty}><Roamy mood="sad" size={96} /><Txt c="sub">No groups yet</Txt></View>
          )}
        </View>

        <Press onPress={() => router.push('/routes')} scale={0.99} style={styles.link}>
          <Icon name="route" color={theme.link} />
          <Txt v="strong" style={styles.grow}>Plan a route or open a saved one</Txt>
          <Icon name="right" size={18} color={theme.sub} />
        </Press>
      </ScrollView>
      <SosButton style={styles.sos} />

      <Sheet open={alerts} title="Notifications" onClose={() => setAlerts(false)}>
        {incoming !== 'waiting' && (
          <Note title="Aman sent an SOS alert" body="See where Aman is" onPress={() => router.push('/map?who=aman&sos=1')} />
        )}
        <Note title="Priya shared a route" body="Mumbai to Lonavala, in Lonavala Weekend" onPress={() => router.push(`/chat/${LIVE_GROUP}`)} />
        <Note title="Mia went offline" body="Last seen near Panvel, 18 min ago" onPress={() => router.push('/map?who=mia')} />
        <Txt v="small" c="sub">New travelers on your road</Txt>
        {nearby.slice(0, 2).map((p) => <TravelerRow key={p.id} who={person(p.id)} onPress={() => router.push(`/map?who=${p.id}`)} />)}
        <Button kind="quiet" label="Close" onPress={() => setAlerts(false)} />
      </Sheet>
    </View>
  );
}

/** Live preview of the current trip. */
function TripMap() {
  // Refresh every five seconds; the full map is where movement is smooth.
  const t = useApp((s) => Math.floor(s.t / 5) * 5);
  const { camera, dots } = useMemo(() => {
    const me = positionOf(ME, t);
    return {
      camera: { cx: me.x, cy: me.y + 60, k: 0.17 },
      dots: [
        ...TRAVELERS.map((p) => ({ key: p.id, point: positionOf(p, t), node: <TinyDot size={10} /> })),
        ...FRIENDS.map((p) => ({ key: p.id, point: positionOf(p, t), node: <TinyDot size={13} color={p.offline ? brand.smokeGray : '#7A70E0'} /> })),
        { key: 'me', point: me, node: <TinyDot size={20} /> },
      ],
    };
  }, [t]);
  return (
    <Press onPress={() => router.push('/map')} accessibilityLabel="Open the live map" scale={1} style={styles.trip}>
      <MiniMap detailed camera={camera} route={ME.route} dots={dots} style={styles.map} />
    </Press>
  );
}

function Note({ title, body, onPress }: { title: string; body: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} scale={0.99} style={styles.note}>
      <View style={styles.grow}>
        <Txt v="strong">{title}</Txt>
        <Txt v="small" c="sub">{body}</Txt>
      </View>
      <Icon name="right" size={18} color={theme.sub} />
    </Press>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  grow: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 14 },
  bell: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 10, right: 11, width: 10, height: 10, borderRadius: 5, borderWidth: 2, backgroundColor: brand.trailOrange },
  search: { marginHorizontal: 20, height: 48, borderRadius: 100, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  trip: { marginTop: 14 },
  map: { height: 230 },
  section: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 24, marginBottom: 10 },
  more: { paddingHorizontal: 20, marginTop: 14 },
  list: { paddingHorizontal: 20 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 12 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 64 },
  sos: { position: 'absolute', right: 20, bottom: 20 },
  note: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
});
