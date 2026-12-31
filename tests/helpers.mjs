import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export const URL_ = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(URL_).hostname)) throw new Error('These tests create accounts. Run them against a local stack only.');
// The fixed keys every local Supabase stack uses.
export const PUBLISHABLE = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
const SECRET = 'sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz';
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin = createClient(URL_, SECRET, opts);
export const anon = createClient(URL_, PUBLISHABLE, opts);
export const id = randomUUID;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A signed-in test account with its own client. */
export async function person(name) {
  const email = `${name.toLowerCase().replace(/\W/g, "").slice(0, 20)}-${id().slice(0, 8)}@test.roamr`;
  const password = id();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const db = createClient(URL_, PUBLISHABLE, opts);
  const { error: e2, data: s } = await db.auth.signInWithPassword({ email, password });
  if (e2) throw e2;
  const call = async (fn, args) => {
    const { data, error } = await db.rpc(fn, args);
    if (error) throw Object.assign(new Error(error.message), { code: error.code });
    return data;
  };
  await call('save_profile', { name, about: '', area: '', travel_modes: ['moto'] });
  return { id: data.user.id, name, email, password, db, call, session: s.session };
}

export const places = {
  dadar: { label: '14 Private Lane, Dadar', area: 'Mumbai', lat: 19.0178, lng: 72.8478 },
  lonavala: { label: 'Lonavala, Maharashtra', area: 'Lonavala', lat: 18.7546, lng: 73.4062 },
  panvel: { id: 's1', label: 'Panvel', area: 'Panvel', lat: 18.9894, lng: 73.1175 },
  khopoli: { id: 's2', label: 'Khopoli', area: 'Khopoli', lat: 18.7877, lng: 73.3438 },
};
const line = Array.from({ length: 50 }, (_, i) => [72.8478 + (0.5584 * i) / 49, 19.0178 - (0.2632 * i) / 49]);

export function tripBody(more = {}) {
  const d = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
  return {
    id: id(), title: 'Lonavala by sunrise', visibility: 'invite_only', mode: 'moto', origin: places.dadar, destination: places.lonavala,
    meetup: { label: 'Secret tea stall', area: 'Mumbai', lat: 19.0179, lng: 72.8479 }, stops: [places.panvel, places.khopoli],
    departs_local: `${d}T06:30`, timezone: 'Asia/Kolkata', route: { line, distance_m: 83000, duration_s: 6300, provider: 'test' }, ...more,
  };
}

export async function trip(owner, more, upTo = 'upcoming') {
  const t = await owner.call('save_trip', { trip: tripBody(more), mutation: id() });
  if (upTo !== 'draft') await owner.call('publish_trip', { trip: t.id });
  if (upTo === 'active') await owner.call('start_trip', { trip: t.id });
  return t;
}
export async function join(owner, tripId, ...people) {
  const { token } = await owner.call('create_invite', { trip: tripId });
  for (const p of people) {
    const joined = await p.call('accept_invite', { token });
    if (joined === null) await owner.call('answer_request', { trip: tripId, who: p.id, approve: true });
  }
  return token;
}
export async function connect(a, b) {
  const t = await trip(a);
  await join(a, t.id, b);
  await a.call('request_connection', { other: b.id });
  await b.call('respond_to_connection', { other: a.id, accept: true });
}
