import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';
import { create } from 'zustand';
import { ApiError, rows, rpc } from './api';
import { announce, onHint } from './live';
import { supabase } from './supabase';
import type { Point } from './types';
import { beforeSignOut, useSession } from '@/store/session';

/**
 * Location is read only while something needs it: a map this person opened with "Show me",
 * or a share they turned on. It stops with the app, because RoamR does not ask for
 * background location.
 */
export type Share = 'crew' | 'nearby';
type State = {
  trip: string | null;
  /** When each share runs out. Null means off. */
  crew: string | null;
  nearby: string | null;
  here: (Point & { accuracy: number | null; heading: number | null; at: number }) | null;
  denied: boolean;
  sentAt: number | null;
};
export const useLocation = create<State>(() => ({ trip: null, crew: null, nearby: null, here: null, denied: false, sentAt: null }));
const get = useLocation.getState;

let watch: Location.LocationSubscription | null = null;
let starting = false;
const viewers = new Set<object>();
const sharing = () => !!(get().crew || get().nearby);

/** Asks if needed. Only called from a button press. */
export async function allowLocation() {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  useLocation.setState({ denied: !granted });
  return granted;
}
export const locationSettings = Platform.OS === 'web' ? null : () => Linking.openSettings();

function take({ coords, timestamp }: Location.LocationObject) {
  useLocation.setState({ here: { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy, heading: coords.heading, at: timestamp } });
  report();
}

async function run() {
  const wanted = viewers.size > 0 || sharing();
  if (!wanted) { watch?.remove(); watch = null; useLocation.setState({ here: null }); return; }
  if (watch || starting) return;
  starting = true;
  try {
    const { granted } = await Location.getForegroundPermissionsAsync();
    useLocation.setState({ denied: !granted });
    if (!granted) return;
    watch = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 10000, distanceInterval: 20 }, take, () => useLocation.setState({ denied: true }));
  } catch { useLocation.setState({ denied: true }); } finally {
    starting = false;
    if (!viewers.size && !sharing()) { watch?.remove(); watch = null; }
  }
}

let busy = false;
let last = 0;
/** Sends the newest place, at most every 8 seconds. Places are not queued while offline: an old one is no use. */
async function report() {
  const { trip, here } = get();
  if (!trip || !here || !sharing() || busy || Date.now() - last < 8000) return;
  busy = true;
  last = Date.now();
  try {
    const on = await rpc<{ crew: boolean; nearby: boolean }>('report_position', { trip, lat: here.lat, lng: here.lng, accuracy: here.accuracy, heading: here.heading, speed: null, recorded_at: new Date(here.at).toISOString() });
    useLocation.setState((s) => ({ sentAt: Date.now(), crew: on.crew ? s.crew : null, nearby: on.nearby ? s.nearby : null }));
    if (!on.crew && !on.nearby) run();
  } catch (e) {
    if (e instanceof ApiError && e.code === 'not_found') { useLocation.setState({ trip: null, crew: null, nearby: null }); run(); }
  } finally { busy = false; }
}
// Some devices say nothing while they stand still, and the crew would see an old time. Ask for a fresh fix.
setInterval(async () => {
  if (!sharing() || !watch || Date.now() - last < 40000) return;
  const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }).catch(() => null);
  if (fix && sharing()) take(fix);
}, 45000);

/** Shows this person on their own map, without telling anyone. */
export function showMe(key: object) { viewers.add(key); run(); return () => { viewers.delete(key); run(); }; }

export async function startSharing(trip: string, what: Share, hours: number) {
  if (!(await allowLocation())) return false;
  const until = await rpc<string>('start_sharing', { trip, what, hours });
  useLocation.setState({ trip, [what]: until });
  last = 0;
  await run();
  report();
  return true;
}
/** Takes effect here at once, even if the server cannot be told yet. */
export async function stopSharing(what?: Share) {
  const { trip } = get();
  if (!trip) return;
  useLocation.setState(what ? { [what]: null } : { crew: null, nearby: null });
  run();
  await rpc('stop_sharing', { trip, what: what ?? null });
}

/** Picks up shares that are still on, for example after the app was closed and opened. */
export async function readShares() {
  const { me, state } = useSession.getState();
  if (state !== 'in') return;
  const list = await rows<{ trip_id: string; kind: Share; expires_at: string; trip: { status: string } | null }[]>(
    supabase.from('location_shares').select('trip_id, kind, expires_at, trip:trips(status)').eq('user_id', me).is('stopped_at', null).gt('expires_at', new Date().toISOString())).catch(() => null);
  if (!list) return;
  const live = list.filter((s) => s.trip?.status === 'active');
  const trip = live[0]?.trip_id ?? null;
  const until = (k: Share) => live.find((s) => s.trip_id === trip && s.kind === k)?.expires_at ?? null;
  useLocation.setState({ trip, crew: until('crew'), nearby: until('nearby') });
  run();
}
setInterval(() => {
  const { crew, nearby } = get();
  const over = (t: string | null) => !!t && Date.parse(t) <= Date.now();
  if (over(crew) || over(nearby)) { useLocation.setState({ crew: over(crew) ? null : crew, nearby: over(nearby) ? null : nearby }); run(); announce('live', get().trip); }
}, 15000);
onHint((topic) => { if (topic === 'all' || topic === 'trip' || topic === 'removed') readShares(); });
beforeSignOut(async () => { if (sharing()) await stopSharing().catch(() => {}); useLocation.setState({ trip: null, crew: null, nearby: null, here: null }); viewers.clear(); run(); });
