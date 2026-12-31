import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { ApiError, isOffline, rpc } from './api';
import { onHint } from './live';

/**
 * Changes made while offline. Each carries ids chosen on the device, and the server treats a
 * repeat of the same id as the same change, so sending again is always safe.
 */
export type Item = { id: string; fn: string; args: Record<string, unknown>; at: number; /** Set when the server refused it. */ failed?: string };
type State = { owner: string; items: Item[] };
export const useOutbox = create<State>(() => ({ owner: '', items: [] }));

const save = () => {
  const { owner, items } = useOutbox.getState();
  if (owner) AsyncStorage.setItem(`roamr.outbox.${owner}`, JSON.stringify(items)).catch(() => {});
};
const edit = (change: (items: Item[]) => Item[]) => { useOutbox.setState((s) => ({ items: change(s.items) })); save(); };

export async function openOutbox(owner: string) {
  const raw = await AsyncStorage.getItem(`roamr.outbox.${owner}`).catch(() => null);
  useOutbox.setState({ owner, items: raw ? JSON.parse(raw) : [] });
  flush();
}
export const closeOutbox = () => useOutbox.setState({ owner: '', items: [] });

/** Queues a change and tries it now. A queued change with the same id is replaced. */
export function send(item: Omit<Item, 'at'>) {
  edit((items) => [...items.filter((i) => i.id !== item.id), { ...item, at: Date.now() }]);
  return flush();
}
export const retry = (id: string) => { edit((items) => items.map((i) => (i.id === id ? { ...i, failed: undefined } : i))); return flush(); };
export const discard = (id: string) => edit((items) => items.filter((i) => i.id !== id));

const done = new Set<(item: Item, result: unknown) => void>();
export const onSent = (fn: (item: Item, result: unknown) => void) => { done.add(fn); return () => void done.delete(fn); };

let running: Promise<void> | null = null;
let requested = false;

export function flush() {
  if (running) {
    // A reconnect can arrive before the failed offline request finishes.
    requested = true;
    return running;
  }
  running = drain().finally(() => {
    running = null;
    if (requested) void flush();
  });
  return running;
}

async function drain() {
  do {
    requested = false;
    await run();
  } while (requested);
}

async function run() {
  // In order, one at a time, so messages arrive in the order they were written.
  for (;;) {
    const { owner, items } = useOutbox.getState();
    const next = items.find((i) => !i.failed);
    if (!next || !owner) return;
    try {
      const result = await rpc(next.fn, next.args);
      if (useOutbox.getState().owner !== owner) return;
      edit((all) => all.filter((i) => i.id !== next.id || i.at !== next.at));
      done.forEach((fn) => fn(next, result));
    } catch (e) {
      if (isOffline(e)) return;
      if (useOutbox.getState().owner !== owner) return;
      edit((all) => all.map((i) => (i.id === next.id && i.at === next.at ? { ...i, failed: e instanceof ApiError ? e.code : 'unknown' } : i)));
    }
  }
}
onHint((topic) => { if (topic === 'all') flush(); });
setInterval(() => { if (useOutbox.getState().items.some((i) => !i.failed)) flush(); }, 15000);
