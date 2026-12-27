import { useMemo } from 'react';
import { ApiError, rows, rpc } from './api';
import { useData } from './data';
import { useOutbox, type Item } from './outbox';
import { supabase } from './supabase';
import type { CallInfo, Chat, Connection, Live, Member, Message, Notice, Profile, Trip, TripCard } from './types';

const need = async <T,>(p: Promise<T | null>) => { const v = await p; if (!v) throw new ApiError('not_found'); return v; };
const tripFields = 'id, organizer, title, status, visibility, mode, origin, destination, meetup, meetup_note, stops, departs_local, timezone, departs_at, plan_note, route, cover_path, version, started_at, ended_at, updated_at';

/** Saves that have not reached the server yet, laid over what it last said. */
export type SavedTrip = Trip & { waiting?: boolean; refused?: string; outbox?: string };
const blank: Trip = {
  id: '', organizer: null, title: '', status: 'draft', visibility: 'invite_only', mode: 'moto', origin: null, destination: null, meetup: null, meetup_note: '', stops: [],
  departs_local: null, timezone: null, departs_at: null, plan_note: '', route: null, cover_path: null, version: 0, started_at: null, ended_at: null, updated_at: '',
};
const overlay = (item: Item, base?: Trip): SavedTrip => ({
  ...(base ?? blank), ...(item.args.trip as Partial<Trip>), waiting: !item.failed, refused: item.failed, outbox: item.id, updated_at: new Date(item.at).toISOString(),
});
const pendingSaves = (items: Item[]) => items.filter((i) => i.fn === 'save_trip');

export function useTrips() {
  const q = useData<Trip[]>('trips', () => rows(supabase.from('trips').select(tripFields).order('departs_at', { ascending: true, nullsFirst: false })), { topics: ['trip', 'removed'] });
  const items = useOutbox((s) => s.items);
  const data = useMemo(() => {
    const mine = pendingSaves(items);
    if (!q.data && !mine.length) return undefined;
    const known = q.data ?? [];
    return [
      ...known.map((t) => { const i = mine.find((x) => (x.args.trip as Trip).id === t.id); return i ? overlay(i, t) : (t as SavedTrip); }),
      ...mine.filter((x) => !known.some((t) => t.id === (x.args.trip as Trip).id)).map((x) => overlay(x)),
    ];
  }, [q.data, items]);
  return { ...q, data };
}

export function useTrip(id: string, enabled = true) {
  const q = useData<Trip>(`trip:${id}`, () => need(rows<Trip | null>(supabase.from('trips').select(tripFields).eq('id', id).maybeSingle())), { topics: ['trip', 'removed'], id, enabled });
  const item = useOutbox((s) => pendingSaves(s.items).find((i) => (i.args.trip as Trip).id === id));
  const data = useMemo<SavedTrip | undefined>(() => (item ? overlay(item, q.data) : q.data), [item, q.data]);
  return { ...q, data, loading: q.loading && !item };
}

type WithName = { profile: { display_name: string | null } | null };
const nameOf = (r: WithName) => r.profile?.display_name ?? 'Traveler';

export const useMembers = (trip: string, enabled = true) =>
  useData<Member[]>(`members:${trip}`, async () => {
    const list = await rows<(Omit<Member, 'name'> & WithName)[]>(supabase.from('trip_members').select('trip_id, user_id, state, rsvp, note, joined_at, arrived_at, profile:profiles(display_name)').eq('trip_id', trip).in('state', ['approved', 'requested']).order('joined_at'));
    if (!list.length) throw new ApiError('not_found');
    return list.map((m) => ({ ...m, name: nameOf(m) }));
  }, { topics: ['trip', 'removed', 'connections'], id: trip, enabled });

export const useTripCard = (id: string, enabled = true) => useData<TripCard>(`card:${id}`, () => need(rpc<TripCard | null>('trip_card', { trip: id })), { topics: ['trip'], enabled });
/** Positions are never written to the device. */
export const useCrewLive = (trip: string, enabled = true) => useData<Live[]>(`live:${trip}`, () => rpc('crew_live', { trip }), { topics: ['live', 'trip'], id: trip, enabled, volatile: true });

export const useChats = () => useData<Chat[]>('chats', () => rpc('my_chats'), { topics: ['chat', 'chats', 'trip', 'removed', 'connections'] });

type RawMessage = Message & WithName & { message_locations: Message['place'] };
export const useMessages = (chat: string) =>
  useData<Message[]>(`messages:${chat}`, async () => {
    const list = await rows<RawMessage[]>(supabase.from('messages')
      .select('id, conversation_id, sender, kind, body, trip_id, seq, created_at, deleted_at, profile:profiles(display_name), message_locations(lat, lng, expires_at)')
      .eq('conversation_id', chat).order('seq', { ascending: false }).limit(100));
    return list.reverse().map(({ profile, message_locations, ...m }) => ({ ...m, name: profile?.display_name ?? 'Traveler', place: message_locations }));
  }, { topics: ['chat'], id: chat });

export type Person = { id: string; name: string; state: 'accepted' | 'asked' | 'asking' };
export const usePeople = (me: string) =>
  useData<Person[]>('people', async () => {
    const list = await rows<(Connection & { a: { display_name: string | null } | null; b: { display_name: string | null } | null })[]>(supabase.from('connections')
      .select('id, requester, addressee, state, a:profiles!connections_requester_fkey(display_name), b:profiles!connections_addressee_fkey(display_name)').in('state', ['accepted', 'pending']));
    return list.map((c) => {
      const mine = c.requester === me;
      return { id: mine ? c.addressee : c.requester, name: (mine ? c.b : c.a)?.display_name ?? 'Traveler', state: c.state === 'accepted' ? 'accepted' as const : mine ? 'asked' as const : 'asking' as const };
    }).sort((x, y) => x.name.localeCompare(y.name));
  }, { topics: ['connections'] });

export const usePerson = (id: string) => useData<Profile>(`person:${id}`, () => need(rows<Profile | null>(supabase.from('profiles').select('id, display_name, bio, home_area, modes').eq('id', id).maybeSingle())), { topics: ['connections'] });
export const useBlocks = () => useData<{ id: string; name: string }[]>('blocks', async () =>
  (await rows<{ blocked: string; profile: { display_name: string | null } | null }[]>(supabase.from('blocks').select('blocked, profile:profiles!blocks_blocked_fkey(display_name)')))
    .map((b) => ({ id: b.blocked, name: nameOf(b) })), { topics: ['connections'] });
export type Trust = { mine: { id: string; name: string }[]; theirs: { id: string; name: string }[] };
export const useTrusted = (me: string) => useData<Trust>('trusted', async () => {
  const list = await rows<{ owner: string; contact: string; a: { display_name: string | null } | null; b: { display_name: string | null } | null }[]>(supabase.from('trusted_contacts')
    .select('owner, contact, a:profiles!trusted_contacts_owner_fkey(display_name), b:profiles!trusted_contacts_contact_fkey(display_name)'));
  return {
    mine: list.filter((t) => t.owner === me).map((t) => ({ id: t.contact, name: t.b?.display_name ?? 'Traveler' })),
    theirs: list.filter((t) => t.contact === me).map((t) => ({ id: t.owner, name: t.a?.display_name ?? 'Traveler' })),
  };
}, { topics: ['connections'] });

export const useNotices = () => useData<Notice[]>('notices', () => rows(supabase.from('notifications').select('id, kind, title, body, link, created_at, read_at').order('created_at', { ascending: false }).limit(60)), { topics: ['notifications'] });
export type Prefs = { trip: boolean; invite: boolean; message: boolean; call: boolean };
export const usePrefs = () => useData<Prefs>('prefs', async () => (await rows<Prefs | null>(supabase.from('notification_prefs').select('trip, invite, message, call').maybeSingle())) ?? { trip: true, invite: true, message: true, call: true });
export const useCalls = () => useData<CallInfo[]>('calls', () => rpc('my_calls'), { topics: ['call', 'trip', 'removed'], volatile: true });
