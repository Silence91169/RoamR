import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { rpc } from '@/lib/api';
import { useData } from '@/lib/data';
import { ago, count, km, modes, duration } from '@/lib/format';
import { between, remaining } from '@/lib/geo';
import { allowLocation, showMe, stopSharing, useLocation, type Share } from '@/lib/location';
import { useOnline } from '@/lib/network';
import { useCrewLive, useMembers, useTrip } from '@/lib/queries';
import type { Live, Nearby } from '@/lib/types';
import { useMe } from '@/store/session';
import { Avatar } from '@/parts/Avatar';
import { Row, Toggle } from '@/parts/Controls';
import { CrewCallButton } from '@/parts/CrewCall';
import { TripMap } from '@/parts/map/TripMap';
import type { MapHandle, Pin } from '@/parts/map/types';
import { Empty, goBack, Header, IconButton, Note, Screen, Status } from '@/parts/Screen';
import { ShareSheet, SharingNow } from '@/parts/Sharing';
import { markers } from '@/parts/TripBits';
import { CheckIn } from './TripScreen';
import { attempt, say } from '@/parts/Toast';

const words: Record<Live['state'], string> = { live: 'Live', stale: 'Out of date', offline: 'No signal', hidden: 'Not sharing' };
/** The server worked this out when it answered; time passing since then can only make it older. */
export function freshness(p: Live, now: number): Live['state'] {
  if (p.state === 'hidden' || !p.recorded_at) return p.state;
  const age = now - Date.parse(p.recorded_at);
  return age > 15 * 6e4 ? 'offline' : age > 2 * 6e4 ? 'stale' : 'live';
}

export function MapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const me = useMe();
  const online = useOnline((s) => s.online);
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const map = useRef<MapHandle>(null);
  const trip = useTrip(id);
  const t = trip.data;
  const active = t?.status === 'active';
  const crew = useCrewLive(id, active);
  const self = useMembers(id).data?.find((m) => m.user_id === me);
  const loc = useLocation();
  const [tab, setTab] = useState<'crew' | 'around'>('crew');
  const [asking, setAsking] = useState<Share | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [showing, setShowing] = useState(false);
  const [now, setNow] = useState(Date.now());
  const panel = Math.min(height * 0.46, 380);

  // Freshness changes with time, and hints can be missed on a bad connection.
  const { refresh } = crew;
  useEffect(() => { const i = setInterval(() => { setNow(Date.now()); if (active) refresh(); }, 20000); return () => clearInterval(i); }, [active, refresh]);
  const sharingCrew = loc.trip === id && !!loc.crew;
  const nearbyOn = loc.trip === id && !!loc.nearby;
  useEffect(() => (showing ? showMe({}) : undefined), [showing]);
  const around = useData<Nearby[]>(`around:${id}`, () => rpc('around_me', { trip: id }), { enabled: active && nearbyOn && tab === 'around', volatile: true });
  const readAround = around.refresh;
  useEffect(() => { if (!nearbyOn || tab !== 'around') return; const i = setInterval(readAround, 30000); return () => clearInterval(i); }, [nearbyOn, tab, readAround]);
  // The first look can come before this phone has said where it is.
  useEffect(() => { if (nearbyOn && loc.sentAt) readAround(); }, [nearbyOn, !!loc.sentAt, readAround]);

  const others = useMemo(() => (crew.data ?? []).filter((p) => p.user_id !== me), [crew.data, me]);
  const near = nearbyOn && tab === 'around' ? around.data ?? [] : [];
  const pins = useMemo<Pin[]>(() => {
    if (!t) return [];
    const list: Pin[] = [];
    if (t.origin) list.push({ ...t.origin, id: 'origin', label: `Start: ${t.origin.label}`, node: <View style={markers.end} /> });
    t.stops.forEach((s, i) => list.push({ ...s, id: s.id, label: `Stop ${i + 1}: ${s.label}`, node: <View style={markers.stop} /> }));
    if (t.meetup) list.push({ ...t.meetup, id: 'meetup', at: 'bottom', z: 2, label: `Meeting point: ${t.meetup.label}`, node: <Icon name="pin" size={34} color="#fff" solid="#4C6072" weight={1.6} /> });
    if (t.destination) list.push({ ...t.destination, id: 'destination', at: 'bottom', z: 2, label: `Destination: ${t.destination.label}`, node: <Icon name="pin" size={40} color="#fff" solid="#0B6E4F" weight={1.6} /> });
    for (const p of others) {
      if (p.lat == null || p.lng == null) continue;
      const state = freshness(p, now);
      list.push({
        id: p.user_id, lat: p.lat, lng: p.lng, z: chosen === p.user_id ? 6 : 4, label: `${p.name}, ${words[state]}, ${ago(p.recorded_at!, now)}`, onPress: () => setChosen(p.user_id),
        node: (
          <View style={styles.person}>
            <Avatar name={p.name} role="crew" size={42} faded={state !== 'live'} ring={chosen === p.user_id ? brand.roamrBlue : '#fff'} />
            {state !== 'live' && <View style={styles.age}><Txt v="caption" c="#fff" style={styles.tiny}>{ago(p.recorded_at!, now)}</Txt></View>}
          </View>
        ),
      });
    }
    if (loc.here) list.push({ lat: loc.here.lat, lng: loc.here.lng, id: 'me', z: 5, label: 'You', node: <View style={markers.me} /> });
    return list;
  }, [t, others, loc.here, chosen, now]);
  const areas = useMemo(() => near.map((n) => ({ id: n.user_id, ...n.area })), [near]);

  if (!t) return <Screen header={<Header back title="Live map" />}>{trip.error?.code === 'not_found' ? <Empty title="You cannot see this trip" body="You may no longer be part of it." action="Back to your trips" onPress={() => router.replace('/home')} /> : <Status of={trip} />}</Screen>;

  const all = [t.origin, ...t.stops, t.destination].filter((p) => !!p);
  const left = loc.here && t.route ? remaining(t.route, loc.here) : null;
  const locate = async () => {
    if (loc.here) { map.current?.go(loc.here); return; }
    if (await allowLocation()) { setShowing(true); say('Showing you on this map. Only you can see it.'); } else say('Location is off for RoamR. Allow it in your settings to see yourself here.');
  };
  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <TripMap ref={map} route={t.route?.line} pins={pins} areas={areas} show={all} inset={{ top: top + 60, bottom: panel }} />
      <View pointerEvents="box-none" style={[styles.top, { top: top + 8 }]}>
        <IconButton icon="left" label="Back" onPress={() => goBack(`/trip/${id}`)} style={[styles.round, { backgroundColor: theme.surface }]} />
        <Press onPress={() => router.push(`/trip/${id}`)} style={[styles.name, { backgroundColor: '#0B6E4F' }]} accessibilityLabel={`${t.title}, trip details`}>
          <Txt v="number" c="#fff" numberOfLines={1}>{t.destination?.area}</Txt>
          <Txt v="caption" c="#fff" numberOfLines={1}>{left ? `${km(left.distance_m)} and about ${duration(left.duration_s)} to go` : t.route ? `${km(t.route.distance_m)} in all` : 'No route'}</Txt>
        </Press>
        <View style={styles.side}>
          <IconButton icon="locate" label="Show me on the map" onPress={locate} style={[styles.round, { backgroundColor: theme.surface }]} />
          <IconButton icon="expand" label="Show the whole route" onPress={() => map.current?.fit(all)} style={[styles.round, { backgroundColor: theme.surface }]} />
        </View>
      </View>

      <View style={[styles.panel, { backgroundColor: theme.surface, height: panel }]}>
        {!active ? (
          <View style={styles.body}><Txt v="strong">{t.status === 'upcoming' ? 'The live map opens when the trip starts' : 'This trip is over'}</Txt><Txt c="sub">{t.status === 'upcoming' ? 'Until then nobody can share a location here.' : 'Everyone’s location sharing has ended.'}</Txt></View>
        ) : (
          <ScrollView contentContainerStyle={[styles.body, { paddingBottom: bottom + 16 }]}>
            {!online && <Note icon="hidden">You are offline. Places are as old as they say and will not update.</Note>}
            <View style={styles.pair}>
              {!sharingCrew && <Button small label="Share with crew" short="Share place" onPress={() => setAsking('crew')} style={styles.page} />}
              <CrewCallButton small trip={id} style={styles.page} />
            </View>
            <SharingNow trip={id} />
            <View role="tablist" style={[styles.tabs, { backgroundColor: theme.raised }]}>
              {(['crew', 'around'] as const).map((k) => (
                <Press key={k} role="tab" aria-selected={tab === k} onPress={() => setTab(k)} style={[styles.tab, tab === k && { backgroundColor: theme.surface }]}><Txt v="small" c={tab === k ? 'text' : 'sub'} style={styles.bold}>{k === 'crew' ? 'Crew' : 'Around Me'}</Txt></Press>
              ))}
            </View>
            {tab === 'crew' ? (
              <View>
                <Status of={crew} rows={2} />
                {others.map((p) => <CrewRow key={p.user_id} p={p} now={now} here={loc.here} on={chosen === p.user_id} onPress={() => { setChosen(p.user_id); if (p.lat != null && p.lng != null) map.current?.go({ lat: p.lat, lng: p.lng }); }} />)}
                {crew.data && !others.length && <Txt v="small" c="sub">You are the only one going. Invite people from the trip.</Txt>}
              </View>
            ) : (
              <View>
                <Toggle label="Around Me" sub={nearbyOn ? 'Other travelers can see your area too' : 'Off. Nobody outside your crew can see you.'} value={nearbyOn} onChange={(v) => { if (v) setAsking('nearby'); else attempt(() => stopSharing('nearby')); }} />
                {nearbyOn && <Around q={around} />}
              </View>
            )}
            {self && <CheckIn trip={t} self={self} />}
          </ScrollView>
        )}
      </View>
      <ShareSheet what={asking} trip={id} onClose={() => setAsking(null)} />
    </View>
  );
}

function CrewRow({ p, now, here, on, onPress }: { p: Live; now: number; here: { lat: number; lng: number } | null; on: boolean; onPress: () => void }) {
  const state = freshness(p, now);
  const far = here && p.lat != null && p.lng != null ? `, ${km(between(here, { lat: p.lat, lng: p.lng }))} from you` : '';
  const sub = state === 'hidden' ? 'Not sharing their location' : !p.recorded_at ? 'Sharing, no place yet' : `${words[state]}, ${ago(p.recorded_at, now)}${far}`;
  return <Row left={<Avatar name={p.name} role="crew" size={40} faded={state !== 'live'} ring={on ? brand.roamrBlue : undefined} />} title={p.name} sub={p.arrived_at ? `Arrived. ${sub}` : sub} onPress={state === 'hidden' ? undefined : onPress} />;
}

export function reason(n: Nearby) {
  const how = n.same_way ? 'Going your way' : 'Going another way';
  return `${how}${n.overlap ? `, about ${n.overlap}% of your route` : ''}${n.toward ? `, toward ${n.toward}` : ''}`;
}
function Around({ q }: { q: ReturnType<typeof useData<Nearby[]>> }) {
  // Before the first place is sent there is nothing to compare, and the server says so.
  if (!q.data && q.error?.code === 'not_sharing') return <Txt v="small" c="sub">Waiting for your location.</Txt>;
  return (
    <View aria-live="polite">
      <Status of={q} rows={2} empty={<Txt v="small" c="sub">Nobody with Around Me on is within about 15 km. This checks again every 30 seconds.</Txt>} />
      {!!q.data?.length && <Txt v="small" c="sub">{count(q.data.length, 'traveler')} nearby. The map shows areas, not exact places.</Txt>}
      {q.data?.map((n) => (
        <Row key={n.user_id} left={<Avatar name={n.name} size={40} />} title={`${n.name}, about ${n.about_km} km away`} sub={`${reason(n)}. ${modes[n.mode].label}, seen in the last ${n.minutes_ago} min.`} onPress={() => router.push(`/person/${n.user_id}?name=${encodeURIComponent(n.name)}`)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bold: { fontWeight: '700' },
  top: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  round: { borderRadius: 22, boxShadow: '0 2px 8px rgba(0,0,0,0.25)' },
  side: { gap: 8 },
  name: { flex: 1, borderRadius: 12, borderWidth: 2, borderColor: '#fff', paddingHorizontal: 12, paddingVertical: 5, boxShadow: '0 2px 8px rgba(0,0,0,0.25)' },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, boxShadow: '0 -4px 18px rgba(0,0,0,0.2)', overflow: 'hidden' },
  body: { padding: 18, gap: 12 },
  pair: { flexDirection: 'row', gap: 10 },
  tabs: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  tab: { flex: 1, minHeight: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  person: { alignItems: 'center' },
  age: { marginTop: -8, backgroundColor: '#5F6B77', borderRadius: 8, paddingHorizontal: 6 },
  tiny: { fontSize: 11, lineHeight: 16, fontWeight: '600' },
});
