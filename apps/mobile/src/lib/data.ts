import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, isOffline } from './api';
import { onHint, type Topic } from './live';

/**
 * Reads that survive going offline. The last good answer is kept per account on the device,
 * shown at once, and replaced when the server answers. Losing access deletes it.
 */
type Entry = { value: unknown; at: number };
const memory = new Map<string, Entry>();
const watchers = new Map<string, Set<() => void>>();
let account = '';

const diskKey = (key: string) => `roamr.data.${account}.${key}`;
export const setAccount = (id: string) => { account = id; memory.clear(); };

/** Removes everything stored for an account, or for whoever is signed in. */
export async function clearData() {
  memory.clear();
  const keys = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith('roamr.data.') || k.startsWith('roamr.outbox.')));
  account = '';
}

const tell = (key: string) => watchers.get(key)?.forEach((w) => w());
export function put(key: string, value: unknown) {
  memory.set(key, { value, at: Date.now() });
  tell(key);
  AsyncStorage.setItem(diskKey(key), JSON.stringify(memory.get(key))).catch(() => {});
}
export const peek = <T,>(key: string) => memory.get(key)?.value as T | undefined;
/** Reads a kept value, from memory or from the device. */
export async function recall<T>(key: string) {
  if (memory.has(key)) return memory.get(key)!.value as T;
  const raw = await AsyncStorage.getItem(diskKey(key)).catch(() => null);
  return raw ? (JSON.parse(raw).value as T) : null;
}
export function drop(key: string) {
  memory.delete(key);
  tell(key);
  AsyncStorage.removeItem(diskKey(key)).catch(() => {});
}
/** When a trip is no longer yours, nothing about it stays on the device. */
export function dropTrip(id: string) {
  for (const key of [`trip:${id}`, `members:${id}`, `live:${id}`]) drop(key);
}

type Options = { topics?: Topic[]; /** Only hints about this id. */ id?: string; enabled?: boolean; /** Do not write to the device. */ volatile?: boolean };

export function useData<T>(key: string, read: () => Promise<T>, { topics = [], id, enabled = true, volatile: temporary }: Options = {}) {
  const [, redraw] = useState(0);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const latest = useRef(read);
  latest.current = read;
  const turn = useRef(0);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const mine = ++turn.current;
    const owner = account;
    setBusy(true);
    try {
      const value = await latest.current();
      // Signed out, or a newer read is already on its way.
      if (owner !== account || mine !== turn.current) return;
      setError(null);
      if (temporary) { memory.set(key, { value, at: Date.now() }); tell(key); } else put(key, value);
    } catch (e) {
      if (owner !== account || mine !== turn.current) return;
      const err = e instanceof ApiError ? e : new ApiError('unknown');
      setError(err);
      if (err.code === 'not_found') drop(key);
    } finally {
      if (mine === turn.current) setBusy(false);
    }
  }, [key, enabled, temporary]);

  useEffect(() => {
    if (!enabled) return;
    const set = watchers.get(key) ?? new Set();
    watchers.set(key, set);
    const draw = () => redraw((n) => n + 1);
    set.add(draw);
    let live = true;
    if (!memory.has(key) && !temporary) {
      const from = diskKey(key);
      AsyncStorage.getItem(from).then((raw) => {
        if (!live || !raw || memory.has(key) || from !== diskKey(key)) return;
        memory.set(key, JSON.parse(raw));
        draw();
      }).catch(() => {});
    }
    refresh();
    return () => { live = false; set.delete(draw); };
  }, [key, enabled, refresh, temporary]);

  const watched = topics.join();
  useEffect(() => onHint((topic, about) => {
    if (topic === 'all' || (watched.split(',').includes(topic) && (!id || !about || about === id))) refresh();
  }), [watched, id, refresh]);

  const entry = memory.get(key);
  return {
    data: entry?.value as T | undefined,
    /** When the shown data was read from the server. */
    at: entry?.at,
    error, busy, refresh,
    loading: !entry && !error,
    /** Showing saved data because the server could not be reached. */
    saved: !!entry && isOffline(error),
  };
}
