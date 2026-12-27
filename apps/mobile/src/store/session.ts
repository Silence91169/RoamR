import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { rpc, rows } from '@/lib/api';
import { clearData, peek, put, setAccount } from '@/lib/data';
import { announce, listen, onHint, stopListening } from '@/lib/live';
import { closeOutbox, openOutbox } from '@/lib/outbox';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';

type Session = {
  state: 'loading' | 'out' | 'in';
  me: string;
  /** Undefined until it has been read once. */
  profile: Profile | undefined;
  /** Where to go after signing in, so an invite link survives it. */
  next: string | null;
};
export const useSession = create<Session>(() => ({ state: 'loading', me: '', profile: undefined, next: null }));
export const useMe = () => useSession((s) => s.me);

const NEXT = 'roamr.next';
const ACCOUNT = 'roamr.account';
export async function setNext(next: string | null) {
  useSession.setState({ next });
  await (next ? AsyncStorage.setItem(NEXT, next) : AsyncStorage.removeItem(NEXT)).catch(() => {});
}
export function takeNext() {
  const { next } = useSession.getState();
  if (next) setNext(null);
  return next;
}

/** Things to stop before an account goes away, such as a call or location sharing. */
const leaving = new Set<() => Promise<unknown> | void>();
export const beforeSignOut = (fn: () => Promise<unknown> | void) => void leaving.add(fn);

export async function loadProfile() {
  const { me } = useSession.getState();
  const profile = await rows<Profile | null>(supabase.from('profiles').select('id, display_name, bio, home_area, modes').eq('id', me).maybeSingle());
  if (profile && useSession.getState().me === me) { put('profile', profile); useSession.setState({ profile }); }
}

async function enter(id: string) {
  const { me, state } = useSession.getState();
  if (me === id && state === 'in') return;
  // A different account on this device never sees the last one's data.
  const last = await AsyncStorage.getItem(ACCOUNT).catch(() => null);
  if (last && last !== id) await clearData();
  setAccount(id);
  await AsyncStorage.setItem(ACCOUNT, id).catch(() => {});
  const saved = await AsyncStorage.getItem(`roamr.data.${id}.profile`).catch(() => null);
  useSession.setState({ state: 'in', me: id, profile: saved ? JSON.parse(saved).value : peek<Profile>('profile') });
  openOutbox(id);
  listen(id);
  loadProfile().catch(() => {});
}

async function exit() {
  if (useSession.getState().state === 'out') return;
  useSession.setState({ state: 'out', me: '', profile: undefined });
  closeOutbox();
  await Promise.all([stopListening(), clearData(), AsyncStorage.removeItem(ACCOUNT)]).catch(() => {});
}

export async function startSession() {
  useSession.setState({ next: await AsyncStorage.getItem(NEXT).catch(() => null) });
  supabase.auth.onAuthStateChange((event, session) => {
    // Supabase holds a lock while this runs, so the work happens after it.
    setTimeout(async () => {
      if (session?.user) {
        await enter(session.user.id);
        if (event === 'TOKEN_REFRESHED') announce('all');
      } else if (event === 'SIGNED_OUT') await exit();
      else if (event === 'INITIAL_SESSION') {
        // Offline with an old session: it cannot be renewed yet, but this is still their phone.
        const last = await AsyncStorage.getItem(ACCOUNT).catch(() => null);
        const { error } = await supabase.auth.getSession();
        if (last && error?.name === 'AuthRetryableFetchError') await enter(last);
        else await exit();
      }
    });
  });
}
onHint((topic) => { if (topic === 'all' && useSession.getState().state === 'in') loadProfile().catch(() => {}); });

export async function signOut() {
  await Promise.allSettled([...leaving].map((fn) => fn()));
  await supabase.auth.signOut({ scope: 'local' });
  await exit();
}

export async function deleteAccount() {
  await rpc('delete_my_account');
  await signOut();
}
