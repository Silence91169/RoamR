import { ConnectionState, DisconnectReason, Room, RoomEvent, Track, type RemoteTrack } from 'livekit-client';
import { create } from 'zustand';
import { ApiError, edge, explain, isOffline, rpc } from '../api';
import { announce, onHint } from '../live';
import type { CallInfo } from '../types';
import { beforeSignOut, useSession } from '@/store/session';
import { askForMic, closeAudio, openAudio, outputs, pickOutput, play, unplay, type Output } from './audio';

/**
 * The call the person is in, kept above every screen so moving around the app never drops it.
 * The database says who is in the call. LiveKit carries the sound. This joins the two up.
 */
export type Phase = 'calling' | 'connecting' | 'connected' | 'reconnecting' | 'ended';
type State = {
  call: CallInfo | null;
  phase: Phase;
  /** A direct call ringing here. */
  incoming: CallInfo | null;
  muted: boolean;
  /** Why the others cannot hear this person, if they cannot. */
  mic: 'on' | 'denied' | 'none';
  speaking: string[];
  /** Muted microphones, by person. */
  quiet: string[];
  outputs: Output[];
  output: string;
  since: number | null;
  note: string;
};
const idle: State = { call: null, phase: 'ended', incoming: null, muted: false, mic: 'on', speaking: [], quiet: [], outputs: [], output: '', since: null, note: '' };
export const useCall = create<State>(() => idle);
const get = useCall.getState;
const set = useCall.setState;

const BEAT = 10000;
/** How long to keep trying to get back in, matching the server's grace period. */
const GRACE = 60000;

let room: Room | null = null;
let beat: ReturnType<typeof setInterval> | undefined;
/** Changes whenever a call begins or ends, so late replies about an old call are dropped. */
let turn = 0;

const inCall = () => !!get().call && get().phase !== 'ended';

async function setUp(call: { id: string }, phase: Phase) {
  const mine = ++turn;
  set({ ...idle, call: await rpc<CallInfo>('live_call', { call: call.id }), phase, mic: get().mic });
  clearInterval(beat);
  beat = setInterval(pulse, BEAT);
  return mine;
}

/** Tells the server this person is still here, and learns whether they still should be. */
async function pulse() {
  const { call, phase } = get();
  if (!call || phase === 'ended') return;
  const mine = turn;
  try {
    const standing = await rpc<string>('call_heartbeat', { call: call.id, connected: phase === 'connected' || phase === 'calling' });
    if (mine === turn && !['joined', 'reconnecting', 'invited'].includes(standing)) await refresh();
  } catch { /* The next beat tries again. */ }
}

/** Reads the call again and follows whatever happened to it. */
async function refresh() {
  const { call, phase } = get();
  if (!call || phase === 'ended') return;
  const mine = turn;
  let now: CallInfo;
  try { now = await rpc<CallInfo>('live_call', { call: call.id }); } catch (e) {
    if (mine === turn && !isOffline(e)) await finish('You no longer have access to this call.');
    return;
  }
  if (mine !== turn) return;
  set({ call: now });
  const me = now.people.find((p) => p.user_id === useSession.getState().me);
  if (now.state === 'ended') await finish(endNote(now));
  else if (me && ['left', 'removed'].includes(me.state)) await finish('You left the call.');
  else if (get().phase === 'calling' && now.state === 'active') await join();
}

function endNote(c: CallInfo) {
  const mine = c.started_by === useSession.getState().me;
  switch (c.end_reason) {
    case 'busy': return `${c.title} is on another call.`;
    case 'missed': return mine ? `${c.title} did not answer.` : 'You missed this call.';
    case 'declined': return mine ? `${c.title} declined.` : 'You declined.';
    case 'canceled': return 'Call canceled.';
    case 'revoked': return 'This call is no longer available.';
    default: return 'Call ended.';
  }
}

async function finish(note: string) {
  turn++;
  clearInterval(beat);
  const old = room;
  room = null;
  set({ phase: 'ended', note, speaking: [], since: null });
  await old?.disconnect().catch(() => {});
  await closeAudio().catch(() => {});
  announce('call');
}
export const dismiss = () => { if (get().phase === 'ended') set({ ...idle, incoming: get().incoming }); };

const readQuiet = (r: Room) => set({ quiet: [...r.remoteParticipants.values()].filter((p) => !p.isMicrophoneEnabled).map((p) => p.identity) });

async function connect() {
  const { call, muted, mic } = get();
  const mine = turn;
  const pass = await edge<{ url: string; token: string }>('voice', { call: call!.id });
  if (mine !== turn) return;
  const r = new Room({ audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, disconnectOnPageLeave: true });
  let quietRetry: ReturnType<typeof setTimeout> | undefined;
  const dropped = () => { if (room === r && r.state !== ConnectionState.Connected) { set({ phase: 'reconnecting', speaking: [] }); pulse(); } };
  r.on(RoomEvent.TrackSubscribed, (t) => { if (t.kind === Track.Kind.Audio) play(t as RemoteTrack); })
    .on(RoomEvent.TrackUnsubscribed, (t) => unplay(t as RemoteTrack))
    .on(RoomEvent.ActiveSpeakersChanged, (all) => set({ speaking: all.map((p) => p.identity) }))
    .on(RoomEvent.MediaDevicesChanged, readOutputs)
    // LiveKit retries quietly at first. Blips are not worth mentioning, but do not let someone talk to nobody.
    .on(RoomEvent.SignalReconnecting, () => { clearTimeout(quietRetry); quietRetry = setTimeout(dropped, 2000); })
    .on(RoomEvent.Reconnecting, dropped)
    .on(RoomEvent.Reconnected, () => { clearTimeout(quietRetry); if (room === r) { set({ phase: 'connected' }); pulse(); } })
    .on(RoomEvent.Disconnected, (why) => { if (room === r) lost(why); });
  for (const e of [RoomEvent.TrackMuted, RoomEvent.TrackUnmuted, RoomEvent.TrackPublished, RoomEvent.TrackUnpublished, RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected] as const) r.on(e, () => readQuiet(r));
  await r.connect(pass.url, pass.token);
  if (mine !== turn) { await r.disconnect(); return; }
  room = r;
  // The sound still works if this is refused; people just have to tap something first.
  await r.startAudio().catch(() => {});
  if (mic === 'on') {
    try {
      await r.localParticipant.setMicrophoneEnabled(true);
      if (muted) await r.localParticipant.setMicrophoneEnabled(false);
    } catch { set({ mic: 'denied' }); }
  }
  set({ phase: 'connected', since: get().since ?? Date.now(), note: '' });
  readQuiet(r);
  readOutputs();
  pulse();
}

async function join() {
  const mine = turn;
  set({ phase: 'connecting' });
  try {
    await openAudio();
    await connect();
  } catch (e) {
    if (mine !== turn) return;
    const call = get().call!;
    // Without sound there is no call, so do not leave the others waiting on this person.
    rpc('leave_call', { call: call.id }).catch(() => {});
    await finish(e instanceof ApiError ? explain(e) : 'The call could not connect. Check your connection and try again.');
  }
}

/** The connection dropped for good. Comes back in with a new pass while the server keeps the seat. */
async function lost(why?: DisconnectReason) {
  const mine = turn;
  room = null;
  if (why === DisconnectReason.DUPLICATE_IDENTITY) return finish('You joined this call on another device.');
  set({ phase: 'reconnecting', speaking: [] });
  const until = Date.now() + GRACE;
  for (let wait = 500; mine === turn && Date.now() < until; wait = Math.min(wait * 2, 6000)) {
    await refresh();
    if (mine !== turn) return;
    try { return await connect(); } catch (e) {
      if (mine !== turn) return;
      if (e instanceof ApiError && e.code === 'cannot_call') return finish('You no longer have access to this call.');
    }
    await new Promise((r) => setTimeout(r, wait));
  }
  if (mine === turn) await finish('The call was lost. Join again when you have a better connection.');
}

/** Asks for the microphone. Direct calls need it; in a crew call you may listen without. */
async function ready(needed: boolean) {
  if (inCall()) throw new ApiError('already_in_call');
  const mic = await askForMic();
  set({ mic: mic === 'granted' ? 'on' : mic });
  return mic === 'granted' || !needed;
}

/** Each returns false when the microphone is off limits, so the screen can explain. */
export async function callPerson(id: string) {
  if (!(await ready(true))) return false;
  const c = await rpc<{ id: string; state: string }>('start_direct_call', { other: id });
  const mine = await setUp(c, 'calling');
  if (c.state === 'ended') { if (mine === turn) await finish(endNote(get().call!)); } else if (c.state === 'active') join();
  return true;
}
export async function callCrew(trip: string, listenOnly = false) {
  if (!(await ready(!listenOnly))) return false;
  await setUp(await rpc<{ id: string }>('start_crew_call', { trip }), 'connecting');
  // Not waited for, so the call screen opens at once and shows how it is going.
  join();
  return true;
}
export async function answer(id: string, listenOnly = false) {
  if (!(await ready(!listenOnly))) return false;
  const c = await rpc<{ id: string; state: string }>('answer_call', { call: id });
  set({ incoming: null });
  await setUp(c, 'connecting');
  if (c.state === 'ended') await finish(endNote(get().call!)); else join();
  return true;
}
export async function decline(id: string) {
  set({ incoming: null });
  await rpc('leave_call', { call: id });
}
export async function hangUp() {
  const { call, phase } = get();
  if (!call || phase === 'ended') return;
  await finish(phase === 'calling' ? 'Call canceled.' : call.kind === 'crew' ? 'You left the call.' : 'Call ended.');
  // If this does not get through, the missing heartbeat ends it on the server.
  await rpc('leave_call', { call: call.id }).catch(() => {});
  announce('call');
}
export async function setMuted(muted: boolean) {
  set({ muted });
  await room?.localParticipant.setMicrophoneEnabled(!muted).catch(() => set({ mic: 'denied' }));
}
/** For someone who joined to listen and has since allowed the microphone. */
export async function turnMicOn() {
  const mic = await askForMic();
  set({ mic: mic === 'granted' ? 'on' : mic });
  if (mic === 'granted') await setMuted(false);
  return mic === 'granted';
}
async function readOutputs() {
  const list = await outputs().catch(() => []);
  // The chosen headset went away; the device has already moved the sound somewhere else.
  set((s) => ({ outputs: list, output: list.some((o) => o.id === s.output) ? s.output : '' }));
}
export async function choose(id: string) { await pickOutput(id); set({ output: id }); }

/** Ringing for this person, and changes to the call they are in. */
async function checkIncoming() {
  const { me, state } = useSession.getState();
  if (state !== 'in') return;
  const calls = await rpc<CallInfo[]>('my_calls').catch(() => null);
  if (!calls) return;
  const ring = calls.find((c) => c.kind === 'direct' && c.state === 'ringing' && c.people.some((p) => p.user_id === me && p.state === 'invited'));
  if (ring?.id !== get().incoming?.id) set({ incoming: ring ?? null });
}
onHint((topic, id) => {
  if (topic === 'call' || topic === 'all') {
    checkIncoming();
    if (topic === 'all' || !id || id === get().call?.id) refresh();
  }
  // Removed from the trip, blocked, or the trip ended.
  if (topic === 'removed' || topic === 'connections') refresh();
});
// A ring can also stop because its hint was missed, so look again while one is showing.
setInterval(() => { if (get().incoming || get().phase === 'calling') { checkIncoming(); refresh(); } }, 5000);
beforeSignOut(hangUp);
export const roomState = () => room?.state ?? ConnectionState.Disconnected;
