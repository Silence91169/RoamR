import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Overlay } from '@/parts/Overlay';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { rows, rpc } from '@/lib/api';
import { dropTrip, useData } from '@/lib/data';
import { ago, clock, count, dayOf, duration, km, modes, tripWhen, zoneName } from '@/lib/format';
import { newId } from '@/lib/id';
import { announce } from '@/lib/live';
import { useLocation } from '@/lib/location';
import { onSent, retry, send, useOutbox } from '@/lib/outbox';
import { useChats, useMembers, useTrip, useTrusted, type SavedTrip } from '@/lib/queries';
import { copyInvite, inviteLink, shareInvite } from '@/lib/share';
import { supabase } from '@/lib/supabase';
import { addCover, change } from '@/lib/trips';
import type { Member, Rsvp } from '@/lib/types';
import { useMe } from '@/store/session';
import { Avatar } from '@/parts/Avatar';
import { confirm } from '@/parts/Confirm';
import { Choice, Row, Toggle } from '@/parts/Controls';
import { CrewCallButton } from '@/parts/CrewCall';
import { Empty, Header, IconButton, Note, Saved, Screen, Section, Status, TextAction } from '@/parts/Screen';
import { attempt, say } from '@/parts/Toast';
import { RouteSketch, routeLine, placesOf, StopLine, TripSign, useCover } from '@/parts/TripBits';

const answers: { value: Rsvp; label: string }[] = [{ value: 'going', label: 'Going' }, { value: 'maybe', label: 'Maybe' }, { value: 'no', label: "Can't go" }];
const said: Record<Rsvp, string> = { going: 'Going', maybe: 'Maybe', no: "Can't go" };

export function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trip = useTrip(id);
  const theme = useTheme();
  const me = useMe();
  const [menu, setMenu] = useState(false);
  const t = trip.data;
  if (!t) {
    const gone = trip.error?.code === 'not_found';
    return (
      <Screen header={<Header back title="Trip" />}>
        {gone ? <Empty title="You cannot see this trip" body="It may have been deleted, or you are no longer part of it." action="Back to your trips" onPress={() => router.replace('/home')} /> : <Status of={trip} />}
      </Screen>
    );
  }
  const mine = t.organizer === me;
  return (
    <View style={styles.page}>
      <Screen onRefresh={trip.refresh} header={<Header back title={t.title || 'Untitled trip'} right={<IconButton icon="more" label="More for this trip" onPress={() => setMenu(true)} color={theme.text} />} />}>
        <Detail trip={t} mine={mine} saved={<Saved of={trip} />} />
      </Screen>
      <Menu trip={t} mine={mine} open={menu} onClose={() => setMenu(false)} />
    </View>
  );
}

function Detail({ trip: t, mine, saved }: { trip: SavedTrip; mine: boolean; saved: ReactNode }) {
  const me = useMe();
  const width = Math.min(useWindowDimensions().width, 640) - 40;
  const cover = useCover(t.cover_path);
  const members = useMembers(t.id, t.version > 0);
  const chat = useChats().data?.find((c) => c.trip_id === t.id);
  const self = members.data?.find((m) => m.user_id === me);
  const crew = members.data?.filter((m) => m.state === 'approved') ?? [];
  const asking = members.data?.filter((m) => m.state === 'requested') ?? [];
  const live = t.status === 'upcoming' || t.status === 'active';
  const going = crew.filter((m) => m.rsvp === 'going').length;
  const answer = useOutbox((s) => s.items.find((i) => i.id === `rsvp:${t.id}`));
  const rsvp = (answer?.args.answer as Rsvp | undefined) ?? self?.rsvp ?? null;
  const line = t.status === 'canceled' ? 'Canceled'
    : t.status === 'completed' ? `Finished ${t.ended_at ? dayOf(t.ended_at) : ''}`
      : t.status === 'active' ? `Started at ${t.started_at ? clock(t.started_at) : ''}` : t.route ? `About ${duration(t.route.duration_s)}, without traffic` : tripWhen(t);
  const [far, unit] = t.route ? km(t.route.distance_m).split(' ') : [];
  return (
    <>
      {saved}
      {t.waiting && <Note icon="refresh">Your changes are saved on this device and will sync when you are online.</Note>}
      {t.refused && <Note tone="alert" action="Open and fix" onPress={() => router.push(`/trip/${t.id}/edit`)}>Your last changes could not be saved.</Note>}
      <View style={styles.top}>
        <TripSign to={t.destination?.area || 'No destination'} line={line} value={far} unit={unit} />
        {live && <Txt v="strong">{[t.departs_local && t.status === 'upcoming' && tripWhen(t), t.meetup && `Meet at ${t.meetup.label.split(',')[0]}`, `${going} going`].filter(Boolean).join(' · ')}</Txt>}
      </View>

      {t.status === 'draft' && mine && <Button label="Finish planning" onPress={() => router.push(`/trip/${t.id}/edit`)} />}
      {t.status === 'upcoming' && mine && (
        <Button label="Start trip" icon="ahead" disabled={t.waiting} onPress={() => confirm({ title: 'Start this trip?', body: 'Your crew is told the trip has started. Nobody’s location is shared until they turn it on themselves.', yes: 'Start trip', run: () => attempt(async () => { await change('start_trip', { trip: t.id }, t.id); router.push(`/trip/${t.id}/map`); }) })} />
      )}
      {t.status === 'active' && <Button icon="map" label="Open live map" onPress={() => router.push(`/trip/${t.id}/map`)} />}
      {live && (
        <View style={styles.pair}>
          {chat && <Button kind="tonal" icon="chat" label={chat.unread ? `Chat, ${chat.unread} new` : 'Crew chat'} short="Chat" onPress={() => router.push(`/chat/${chat.id}`)} style={styles.page} />}
          <CrewCallButton trip={t.id} style={styles.page} />
        </View>
      )}
      {t.status === 'active' && self && <CheckIn trip={t} self={self} />}

      {!!asking.length && (
        <Section title="Asking to join">
          {asking.map((m) => <Request key={m.user_id} m={m} trip={t.id} />)}
        </Section>
      )}

      {live && !!self && !(mine && t.status === 'active') && (
        <Section title="Are you going?">
          <Choice label="Are you going?" options={answers} value={rsvp} onChange={(a) => send({ id: `rsvp:${t.id}`, fn: 'set_rsvp', args: { trip: t.id, answer: a } }).then(() => announce('trip', t.id))} />
          {answer && !answer.failed && <Txt v="small" c="sub">Your answer will be sent when you are online.</Txt>}
        </Section>
      )}

      {(t.meetup || t.meetup_note) && (
        <Section title="Meeting point">
          {t.meetup && <Row icon="pin" title={t.meetup.label} sub={t.departs_local ? `Leaving ${tripWhen(t)}, ${zoneName(t.timezone ?? '')} time` : undefined} />}
          {!!t.meetup_note && <Txt>{t.meetup_note}</Txt>}
        </Section>
      )}

      <Section title="Route">
        <View style={styles.sketch}>
          {cover ? <Image source={cover} style={{ width, height: width * 0.56 }} contentFit="cover" accessibilityLabel={`Photo for ${t.title}`} /> : <RouteSketch route={t.route} places={placesOf(t)} width={width} height={150} />}
        </View>
        <Txt v="strong">{modes[t.mode].label}. {routeLine(t)}</Txt>
        {t.route && <Txt v="caption" c="sub">Estimated by openrouteservice from OpenStreetMap data, without live traffic.</Txt>}
        <StopLine trip={t} />
      </Section>

      {!!t.plan_note && <Section title="Plan"><Txt>{t.plan_note}</Txt></Section>}
      {t.version > 0 && (live || t.status === 'completed') && (
        <Row icon="flag" title="Trip spending" sub="Budget, expenses and crew splits" onPress={() => router.push(`/trip/${t.id}/spending`)} />
      )}

      {t.version > 0 && (
        <Section title={count(crew.length, 'person', 'people')} action={mine && live ? <Invites trip={t} /> : undefined}>
          <Status of={members} />
          {crew.map((m) => (
            <Row
              key={m.user_id}
              left={<Avatar name={m.name} role={m.user_id === me ? 'me' : 'crew'} />}
              title={m.user_id === me ? `${m.name} (you)` : m.name}
              sub={[m.user_id === t.organizer && 'Organizer', m.arrived_at ? `Arrived ${clock(m.arrived_at)}` : m.rsvp ? said[m.rsvp] : 'Has not answered'].filter(Boolean).join(', ')}
              onPress={m.user_id === me ? undefined : () => router.push(`/person/${m.user_id}?trip=${t.id}`)}
            />
          ))}
        </Section>
      )}
    </>
  );
}

function Request({ m, trip }: { m: Member; trip: string }) {
  const [busy, setBusy] = useState(false);
  const reply = async (approve: boolean) => {
    setBusy(true);
    await attempt(() => change('answer_request', { trip, who: m.user_id, approve }, trip), approve ? `${m.name} is on the trip.` : `${m.name}’s request was declined.`);
    setBusy(false);
  };
  return (
    <View style={styles.request}>
      <Row left={<Avatar name={m.name} />} title={m.name} sub={m.note || 'No message'} onPress={() => router.push(`/person/${m.user_id}?trip=${trip}`)} />
      <View style={styles.pair}>
        <Button small label="Approve" disabled={busy} onPress={() => reply(true)} />
        <Button small kind="quiet" label="Decline" disabled={busy} onPress={() => reply(false)} />
      </View>
    </View>
  );
}

type Invite = { id: string; expires_at: string; revoked_at: string | null; uses: number; max_uses: number };
function Invites({ trip }: { trip: SavedTrip }) {
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState<string>();
  const [hours, setHours] = useState('168');
  const list = useData<Invite[]>(`invites:${trip.id}`, () => rows(supabase.from('trip_invites').select('id, expires_at, revoked_at, uses, max_uses').eq('trip_id', trip.id).is('revoked_at', null).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false })), { enabled: open });
  const make = () => attempt(async () => {
    const { token } = await rpc<{ token: string }>('create_invite', { trip: trip.id, hours: Number(hours) });
    setLink(token);
    list.refresh();
    if (await shareInvite(token, trip.title) === 'copied') say('Link copied.');
  });
  return (
    <>
      <TextAction label="Invite people" onPress={() => { setLink(undefined); setOpen(true); }} />
      <Overlay nested open={open} title="Invite people" onClose={() => setOpen(false)}>
        <Txt c="sub">{trip.visibility === 'discoverable'
          ? 'Anyone with the link can ask to join. You approve or decline each request.'
          : 'Anyone with the link can join. Share it with the people you want on this trip.'} Before joining, they see the trip name, towns, date and your name.</Txt>
        <Choice label="Link works for" value={hours} onChange={setHours} options={[{ value: '24', label: '1 day' }, { value: '168', label: '7 days' }, { value: '720', label: '30 days' }]} />
        <Button label="Create and share a link" icon="link" onPress={make} />
        {link && (
          <View>
            <Txt v="small" selectable numberOfLines={2}>{inviteLink(link)}</Txt>
            <TextAction label="Copy again" onPress={() => copyInvite(link).then(() => say('Link copied.'))} />
            <Txt v="small" c="sub">Keep it somewhere if you need it again. For safety, RoamR does not store the link itself.</Txt>
          </View>
        )}
        {!!list.data?.length && (
          <Section title="Working links">
            {list.data.map((i) => (
              <Row key={i.id} title={`Used ${count(i.uses, 'time')} of ${i.max_uses}`} sub={`Works until ${dayOf(i.expires_at)}`} right={<TextAction label="Turn off" tone="alert" onPress={() => attempt(async () => { await rpc('revoke_invite', { invite: i.id }); list.refresh(); }, 'That link no longer works.')} />} />
            ))}
          </Section>
        )}
      </Overlay>
    </>
  );
}

export function CheckIn({ trip, self }: { trip: SavedTrip; self: Member }) {
  const me = useMe();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [crew, setCrew] = useState(true);
  const [chosen, setChosen] = useState<string[]>([]);
  const trusted = useTrusted(me);
  const waiting = useOutbox((s) => s.items.find((i) => i.fn === 'check_in' && i.args.trip === trip.id));
  const mine = useData<{ id: string; created_at: string; people: { seen_at: string | null }[] }[]>(`checkins:${trip.id}`, () => rows(supabase.from('checkins').select('id, created_at, people:checkin_recipients(seen_at)').eq('trip_id', trip.id).eq('user_id', me).order('created_at', { ascending: false }).limit(1)), { topics: ['trip'], id: trip.id });
  const sent = mine.data?.[0];
  useEffect(() => onSent((i) => { if (i.fn === 'check_in') announce('trip', trip.id); }), [trip.id]);
  const go = () => {
    const id = newId();
    setOpen(false);
    send({ id: `checkin:${id}`, fn: 'check_in', args: { checkin: id, trip: trip.id, tell_crew: crew, contacts: chosen } });
  };
  if (waiting && !waiting.failed) return <Note icon="refresh">Your arrival will be sent when you are online. Nobody has been told yet.</Note>;
  if (waiting?.failed) return <Note tone="alert" action="Try again" onPress={() => retry(waiting.id)}>Your check-in could not be sent.</Note>;
  if (sent) {
    const seen = sent.people.filter((p) => p.seen_at).length;
    return <Note icon="check">You checked in {ago(sent.created_at)}. {sent.people.length ? `Sent to ${count(sent.people.length, 'person', 'people')} in the app, seen by ${seen}.` : 'You chose to tell nobody.'}</Note>;
  }
  return (
    <>
      <Button kind="tonal" icon="flag" label={self.arrived_at ? 'Check in again' : 'I have arrived'} onPress={() => setOpen(true)} />
      <Overlay nested open={open} title="Check in on arrival" onClose={() => setOpen(false)}>
        <Txt c="sub">They get a RoamR notification saying you arrived at {trip.destination?.area}. It has no exact location.</Txt>
        <Toggle label="My crew" sub="Everyone on this trip" value={crew} onChange={setCrew} />
        {trusted.data?.mine.map((p) => <Toggle key={p.id} label={p.name} sub="Trusted contact" value={chosen.includes(p.id)} onChange={(v) => setChosen(v ? [...chosen, p.id] : chosen.filter((x) => x !== p.id))} />)}
        {!trusted.data?.mine.length && <Press onPress={() => { setOpen(false); router.push('/trusted'); }} style={styles.link}><Icon name="shield" size={20} color={theme.link} /><Txt v="small" c="link">Add trusted contacts to tell people outside the trip</Txt></Press>}
        <Button label={crew || chosen.length ? 'Send check-in' : 'Check in without telling anyone'} onPress={go} />
      </Overlay>
    </>
  );
}

function Menu({ trip: t, mine, open, onClose }: { trip: SavedTrip; mine: boolean; open: boolean; onClose: () => void }) {
  const sharing = useLocation((s) => s.trip === t.id && !!(s.crew || s.nearby));
  const act = (run: () => void) => () => { onClose(); run(); };
  const copy = () => attempt(async () => { const id = newId(); await rpc('duplicate_trip', { source: t.id, new_id: id }); announce('trip', id); router.push(`/trip/${id}/edit`); }, 'Copied as a new draft.');
  const open_ = t.status === 'upcoming' || t.status === 'active';
  return (
    <Overlay open={open} title={t.title || 'Untitled trip'} onClose={onClose}>
      <View>
        {mine && (open_ || t.status === 'draft') && <Row icon="gear" title="Edit trip" onPress={act(() => router.push(`/trip/${t.id}/edit`))} />}
        {mine && t.version > 0 && <Row icon="image" title={t.cover_path ? 'Change photo' : 'Add a photo'} sub="Use a photo you took or may share" onPress={act(() => attempt(() => addCover(t.id)))} />}
        {t.version > 0 && <Row icon="copy" title="Plan this trip again" sub="Copies the route and stops to a new draft" onPress={act(copy)} />}
        {t.status === 'active' && mine && <Row icon="flag" title="End trip" sub="Location sharing and the crew call stop for everyone" onPress={act(() => confirm({ title: 'End this trip for everyone?', body: 'Location sharing and the crew call stop. The trip moves to your past trips and cannot be started again.', yes: 'End trip', run: () => attempt(() => change('end_trip', { trip: t.id }, t.id), 'Trip ended.') }))} />}
        {t.status === 'upcoming' && mine && <Row icon="close" tone="alert" title="Cancel trip" onPress={act(() => confirm({ title: 'Cancel this trip?', body: 'Everyone on it is told. You can still copy it to a new draft.', yes: 'Cancel trip', run: () => attempt(() => change('cancel_trip', { trip: t.id }, t.id), 'Trip canceled.') }))} />}
        {!mine && open_ && <Row icon="close" tone="alert" title="Leave trip" onPress={act(() => confirm({ title: 'Leave this trip?', body: `You lose the trip, its chat and its map${sharing ? ', and your location sharing stops' : ''}. You need a new invite to come back.`, yes: 'Leave trip', run: () => attempt(async () => { await change('leave_trip', { trip: t.id }, t.id); dropTrip(t.id); router.replace('/home'); }, 'You left the trip.') }))} />}
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  top: { gap: 12 },
  pair: { flexDirection: 'row', gap: 10 },
  sketch: { borderRadius: 14, overflow: 'hidden' },
  request: { gap: 4 },
  link: { flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 },
});
