import { AppState } from 'react-native';
import { supabase } from './supabase';

/**
 * One private channel per person. It carries hints ("chat X changed"), and screens then
 * read the data again through the normal access checks.
 */
export type Topic = 'trip' | 'live' | 'chat' | 'chats' | 'call' | 'connections' | 'notifications' | 'removed';
type Listener = (topic: Topic | 'all', id: string | null) => void;
const listeners = new Set<Listener>();

export const onHint = (fn: Listener) => { listeners.add(fn); return () => void listeners.delete(fn); };
export const announce = (topic: Topic | 'all', id: string | null = null) => listeners.forEach((l) => l(topic, id));

let channel: ReturnType<typeof supabase.channel> | null = null;
export async function listen(userId: string) {
  await stopListening();
  await supabase.realtime.setAuth();
  let joined = false;
  channel = supabase
    .channel(`user:${userId}`, { config: { private: true } })
    .on('broadcast', { event: 'hint' }, ({ payload }) => announce(payload.t, payload.id))
    .subscribe((status) => {
      if (status !== 'SUBSCRIBED') return;
      // Hints sent while the connection was down are gone, so read everything again.
      if (joined) announce('all');
      joined = true;
    });
}
export async function stopListening() {
  if (channel) await supabase.removeChannel(channel);
  channel = null;
}
AppState.addEventListener('change', (s) => { if (s === 'active') announce('all'); });
