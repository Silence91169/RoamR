import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GroupRow, TravelerRow } from '@/demo/components/Cards';
import { DemoTag } from '@/demo/components/Demo';
import { MeDot, TinyDot } from '@/demo/components/Dots';
import { TextAction } from '@/demo/components/Header';
import { Icon } from '@/components/Icon';
import { MiniMap } from '@/demo/components/MiniMap';
import { Press } from '@/components/Press';
import { HighwaySign, RoadStrip } from '@/demo/components/Road';
import { Roamy } from '@/components/Roamy';
import { Scrim } from '@/components/Scrim';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { brand, fill } from '@/constants/colors';
import { FRIENDS, ME, person, positionOf, TRAVELERS } from '@/demo/data/people';
import { useTheme } from '@/hooks/useTheme';
import { distance } from '@/demo/lib/geo';
import { LIVE_GROUP, useApp } from '@/demo/store/useApp';

const nearby = [...TRAVELERS].sort((a, b) => distance(positionOf(a, 0), positionOf(ME, 0)) - distance(positionOf(b, 0), positionOf(ME, 0)));

export function HomeScreen() {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();
  const groups = useApp((s) => s.groups);
  const incoming = useApp((s) => s.incoming);
  const [alerts, setAlerts] = useState(false);
  const active = groups.filter((g) => !g.past);
  const within = useApp((s) => TRAVELERS.filter((p) => distance(positionOf(p, s.t), positionOf(ME, s.t)) <= 500).length);

  const saved = useApp((s) => s.routes.length);

  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <TripMap top={top} />
        <Scrim color={theme.bg} height={top + 170} />
        <View pointerEvents="box-none" style={[styles.head, { paddingTop: top + 10 }]}>
          <View style={styles.header}>
            <Txt v="title" role="heading">Hi, {ME.name}</Txt>
            <DemoTag />
            <View style={styles.grow} />
            <Press onPress={() => setAlerts(true)} accessibilityLabel="Notifications" style={[styles.bell, { backgroundColor: theme.surface, boxShadow: theme.shadow }]}>
              <Icon name="bell" color={theme.text} size={24} />
              <View style={[styles.badge, { borderColor: theme.surface }]} />
            </Press>
          </View>
          <Press onPress={() => router.push('/map?search=1')} scale={0.99} style={[styles.search, { backgroundColor: theme.surface, boxShadow: theme.shadow }]}>
            <Icon name="search" color={theme.sub} />
            <Txt c="sub">Search places or people</Txt>
          </Press>
        </View>
        <HighwaySign />

        <View style={styles.section}>
          <View style={styles.grow}>
            <Txt v="heading" role="heading">On the road with you</Txt>
            <Txt v="small" c="sub">{within} travelers within 5 km</Txt>
          </View>
          <TextAction label="See map" onPress={() => router.push('/map')} />
        </View>
        <RoadStrip />

        <View style={styles.section}>
          <Txt v="heading" role="heading" style={styles.grow}>Your groups</Txt>
          <TextAction label="New group" onPress={() => router.navigate('/groups?create=1')} />
        </View>
        <View style={[styles.card, { backgroundColor: theme.surface, boxShadow: theme.shadow }]}>
          {active.length ? (
            active.map((g, i) => (
              <View key={g.id} style={i > 0 && { borderTopWidth: 1, borderColor: theme.border }}><GroupRow group={g} /></View>
            ))
          ) : (
            <View style={styles.empty}><Roamy mood="sad" size={96} /><Txt c="sub">No groups yet</Txt></View>
          )}
        </View>

        <Press onPress={() => router.push('/routes')} scale={0.99} style={styles.link}>
          <View style={[styles.linkIcon, { backgroundColor: theme.raised }]}><Icon name="route" size={24} color={theme.text} /></View>
          <View style={styles.grow}>
            <Txt v="strong">Plan a route</Txt>
            <Txt v="small" c="sub">Or open one of your {saved} saved routes</Txt>
          </View>
          <Icon name="right" size={20} color={theme.sub} />
        </Press>
      </ScrollView>

      <Sheet open={alerts} title="Notifications" onClose={() => setAlerts(false)}>
        {incoming !== 'waiting' && (
          <Note title="Aman sent an SOS alert" body="Simulated. See where Aman is" onPress={() => router.push('/map?who=aman&sos=1')} />
        )}
        <Note title="Priya shared a route" body="Mumbai to Lonavala, in Lonavala Weekend" onPress={() => router.push(`/chat/${LIVE_GROUP}`)} />
        <Note title="Mia went offline" body="Last seen near Panvel, 18 min ago" onPress={() => router.push('/map?who=mia')} />
        <Txt v="strong">New travelers on your road</Txt>
        {nearby.slice(0, 2).map((p) => <TravelerRow key={p.id} who={person(p.id)} onPress={() => router.push(`/map?who=${p.id}`)} />)}
      </Sheet>
    </View>
  );
}

/** Live preview of the current trip. */
function TripMap({ top }: { top: number }) {
  // Refresh every five seconds; the full map is where movement is smooth.
  const t = useApp((s) => Math.floor(s.t / 5) * 5);
  const { camera, dots } = useMemo(() => {
    const me = positionOf(ME, t);
    const k = 0.17;
    return {
      // Centre the trip in the part of the map between the search field and the sign.
      camera: { cx: me.x, cy: me.y - (44 + top / 2) / k, k },
      dots: [
        ...TRAVELERS.map((p) => ({ key: p.id, point: positionOf(p, t), node: <TinyDot size={13} color={fill.traveler} /> })),
        ...FRIENDS.map((p) => ({ key: p.id, point: positionOf(p, t), node: <TinyDot size={16} color={p.offline ? fill.offline : fill.crew} /> })),
        { key: 'me', point: me, node: <MeDot /> },
      ],
    };
  }, [t, top]);
  return (
    <Press onPress={() => router.push('/map')} accessibilityLabel="Open the live map" scale={1}>
      <MiniMap detailed camera={camera} route={ME.route} dots={dots} style={{ height: top + 370 }} />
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
  body: { paddingBottom: 36 },
  head: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  bell: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 10, right: 11, width: 13, height: 13, borderRadius: 7, borderWidth: 2, backgroundColor: brand.trailOrange },
  search: { height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  section: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginTop: 28, marginBottom: 12 },
  card: { marginHorizontal: 16, borderRadius: 18, paddingHorizontal: 16 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 20 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 64, marginTop: 20 },
  linkIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  note: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
});
