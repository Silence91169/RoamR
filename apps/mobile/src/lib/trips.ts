import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { ApiError, isOffline, rows, rpc } from './api';
import { drop } from './data';
import { newId } from './id';
import { announce } from './live';
import { discard, send, useOutbox } from './outbox';
import { supabase } from './supabase';
import type { Trip } from './types';

export type TripForm = Pick<Trip, 'id' | 'title' | 'visibility' | 'mode' | 'origin' | 'destination' | 'meetup' | 'meetup_note' | 'stops' | 'departs_local' | 'timezone' | 'plan_note' | 'route'>;
export const formOf = (t: TripForm): TripForm => ({
  id: t.id, title: t.title, visibility: t.visibility, mode: t.mode, origin: t.origin, destination: t.destination, meetup: t.meetup, meetup_note: t.meetup_note,
  stops: t.stops, departs_local: t.departs_local?.slice(0, 16) ?? null, timezone: t.timezone, plan_note: t.plan_note, route: t.route,
});

/** Saves now, or keeps the change on the device until it can. A refusal is thrown and the edit stays with the form. */
export async function saveTrip(form: TripForm, version: number): Promise<'saved' | 'waiting'> {
  const key = `trip:${form.id}`;
  await send({ id: key, fn: 'save_trip', args: { trip: form, mutation: newId(), base_version: version || null } });
  const item = useOutbox.getState().items.find((i) => i.id === key);
  if (item?.failed) { discard(key); throw new ApiError(item.failed); }
  announce('trip', form.id);
  return item ? 'waiting' : 'saved';
}
export const versionOf = async (id: string) => (await rows<{ version: number } | null>(supabase.from('trips').select('version').eq('id', id).maybeSingle()))?.version ?? 0;

/** Runs a change on the server and shows its result everywhere the trip appears. */
export async function change(fn: string, args: object, trip: string) {
  await rpc(fn, args);
  announce('trip', trip);
}
export async function removeDraft(id: string) {
  discard(`trip:${id}`);
  try { await rpc('cancel_trip', { trip: id }); } catch (e) {
    // It may never have reached the server.
    if (!(e instanceof ApiError && e.code === 'not_found')) throw e;
  }
  drop(`trip:${id}`);
  announce('trip', id);
}

/** Lets the person pick a photo, makes it smaller and drops its hidden data, such as where it was taken. */
export async function addCover(trip: string) {
  const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 1 });
  if (pick.canceled) return false;
  const { uri, width } = pick.assets[0];
  const edit = ImageManipulator.manipulate(uri);
  if (width > 1600) edit.resize({ width: 1600 });
  const small = await (await edit.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  const path = `${trip}/${newId()}.jpg`;
  const body = await (await fetch(small.uri)).arrayBuffer();
  const { error } = await supabase.storage.from('trip-covers').upload(path, body, { contentType: 'image/jpeg' });
  if (error) throw new ApiError(isOffline(error) || /fetch|network/i.test(error.message) ? 'offline' : 'unknown');
  await change('set_cover', { trip, path }, trip);
  return true;
}
