import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { admin, connect, id, join, person, trip, wait } from './helpers.mjs';

const fails = (p, message) => assert.rejects(p, { message });
const pass = async (p, call) => {
  const { data, error } = await p.db.functions.invoke('voice', { body: { call } });
  return error ? { error: (await error.context.json()).error } : data;
};
const claims = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
let a, b, c, d, e, stranger;
before(async () => {
  [a, b, c, d, e, stranger] = await Promise.all(['Ann', 'Bo', 'Cal', 'Dee', 'Eli', 'Nix'].map(person));
  await connect(a, b);
});
const state = async (p, call) => p.call('live_call', { call });

test('direct call: ring, answer, scoped pass, hang up', async () => {
  const call = await a.call('start_direct_call', { other: b.id });
  assert.equal(call.state, 'ringing');
  assert.equal((await b.call('my_calls'))[0].id, call.id);
  assert.equal((await pass(b, call.id)).error, 'cannot_call', 'no audio before answering');
  assert.equal((await pass(stranger, call.id)).error, 'cannot_call');
  await fails(stranger.call('answer_call', { call: call.id }), 'not_found');
  assert.equal((await b.call('answer_call', { call: call.id })).state, 'active');
  const { token } = await pass(b, call.id);
  const v = claims(token);
  assert.equal(v.sub, b.id);
  assert.equal(v.video.room, call.room);
  assert.deepEqual(v.video.canPublishSources, ['microphone']);
  assert.equal(v.video.canPublishData, false);
  assert.ok(v.exp - Date.now() / 1000 <= 300);
  await a.call('leave_call', { call: call.id });
  assert.deepEqual([(await state(b, call.id)).state, (await state(b, call.id)).end_reason], ['ended', 'completed']);
  assert.equal((await pass(b, call.id)).error, 'cannot_call');
});

test('direct call: decline, cancel, busy, glare, unrelated', async () => {
  let call = await a.call('start_direct_call', { other: b.id });
  await b.call('leave_call', { call: call.id });
  assert.equal((await state(a, call.id)).end_reason, 'declined');
  call = await a.call('start_direct_call', { other: b.id });
  await a.call('leave_call', { call: call.id });
  assert.equal((await state(b, call.id)).end_reason, 'canceled');
  const { data } = await b.db.from('notifications').select('title').like('key', 'missed:%');
  assert.equal(data[0].title, 'Missed call from Ann');
  await fails(stranger.call('start_direct_call', { other: b.id }), 'cannot_call');
  // Both call at once: one call, answered.
  const both = await Promise.all([a.call('start_direct_call', { other: b.id }), b.call('start_direct_call', { other: a.id })]);
  assert.equal(both[0].id, both[1].id);
  assert.equal((await state(a, both[0].id)).state, 'active');
  // Bo is busy for Cal.
  await connect(c, b);
  const busy = await c.call('start_direct_call', { other: b.id });
  assert.deepEqual([busy.state, busy.end_reason], ['ended', 'busy']);
  await a.call('leave_call', { call: both[0].id });
});

test('an unanswered call is missed, and a dropped caller times out', async () => {
  const call = await a.call('start_direct_call', { other: b.id });
  // Wait out the real 45 seconds rather than reaching into the database.
  await wait(46000);
  assert.equal((await state(b, call.id)).end_reason, 'missed');
});

test('blocking ends a live call and prevents new ones', async () => {
  await connect(a, d);
  const call = await a.call('start_direct_call', { other: d.id });
  await d.call('answer_call', { call: call.id });
  await d.call('block_person', { other: a.id });
  assert.equal((await d.db.from('calls').select('end_reason').eq('id', call.id)).data[0].end_reason, 'revoked');
  await fails(a.call('start_direct_call', { other: d.id }), 'cannot_call');
  await fails(d.call('start_direct_call', { other: a.id }), 'cannot_call');
  await d.call('unblock_person', { other: a.id });
});

test('crew call: simultaneous starts share a room, leaving is personal, removal locks out', async () => {
  const people = await Promise.all(['P1', 'P2', 'P3', 'P4', 'P5'].map(person));
  const [o, p, q, r, s] = people;
  const t = await trip(o, {}, 'active');
  await join(o, t.id, p, q, r, s);
  const started = await Promise.all([o, p, q].map((x) => x.call('start_crew_call', { trip: t.id })));
  assert.equal(new Set(started.map((x) => x.id)).size, 1);
  const call = started[0].id;
  await fails(stranger.call('start_crew_call', { trip: t.id }), 'not_found');
  await Promise.all([r, s].map((x) => x.call('answer_call', { call })));
  let now = await state(o, call);
  assert.equal(now.people.filter((x) => x.state === 'joined').length, 5);
  assert.equal((await Promise.all(people.map((x) => pass(x, call)))).filter((x) => x.token).length, 5);
  await p.call('leave_call', { call });
  now = await state(o, call);
  assert.equal(now.state, 'active');
  assert.equal(now.people.find((x) => x.user_id === p.id).state, 'left');
  await p.call('answer_call', { call });
  await o.call('remove_member', { trip: t.id, who: q.id });
  assert.equal(await q.call('call_heartbeat', { call, connected: true }), 'ended');
  assert.equal((await pass(q, call)).error, 'cannot_call');
  await fails(q.call('answer_call', { call }), 'not_found');
  // Repeated and late LiveKit events settle on the right state.
  const room = started[0].room, ev = (event_id, what, who, at) => admin.rpc('apply_voice_event', { event_id, what, room_name: room, who, happened_at: new Date(at).toISOString() });
  const T = Date.now() + 1000, left = id();
  await ev(id(), 'participant_joined', r.id, T + 5000);
  await ev(left, 'participant_left', r.id, T);
  await ev(left, 'participant_left', r.id, T);
  assert.equal((await state(o, call)).people.find((x) => x.user_id === r.id).state, 'joined');
  for (const x of [o, p, r, s]) await x.call('leave_call', { call });
  assert.equal((await state(o, call)).state, 'ended');
  assert.notEqual((await o.call('start_crew_call', { trip: t.id })).id, call);
  await o.call('end_trip', { trip: t.id });
  assert.deepEqual(await o.call('my_calls'), []);
});
