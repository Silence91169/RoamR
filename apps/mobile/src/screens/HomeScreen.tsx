import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Overlay } from '@/parts/Overlay';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { count, duration, km } from '@/lib/format';
import { between, remaining } from '@/lib/geo';
import { useLocation } from '@/lib/location';
import { useCrewLive, useMembers, useNotices, useTrips, type SavedTrip } from '@/lib/queries';
import { useMe } from '@/store/session';
import { AvatarStack } from '@/parts/Avatar';
import { CrewCallButton } from '@/parts/CrewCall';
import { Empty, Header, IconButton, Saved, Screen, Section, Status } from '@/parts/Screen';
import { TripRow, TripSign } from '@/parts/TripBits';

const open = (t: SavedTrip) => router.push(t.refused ? `/trip/${t.id}/edit` : `/trip/${t.id}`);

export function HomeScreen() {
  const theme = useTheme();
  const trips = useTrips();
  const news = useNotices().data?.filter((n) => !n.read_at).length ?? 0;
  const [joining, setJoining] = useState(false);
  const by = (s: string) => trips.data?.filter((t) => t.status === s) ?? [];
  const active = by('active');
  const upcoming = by('upcoming');
  const drafts = by('draft').sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const past = by('completed').length;

  return (
    <Screen
      onRefresh={trips.refresh}
      header={<Header title="Trips" right={<IconButton icon="bell" label="Notifications" badge={news} onPress={() => router.push('/notifications')} />} />}
    >
      <Saved of={trips} />
      <Status of={trips} />
      {active.map((t) => <ActiveTrip key={t.id} trip={t} />)}

      <View style={styles.actions}>
        <Button icon="plus" label="Plan a trip" onPress={() => router.push('/trip/new')} />
        <View style={styles.pair}>
          <Button kind="tonal" label="Find a trip" short="Find" onPress={() => router.navigate('/find')} style={styles.grow} />
          <Button kind="tonal" label="Join by link" short="Use a link" onPress={() => setJoining(true)} style={styles.grow} />
        </View>
      </View>

      {!!upcoming.length && <Section title="Upcoming">{upcoming.map((t) => <Upcoming key={t.id} trip={t} />)}</Section>}
      {!!drafts.length && <Section title="Still planning">{drafts.map((t) => <TripRow key={t.id} trip={t} onPress={() => (t.refused ? open(t) : router.push(`/trip/${t.id}/edit`))} />)}</Section>}
      {trips.data && !active.length && !upcoming.length && !drafts.length && (
        <Empty title="No trips yet" body="Plan one and invite your crew, or find one that is already going your way." />
      )}
      {!!past && (
        <Press onPress={() => router.push('/history')} style={[styles.past, { borderColor: theme.border }]}>
          <Txt v="strong" style={styles.grow}>Past trips</Txt><Txt c="sub">{past}</Txt><Icon name="right" size={18} color={theme.sub} />
        </Press>
      )}
      <JoinSheet open={joining} onClose={() => setJoining(false)} />
    </Screen>
  );
}

function Upcoming({ trip }: { trip: SavedTrip }) {
  const me = useMe();
  const members = useMembers(trip.id, !trip.waiting || trip.version > 0).data;
  const mine = members?.find((m) => m.user_id === me);
  const asking = members?.filter((m) => m.state === 'requested').length ?? 0;
  const going = members?.filter((m) => m.state === 'approved' && m.rsvp === 'going').length ?? 0;
  const due = !!trip.departs_at && Date.parse(trip.departs_at) - Date.now() < 36e5 && trip.organizer === me;
  const note = asking ? `${count(asking, 'person wants', 'people want')} to join` : mine && !mine.rsvp ? 'Say if you are going' : due ? 'Ready to start' : going ? `${going} going` : undefined;
  return <TripRow trip={trip} onPress={() => open(trip)} note={note} />;
}

function ActiveTrip({ trip }: { trip: SavedTrip }) {
  const theme = useTheme();
  const me = useMe();
  const crew = useCrewLive(trip.id).data ?? [];
  const here = useLocation((s) => s.here);
  // What is left is only claimed when this phone knows where it is.
  const left = here && trip.route ? remaining(trip.route, here) : null;
  const next = here ? trip.stops.find((s) => trip.route && (remaining(trip.route, s)?.share ?? 0) < (left?.share ?? 0) && between(s, here) > 300) : trip.stops[0];
  const sharing = crew.filter((c) => c.state === 'live' || c.state === 'stale').length;
  const arrived = crew.filter((c) => c.arrived_at).length;
  const total = trip.route;
  const line = left ? `${duration(left.duration_s)} to go, without traffic` : total ? `About ${duration(total.duration_s)} in all, without traffic` : 'Travel time not available';
  const far = left?.distance_m ?? total?.distance_m;
  const [value, unit] = far ? km(far).split(' ') : [];
  return (
    <View style={styles.active}>
      <TripSign
        to={trip.destination?.area || trip.title} line={line} value={value} unit={unit} label={`${trip.title}. ${line}. Open the trip`} onPress={() => open(trip)}
        exits={next ? [{ name: `Next stop: ${next.area || next.label}`, far: here ? km(between(here, next)) : '' }] : []}
      />
      <View style={styles.pair}>
        <AvatarStack people={crew.map((c) => ({ name: c.name, me: c.user_id === me }))} />
        <Txt v="small" c="sub" style={styles.grow}>
          {arrived ? `${arrived} of ${crew.length} arrived` : sharing ? `${sharing} of ${crew.length} sharing their location` : 'Nobody is sharing their location'}
        </Txt>
      </View>
      <View style={styles.pair}>
        <Button icon="map" label="Live map" short="Map" onPress={() => router.push(`/trip/${trip.id}/map`)} style={styles.grow} />
        <CrewCallButton trip={trip.id} style={styles.grow} />
      </View>
      <View style={[styles.rule, { backgroundColor: theme.border }]} />
    </View>
  );
}

function JoinSheet({ open: shown, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  useEffect(() => { if (shown) { setText(''); setWrong(false); } }, [shown]);
  const go = () => {
    const token = text.trim().match(/(?:\/join\/)?([A-Za-z0-9_-]{16,})\/?$/)?.[1];
    if (!token) { setWrong(true); return; }
    onClose();
    router.push(`/join/${token}`);
  };
  return (
    <Overlay open={shown} title="Join with a link" onClose={onClose}>
      <Txt c="sub">Paste the invite someone sent you. You will see the trip before you join.</Txt>
      <Field label="Invite link" value={text} onChangeText={(v) => { setText(v); setWrong(false); }} autoCapitalize="none" autoCorrect={false} autoFocus onSubmitEditing={go} />
      {wrong && <Txt v="small" c="alert" role="alert">That is not a RoamR invite link. Copy the whole link and paste it again.</Txt>}
      <Button label="See the trip" onPress={go} />
    </Overlay>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  actions: { gap: 10 },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  active: { gap: 14 },
  rule: { height: 1, marginTop: 6 },
  past: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, minHeight: 60 },
});
