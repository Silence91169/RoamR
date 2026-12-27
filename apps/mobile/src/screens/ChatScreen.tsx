import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Linking, Platform, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Overlay } from '@/parts/Overlay';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { explain, ApiError, rpc } from '@/lib/api';
import { clock, dayOf, tripWhen } from '@/lib/format';
import { newId } from '@/lib/id';
import { announce } from '@/lib/live';
import { allowLocation } from '@/lib/location';
import { discard, retry, send, useOutbox, type Item } from '@/lib/outbox';
import { useChats, useMessages, useTrip, useTripCard, useTrips } from '@/lib/queries';
import type { Message } from '@/lib/types';
import { useMe } from '@/store/session';
import { confirm } from '@/parts/Confirm';
import { Row, Toggle } from '@/parts/Controls';
import { CrewCallButton, useCallPerson } from '@/parts/CrewCall';
import { Empty, Header, IconButton, Note, Saved, Status } from '@/parts/Screen';
import { attempt, say } from '@/parts/Toast';
import { FoundTrip } from './FindScreen';
import { Report } from './PersonScreen';

type Line = Message & { outbox?: Item };

export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const me = useMe();
  const { bottom } = useSafeAreaInsets();
  const chats = useChats();
  const chat = chats.data?.find((c) => c.id === id);
  const q = useMessages(id);
  const items = useOutbox((s) => s.items);
  const phone = useCallPerson();
  const [picked, setPicked] = useState<Line | null>(null);
  const [report, setReport] = useState<Line | null>(null);
  const [menu, setMenu] = useState(false);

  const lines = useMemo<Line[]>(() => {
    const known = new Set(q.data?.map((m) => m.id));
    const waiting = items.filter((i) => i.fn === 'send_message' && i.args.chat === id && !known.has(i.id)).map((i): Line => ({
      id: i.id, conversation_id: id, sender: me, kind: i.args.message_kind as Message['kind'], body: String(i.args.text_body ?? ''), trip_id: (i.args.about_trip as string) ?? null,
      seq: Infinity, created_at: new Date(i.at).toISOString(), deleted_at: null, outbox: i,
      place: i.args.lat ? { lat: i.args.lat as number, lng: i.args.lng as number, expires_at: '9999' } : null,
    }));
    return [...(q.data ?? []), ...waiting].reverse();
  }, [q.data, items, id, me]);

  const newest = q.data?.at(-1)?.seq;
  const behind = !!chat && !!newest && (newest > chat.last_read || chat.unread > 0);
  useEffect(() => {
    if (behind && !q.saved) rpc('mark_read', { chat: id, up_to: newest }).then(() => announce('chats')).catch(() => {});
  }, [behind, newest, id, q.saved]);

  const gone = q.error?.code === 'not_found' || (chats.data && !chat && !chats.saved);
  if (gone) {
    return <View style={[styles.page, { backgroundColor: theme.bg }]}><Header back="/chats" title="Chat" /><View style={styles.pad}><Empty title="You cannot see this chat" body="You may have left the trip, or it was deleted." action="Back to chats" onPress={() => router.replace('/chats')} /></View></View>;
  }
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.page, { backgroundColor: theme.bg }]}>
      <Header
        back="/chats" title={chat?.title ?? 'Chat'} sub={chat?.kind === 'trip' ? 'Crew chat' : undefined}
        right={
          <View style={styles.tools}>
            {chat?.kind === 'direct' && chat.can_send && <IconButton icon="phone" label={`Call ${chat.title}`} disabled={phone.busy} onPress={() => phone.call(chat.person!)} />}
            <IconButton icon="more" label="Chat options" onPress={() => setMenu(true)} />
          </View>
        }
      />
      {chat?.trip_id && <Pinned trip={chat.trip_id} />}
      <FlatList
        inverted
        data={lines}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<Saved of={q} />}
        ListEmptyComponent={<View style={styles.flip}><Status of={q} />{q.data && <Txt v="small" c="sub">No messages yet. Say hello.</Txt>}</View>}
        renderItem={({ item: m, index }) => {
          const above = lines[index + 1];
          const day = !above || dayOf(above.created_at) !== dayOf(m.created_at);
          return (
            <View style={styles.item}>
              {day && <Txt v="caption" c="sub" style={styles.day}>{dayOf(m.created_at)}</Txt>}
              <Bubble m={m} mine={m.sender === me} named={chat?.kind === 'trip' && m.sender !== me && (day || above?.sender !== m.sender)} onPress={() => setPicked(m)} />
            </View>
          );
        }}
      />
      {chat && !chat.can_send
        ? <View style={[styles.pad, { paddingBottom: bottom + 12 }]}><Note>{chat.kind === 'trip' ? 'This trip is over, so the chat is closed. You can still read it.' : `You and ${chat.title} are not connected any more, so you cannot send messages.`}</Note></View>
        : <Composer chat={id} bottom={bottom} />}

      <Overlay open={!!picked} title="Message" onClose={() => setPicked(null)}>
        {picked && <Actions m={picked} mine={picked.sender === me} organizer={chat?.trip_id ?? null} me={me} onDone={() => setPicked(null)} onReport={() => { setReport(picked); setPicked(null); }} />}
      </Overlay>
      <Overlay open={menu && !!chat} title={chat?.title ?? ''} onClose={() => setMenu(false)}>
        <View>
          <Toggle label="Mute" sub="No notifications from this chat" value={!!chat?.muted} onChange={(v) => attempt(async () => { await rpc('mute_chat', { chat: id, mute: v }); chats.refresh(); })} />
          {chat?.person && <Row icon="user" title={`${chat.title}’s profile`} onPress={() => { setMenu(false); router.push(`/person/${chat.person}`); }} />}
          {chat?.trip_id && <Row icon="route" title="Trip details" onPress={() => { setMenu(false); router.push(`/trip/${chat.trip_id}`); }} />}
        </View>
      </Overlay>
      <Report open={!!report} who={report?.sender ?? ''} name={report?.name ?? ''} trip={chat?.trip_id} message={report?.id} onClose={() => setReport(null)} />
      {phone.sheet}
    </KeyboardAvoidingView>
  );
}

/** The trip's current plan, always read from the trip itself, so it cannot go out of date. */
function Pinned({ trip }: { trip: string }) {
  const theme = useTheme();
  const t = useTrip(trip).data;
  if (!t) return null;
  const open = t.status === 'upcoming' || t.status === 'active';
  return (
    <View style={[styles.pinned, { borderColor: theme.border }]}>
      <Press onPress={() => router.push(`/trip/${trip}`)} style={styles.page} scale={0.99} accessibilityLabel="Open the trip">
        <Txt v="small" numberOfLines={1} style={styles.bold}>{tripWhen(t)}{t.meetup ? `, meet at ${t.meetup.label.split(',')[0]}` : ''}</Txt>
        {!!t.plan_note && <Txt v="small" c="sub" numberOfLines={2}>{t.plan_note}</Txt>}
      </Press>
      {open && <CrewCallButton small trip={trip} />}
    </View>
  );
}

function Bubble({ m, mine, named, onPress }: { m: Line; mine: boolean; named?: boolean; onPress: () => void }) {
  const theme = useTheme();
  if (m.kind === 'system') return <Txt v="caption" c="sub" style={styles.day}>{m.body}</Txt>;
  const color = mine ? brand.deepNight : theme.text;
  const state = m.outbox ? (m.outbox.failed ? `Not sent. ${explain(new ApiError(m.outbox.failed))}` : 'Waiting to send') : clock(m.created_at);
  return (
    <View style={[styles.line, mine && styles.mine]}>
      {named && <Txt v="caption" c="crew" style={styles.bold}>{m.name}</Txt>}
      <Press onPress={onPress} disabled={!!m.deleted_at} scale={0.99} accessibilityHint="Shows what you can do with this message" style={[styles.bubble, { backgroundColor: mine ? '#8FDFFD' : theme.raised }]}>
        {m.deleted_at ? <Txt v="small" c={mine ? '#33505F' : 'sub'}>Message deleted</Txt>
          : m.kind === 'trip' && m.trip_id ? <SharedTrip id={m.trip_id} />
            : m.kind === 'location' ? <Place m={m} color={color} />
              : <Txt c={color} selectable={Platform.OS !== 'web'}>{m.body}</Txt>}
      </Press>
      <Txt v="caption" c={m.outbox?.failed ? 'alert' : 'sub'}>{state}</Txt>
      {m.outbox?.failed && (
        <View style={styles.tools}>
          <Button small kind="tonal" label="Try again" onPress={() => retry(m.id)} />
          <Button small kind="quiet" label="Discard" onPress={() => discard(m.id)} />
        </View>
      )}
    </View>
  );
}

function SharedTrip({ id }: { id: string }) {
  const card = useTripCard(id);
  const theme = useTheme();
  if (!card.data) return <Txt v="small">{card.error?.code === 'not_found' ? 'A trip that is not open to you' : 'A trip'}</Txt>;
  return <View style={[styles.card, { backgroundColor: theme.bg }]}><FoundTrip card={card.data} onPress={() => router.push(card.data!.my_state === 'approved' ? `/trip/${id}` : `/found/${id}`)} /></View>;
}

function Place({ m, color }: { m: Line; color: string }) {
  const over = !m.place || Date.parse(m.place.expires_at) < Date.now();
  if (over && !m.outbox) return <Txt v="small" c={color}>Shared a place. It has expired.</Txt>;
  const { lat, lng } = m.place!;
  const url = Platform.OS === 'ios' ? `http://maps.apple.com/?ll=${lat},${lng}&q=Shared%20place` : Platform.OS === 'android' ? `geo:${lat},${lng}?q=${lat},${lng}` : `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
  return (
    <Press onPress={() => Linking.openURL(url)} accessibilityLabel="Open this place in a map" style={styles.place}>
      <Icon name="pin" color={color} />
      <View><Txt v="strong" c={color}>Where I was</Txt><Txt v="small" c={color}>Open in a map. Gone after an hour.</Txt></View>
    </Press>
  );
}

function Actions({ m, mine, organizer, me, onDone, onReport }: { m: Line; mine: boolean; organizer: string | null; me: string; onDone: () => void; onReport: () => void }) {
  const trip = useTrip(organizer ?? '', !!organizer).data;
  const may = !m.outbox && (mine || trip?.organizer === me);
  const remove = () => { onDone(); confirm({ title: 'Delete this message?', body: 'It is removed for everyone.', yes: 'Delete message', run: () => attempt(async () => { await rpc('delete_message', { message: m.id }); announce('chat', m.conversation_id); }) }); };
  return (
    <View>
      <Txt v="small" c="sub" numberOfLines={3}>{m.body || (m.kind === 'location' ? 'Shared place' : 'Shared trip')}</Txt>
      {may && <Row icon="trash" tone="alert" title="Delete for everyone" onPress={remove} />}
      {m.outbox && <Row icon="trash" tone="alert" title="Do not send" onPress={() => { discard(m.id); onDone(); }} />}
      {!mine && m.sender && <Row icon="user" title={`${m.name}’s profile`} onPress={() => { onDone(); router.push(`/person/${m.sender}`); }} />}
      {!mine && m.sender && <Row icon="shield" tone="alert" title="Report message" onPress={onReport} />}
    </View>
  );
}

function Composer({ chat, bottom }: { chat: string; bottom: number }) {
  const theme = useTheme();
  const [text, setText] = useState('');
  const [more, setMore] = useState(false);
  const trips = useTrips().data?.filter((t) => t.status === 'upcoming' && t.visibility === 'discoverable') ?? [];
  const post = (args: object) => { const id = newId(); return send({ id, fn: 'send_message', args: { message_id: id, chat, ...args } }).then(() => announce('chat', chat)); };
  const go = () => { const body = text.trim(); if (!body) return; setText(''); post({ message_kind: 'text', text_body: body }); };
  const place = async () => {
    setMore(false);
    if (!(await allowLocation())) { say('Location is off for RoamR. Allow it in your settings to send your place.'); return; }
    try {
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      confirm({ title: 'Send where you are?', body: 'Everyone in this chat can see this exact spot for an hour. It does not follow you.', yes: 'Send my place', run: () => post({ message_kind: 'location', lat: coords.latitude, lng: coords.longitude }) });
    } catch { say('Your location could not be read. Try again outside.'); }
  };
  return (
    <View style={[styles.composer, { borderColor: theme.border, paddingBottom: bottom + 10 }]}>
      <IconButton icon="plus" label="Share a trip or a place" onPress={() => setMore(true)} />
      <TextInput
        accessibilityLabel="Message" placeholder="Message" placeholderTextColor={theme.sub} value={text} onChangeText={setText} maxLength={2000} multiline rows={1}
        onKeyPress={(e) => { const k = e.nativeEvent as unknown as KeyboardEvent; if (Platform.OS === 'web' && k.key === 'Enter' && !k.shiftKey) { e.preventDefault(); go(); } }}
        style={[styles.input, { color: theme.text, backgroundColor: theme.raised }]}
      />
      <Press onPress={go} disabled={!text.trim()} accessibilityLabel="Send" style={[styles.send, !text.trim() && styles.faint]}><Icon name="send" color={brand.deepNight} weight={2.4} /></Press>
      <Overlay nested open={more} title="Share" onClose={() => setMore(false)}>
        <View>
        <Row icon="pin" title="Where I am now" sub="One exact spot, gone after an hour" onPress={place} />
        {trips.map((t) => <Row key={t.id} icon="route" title={t.title} sub="Share this trip. They can ask to join." onPress={() => { setMore(false); post({ message_kind: 'trip', about_trip: t.id }); }} />)}
        </View>
      </Overlay>
    </View>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1 },
  pad: { paddingHorizontal: 20 },
  bold: { fontWeight: '700' },
  tools: { flexDirection: 'row', gap: 4 },
  pinned: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderBottomWidth: 1, paddingHorizontal: 20, paddingVertical: 10 },
  list: { paddingHorizontal: 16, paddingVertical: 14, gap: 8, flexGrow: 1 },
  flip: { paddingHorizontal: 4, transform: [{ scaleY: -1 }] },
  item: { gap: 8 },
  day: { textAlign: 'center', paddingVertical: 6 },
  line: { alignSelf: 'flex-start', maxWidth: '82%', gap: 2 },
  mine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  card: { borderRadius: 12, paddingHorizontal: 12, minWidth: 220 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, borderTopWidth: 1, paddingHorizontal: 10, paddingTop: 10 },
  input: { flex: 1, minHeight: 44, maxHeight: 130, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 11, fontSize: 16 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: brand.roamrBlue, alignItems: 'center', justifyContent: 'center' },
  faint: { opacity: 0.4 },
});
