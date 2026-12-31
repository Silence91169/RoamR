import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { admin, anon, connect, id, join, person, places, trip, tripBody, wait } from './helpers.mjs';

let asha, ben, cy, dev;
before(async () => { [asha, ben, cy, dev] = await Promise.all(['Asha', 'Ben', 'Cy', 'Dev'].map(person)); });
const fails = (p, message) => assert.rejects(p, { message });

test('discoverable invite links request approval without revealing the trip', async () => {
  const t = await trip(asha, { visibility: 'discoverable' });
  const invite = await asha.call('create_invite', { trip: t.id, uses_allowed: 1 });
  const preview = await ben.call('peek_invite', { token: invite.token });
  assert.equal(preview.approval_required, true);
  assert.equal(preview.trip_id, null);
  assert.equal(JSON.stringify(preview).includes('Secret tea stall'), false);
  assert.equal(await ben.call('accept_invite', { token: invite.token }), null);
  assert.equal(await ben.call('accept_invite', { token: invite.token }), null);
  assert.equal((await ben.call('peek_invite', { token: invite.token })).my_state, 'requested');
  const { data: hidden } = await ben.db.from('trips').select('meetup').eq('id', t.id);
  assert.deepEqual(hidden, []);
  await asha.call('answer_request', { trip: t.id, who: ben.id, approve: true });
  assert.equal(await ben.call('accept_invite', { token: invite.token }), t.id);
  const { data: visible } = await ben.db.from('trips').select('meetup').eq('id', t.id);
  assert.equal(visible[0].meetup.label, 'Secret tea stall');
});

test('crew spending preserves the full amount and checks membership and ownership', async () => {
  const t = await trip(asha);
  await join(asha, t.id, ben, cy);
  await asha.call('set_trip_budget', { trip: t.id, budget: 50000 });
  await fails(ben.call('set_trip_budget', { trip: t.id, budget: 1 }), 'not_found');
  const item = { trip: t.id, expense: id(), title: 'Fuel', amount: 10001, split_crew: true };
  await ben.call('add_trip_expense', item);
  await ben.call('add_trip_expense', item);
  await fails(dev.call('add_trip_expense', { ...item, expense: id() }), 'not_found');
  await fails(dev.call('trip_spending', { trip: t.id }), 'not_found');
  await fails(asha.call('remove_trip_expense', { trip: t.id, expense: item.expense }), 'not_found');
  const spending = await asha.call('trip_spending', { trip: t.id });
  assert.equal(spending.budget, 50000);
  assert.equal(spending.total, 10001);
  assert.equal(spending.expenses.length, 1);
  assert.deepEqual(spending.expenses[0].shares.map((s) => s.paise).sort(), [3333, 3334, 3334]);
  assert.equal(spending.expenses[0].shares.filter((s) => s.mine).length, 1);
  await ben.call('remove_trip_expense', { trip: t.id, expense: item.expense });
  assert.equal((await cy.call('trip_spending', { trip: t.id })).total, 0);
});

test('ordinary members cannot read or review moderation reports', async () => {
  await asha.call('report_person', { other: ben.id, why: 'spam', details: 'Test report' });
  assert.equal(await asha.call('can_moderate'), false);
  await fails(asha.call('open_reports'), 'not_found');
  await fails(asha.call('review_report', { report: id() }), 'not_found');
  const { error } = await anon.rpc('open_reports');
  assert.ok(error);
});

test('a trip with two stops is saved once, reloads, and refuses stale edits', async () => {
  const body = tripBody(), mutation = id();
  const [a] = [await asha.call('save_trip', { trip: body, mutation })];
  const again = await asha.call('save_trip', { trip: body, mutation });
  assert.equal(again.version, a.version);
  const { data } = await asha.db.from('trips').select('*').eq('id', body.id);
  assert.equal(data.length, 1);
  assert.deepEqual(data[0].stops.map((s) => s.label), ['Panvel', 'Khopoli']);
  assert.equal(new Date(data[0].departs_at).toISOString().slice(11, 16), '01:00');
  await asha.call('save_trip', { trip: { ...body, title: 'New' }, mutation: id(), base_version: 1 });
  await fails(asha.call('save_trip', { trip: { ...body, title: 'Stale' }, mutation: id(), base_version: 1 }), 'conflict');
  await fails(ben.call('save_trip', { trip: body, mutation: id(), base_version: 2 }), 'not_found');
});

test('incomplete trips stay drafts, and impossible times are refused', async () => {
  const t = await trip(asha, { destination: null }, 'draft');
  await fails(asha.call('publish_trip', { trip: t.id }), 'destination_required');
  const past = await trip(asha, { departs_local: '2020-01-01T06:00' }, 'draft');
  await fails(asha.call('publish_trip', { trip: past.id }), 'time_in_past');
  await fails(asha.call('save_trip', { trip: tripBody({ departs_local: '2027-03-14T02:30', timezone: 'America/New_York' }), mutation: id() }), 'time_does_not_exist');
  await fails(asha.call('save_trip', { trip: tripBody({ timezone: 'Mars/Base' }), mutation: id() }), 'bad_timezone');
});

test('writes only go through functions, and signed-out callers get nothing', async () => {
  const t = await trip(asha);
  for (const c of [asha.db, ben.db, anon]) {
    const { error } = await c.from('trips').update({ title: 'x' }).eq('id', t.id);
    assert.ok(error);
    assert.ok((await c.from('trip_members').insert({ trip_id: t.id, user_id: ben.id, state: 'approved' })).error);
  }
  for (const table of ['trips', 'profiles', 'messages', 'calls', 'trip_members', 'waitlist']) assert.ok((await anon.from(table).select('*')).error, table);
  assert.ok((await anon.rpc('find_trips')).error);
  for (const fn of ['take_jobs', 'apply_voice_event', 'finish_jobs']) assert.ok((await asha.db.rpc(fn)).error, fn);
  for (const table of ['crew_positions', 'nearby_cells', 'jobs']) assert.ok((await asha.db.schema('private').from(table).select('*')).error, table);
});

test('invite-only trips are not discoverable; approval reveals the meetup', async () => {
  const hidden = await trip(asha);
  const open = await trip(asha, { visibility: 'discoverable' });
  const found = await ben.call('find_trips', { to_area: 'lona' });
  assert.ok(!found.some((f) => f.id === hidden.id));
  const card = found.find((f) => f.id === open.id);
  assert.equal(card.from, 'Mumbai');
  assert.doesNotMatch(JSON.stringify(found), /Private Lane|Secret tea|19\.01|72\.84/);
  assert.equal(await ben.call('trip_card', { trip: hidden.id }), null);
  const read = async () => (await ben.db.from('trips').select('meetup').eq('id', open.id)).data;
  assert.equal(await ben.call('request_to_join', { trip: open.id }), 'requested');
  assert.equal(await ben.call('request_to_join', { trip: open.id }), 'requested');
  assert.deepEqual(await read(), []);
  await fails(ben.call('set_rsvp', { trip: open.id, answer: 'going' }), 'not_found');
  await fails(ben.call('answer_request', { trip: open.id, who: ben.id, approve: true }), 'not_found');
  await fails(ben.call('request_to_join', { trip: hidden.id }), 'not_found');
  assert.equal(await asha.call('answer_request', { trip: open.id, who: ben.id, approve: true }), 'approved');
  assert.equal((await read())[0].meetup.label, 'Secret tea stall');
  await ben.call('set_rsvp', { trip: open.id, answer: 'going' });
  // Withdraw, then decline.
  await cy.call('request_to_join', { trip: open.id });
  await cy.call('withdraw_request', { trip: open.id });
  assert.equal(await asha.call('answer_request', { trip: open.id, who: cy.id, approve: true }), 'withdrawn');
  await cy.call('request_to_join', { trip: open.id });
  await asha.call('answer_request', { trip: open.id, who: cy.id, approve: false });
  await fails(cy.call('request_to_join', { trip: open.id }), 'request_closed');
});

test('invites preview safely, and fail clearly when revoked, expired or unknown', async () => {
  const t = await trip(asha);
  const inv = await asha.call('create_invite', { trip: t.id });
  const { data: peek } = await anon.rpc('peek_invite', { token: inv.token });
  assert.equal(peek.state, 'open');
  assert.doesNotMatch(JSON.stringify(peek), /Private Lane|Secret|lat|06:30/);
  assert.equal(peek.trip_id, null);
  await asha.call('revoke_invite', { invite: inv.id });
  assert.equal((await anon.rpc('peek_invite', { token: inv.token })).data.state, 'revoked');
  await fails(ben.call('accept_invite', { token: inv.token }), 'invite_revoked');
  await fails(ben.call('accept_invite', { token: 'nonsense' }), 'invite_invalid');
  const one = await asha.call('create_invite', { trip: t.id, uses_allowed: 1 });
  await ben.call('accept_invite', { token: one.token });
  await ben.call('accept_invite', { token: one.token });
  await fails(cy.call('accept_invite', { token: one.token }), 'invite_full');
  await fails(ben.call('create_invite', { trip: t.id }), 'not_found');
  // A removed member cannot use another link.
  await asha.call('remove_member', { trip: t.id, who: ben.id });
  const again = await asha.call('create_invite', { trip: t.id });
  await fails(ben.call('accept_invite', { token: again.token }), 'invite_invalid');
  assert.deepEqual((await ben.db.from('trips').select('id').eq('id', t.id)).data, []);
});

test('crew positions: off until shared, precise for the crew, gone on stop, removal and trip end', async () => {
  const t = await trip(asha, {}, 'active');
  await join(asha, t.id, ben, cy);
  const at = { trip: t.id, lat: 18.98765, lng: 73.12345, accuracy: 8, heading: 90, speed: 12, recorded_at: new Date().toISOString() };
  assert.deepEqual(await asha.call('report_position', at), { crew: false, nearby: false });
  const see = async (who) => (await who.call('crew_live', { trip: t.id })).find((m) => m.user_id === asha.id);
  assert.equal((await see(ben)).state, 'hidden');
  assert.equal((await see(ben)).lat, null);
  await asha.call('start_sharing', { trip: t.id, what: 'crew' });
  await asha.call('report_position', at);
  assert.equal((await see(ben)).lat, 18.98765);
  assert.equal((await see(ben)).state, 'live');
  await fails(dev.call('crew_live', { trip: t.id }), 'not_found');
  await asha.call('report_position', { ...at, recorded_at: new Date(Date.now() - 6e5).toISOString(), lat: 1 });
  assert.equal((await see(ben)).lat, 18.98765, 'older fixes never replace newer ones');
  await asha.call('remove_member', { trip: t.id, who: ben.id });
  await fails(see(ben), 'not_found');
  await asha.call('stop_sharing', { trip: t.id });
  assert.equal((await see(cy)).lat, null);
  assert.equal((await see(cy)).state, 'hidden');
  await asha.call('start_sharing', { trip: t.id, what: 'crew' });
  await asha.call('report_position', { ...at, recorded_at: new Date().toISOString() });
  assert.equal((await see(cy)).state, 'live');
  await asha.call('end_trip', { trip: t.id });
  assert.equal((await see(cy)).lat, null);
  assert.deepEqual(await asha.call('report_position', at), { crew: false, nearby: false });
  await fails(asha.call('start_sharing', { trip: t.id, what: 'crew' }), 'not_active');
});

test('stale positions say so', async () => {
  const t = await trip(asha, {}, 'active');
  await join(asha, t.id, ben);
  await asha.call('start_sharing', { trip: t.id, what: 'crew' });
  await asha.call('report_position', { trip: t.id, lat: 19, lng: 73, accuracy: 5, heading: null, speed: null, recorded_at: new Date(Date.now() - 5 * 6e4).toISOString() });
  const row = (await ben.call('crew_live', { trip: t.id })).find((m) => m.user_id === asha.id);
  assert.equal(row.state, 'stale');
});

test('Around Me is opt-in, coarse, explained, and closed to blocked people', async () => {
  const [eve, finn] = await Promise.all([person('Eve'), person('Finn')]);
  const mine = await trip(eve, {}, 'active');
  const other = await trip(finn, {}, 'active');
  const here = (t, lat, lng) => ({ trip: t, lat, lng, accuracy: 5, heading: null, speed: null, recorded_at: new Date().toISOString() });
  await fails(eve.call('around_me', { trip: mine.id }), 'not_sharing');
  await eve.call('start_sharing', { trip: mine.id, what: 'nearby' });
  await eve.call('report_position', here(mine.id, 18.99123, 73.11987));
  assert.deepEqual(await eve.call('around_me', { trip: mine.id }), []);
  await finn.call('start_sharing', { trip: other.id, what: 'nearby' });
  await finn.call('report_position', here(other.id, 19.01234, 73.13579));
  const [seen] = await eve.call('around_me', { trip: mine.id });
  assert.equal(seen.name, 'Finn');
  assert.equal(seen.same_way, true);
  assert.equal(seen.overlap, 100);
  assert.equal(seen.toward, null, 'an invite-only destination is not named');
  assert.doesNotMatch(JSON.stringify(seen), /01234|13579/);
  assert.equal(seen.area.lat.toFixed(2), '19.01');
  // Someone found here can be asked to connect; a stranger cannot.
  assert.equal(await eve.call('request_connection', { other: finn.id }), 'pending');
  await fails(dev.call('request_connection', { other: finn.id }), 'not_found');
  await finn.call('block_person', { other: eve.id });
  assert.deepEqual(await eve.call('around_me', { trip: mine.id }), []);
  await fails(eve.call('request_connection', { other: finn.id }), 'not_found');
  await eve.call('around_me', { trip: mine.id }).catch(() => {});
  await fails(eve.call('around_me', { trip: mine.id }), 'slow_down');
});

test('chat needs a connection or membership, is idempotent, and respects mute and preferences', async () => {
  await connect(asha, ben);
  const chat = await asha.call('open_direct_chat', { other: ben.id });
  await fails(asha.call('open_direct_chat', { other: dev.id }), 'not_connected');
  const m = { message_id: id(), chat, message_kind: 'text', text_body: 'Secret words' };
  const both = await Promise.all([asha.call('send_message', m), asha.call('send_message', m)]);
  assert.equal(both[0].seq, both[1].seq);
  await fails(dev.call('send_message', { ...m, message_id: id() }), 'cannot_send');
  assert.deepEqual((await dev.db.from('messages').select('*').eq('conversation_id', chat)).data, []);
  const mine = async () => (await ben.call('my_chats')).find((c) => c.id === chat);
  assert.equal((await mine()).unread, 1);
  const notes = async () => (await ben.db.from('notifications').select('*').eq('key', `chat:${chat}`)).data;
  assert.equal((await notes()).length, 1);
  assert.doesNotMatch(JSON.stringify(await notes()), /Secret words/);
  await ben.call('mark_read', { chat, up_to: both[0].seq });
  assert.equal((await mine()).unread, 0);
  await ben.call('mute_chat', { chat, mute: true });
  await asha.call('send_message', { ...m, message_id: id() });
  assert.equal((await notes()).filter((n) => !n.read_at).length, 0);
  await ben.call('mute_chat', { chat, mute: false });
  await ben.call('save_notification_prefs', { trips: true, invites: true, messages: false, calls: true });
  await asha.call('send_message', { ...m, message_id: id() });
  assert.equal((await notes()).filter((n) => !n.read_at).length, 0);
  await ben.call('save_notification_prefs', { trips: true, invites: true, messages: true, calls: true });
  // Shared places can be read only by the chat.
  const loc = await asha.call('send_message', { message_id: id(), chat, message_kind: 'location', lat: 19.1, lng: 72.9 });
  assert.equal((await ben.db.from('message_locations').select('lat').eq('message_id', loc.id)).data.length, 1);
  assert.equal((await dev.db.from('message_locations').select('lat').eq('message_id', loc.id)).data.length, 0);
  await ben.call('block_person', { other: asha.id });
  await fails(asha.call('send_message', { ...m, message_id: id() }), 'cannot_send');
  await fails(asha.call('start_direct_call', { other: ben.id }), 'cannot_call');
  await ben.call('unblock_person', { other: asha.id });
});

test('blocked people in a shared crew do not see each other, others see both', async () => {
  const t = await trip(asha, {}, 'active');
  await join(asha, t.id, cy, dev);
  const chat = (await cy.call('my_chats')).find((c) => c.trip_id === t.id).id;
  await cy.call('send_message', { message_id: id(), chat, message_kind: 'text', text_body: 'hi from cy' });
  await dev.call('block_person', { other: cy.id });
  const read = async (p) => (await p.db.from('messages').select('body').eq('conversation_id', chat)).data.length;
  assert.equal(await read(dev), 0);
  assert.equal(await read(asha), 1);
  await cy.call('start_sharing', { trip: t.id, what: 'crew' });
  await cy.call('report_position', { trip: t.id, lat: 19, lng: 73, accuracy: 5, heading: null, speed: null, recorded_at: new Date().toISOString() });
  assert.equal((await dev.call('crew_live', { trip: t.id })).find((m) => m.user_id === cy.id).state, 'hidden');
  assert.equal((await asha.call('crew_live', { trip: t.id })).find((m) => m.user_id === cy.id).state, 'live');
});

test('arrival reaches only the chosen audience and the trip lands in history', async () => {
  const [gia, hal, ivy] = await Promise.all(['Gia', 'Hal', 'Ivy'].map(person));
  await connect(gia, ivy);
  await gia.call('add_trusted_contact', { other: ivy.id });
  await fails(gia.call('add_trusted_contact', { other: hal.id }), 'not_connected');
  const t = await trip(gia, {}, 'active');
  await join(gia, t.id, hal);
  const c = id();
  await gia.call('check_in', { checkin: c, trip: t.id, tell_crew: false, contacts: [ivy.id, hal.id] });
  await gia.call('check_in', { checkin: c, trip: t.id, tell_crew: true });
  const seen = await ivy.call('see_checkin', { checkin: c });
  assert.equal(seen.place, 'Lonavala');
  assert.equal(seen.trip_id, null);
  await fails(hal.call('see_checkin', { checkin: c }), 'not_found');
  const { data: r } = await gia.db.from('checkin_recipients').select('*').eq('checkin_id', c);
  assert.equal(r.length, 1);
  assert.ok(r[0].seen_at);
  await gia.call('end_trip', { trip: t.id });
  assert.equal((await hal.db.from('trips').select('status').eq('id', t.id)).data[0].status, 'completed');
});

test('live updates carry hints only and stop when access does', async () => {
  const t = await trip(asha, {}, 'active');
  await join(asha, t.id, cy);
  const got = [];
  await cy.db.realtime.setAuth(cy.session.access_token);
  const channel = cy.db.channel(`user:${cy.id}`, { config: { private: true } }).on('broadcast', { event: 'hint' }, ({ payload }) => got.push(payload));
  await new Promise((ok, no) => channel.subscribe((s, e) => (s === 'SUBSCRIBED' ? ok() : s === 'CHANNEL_ERROR' && no(e))));
  // Nobody can listen to someone else.
  await dev.db.realtime.setAuth(dev.session.access_token);
  const spied = await new Promise((r) => dev.db.channel(`user:${cy.id}`, { config: { private: true } }).subscribe((s) => (s === 'SUBSCRIBED' || s === 'CHANNEL_ERROR') && r(s)));
  assert.equal(spied, 'CHANNEL_ERROR');
  await asha.call('start_sharing', { trip: t.id, what: 'crew' });
  const at = () => ({ trip: t.id, lat: 18.98765, lng: 73.12345, accuracy: 8, heading: 90, speed: 12, recorded_at: new Date().toISOString() });
  await asha.call('report_position', at());
  await wait(1500);
  assert.ok(got.some((p) => p.t === 'live' && p.id === t.id), JSON.stringify(got));
  assert.doesNotMatch(JSON.stringify(got), /18\.98|73\.12/);
  await asha.call('remove_member', { trip: t.id, who: cy.id });
  await wait(1000);
  got.length = 0;
  await asha.call('report_position', at());
  await wait(1200);
  assert.deepEqual(got.filter((p) => p.t === 'live'), []);
  await cy.db.removeAllChannels(); await dev.db.removeAllChannels();
});

test('deleting an account hands trips over, removes content, and kills the old token', async () => {
  const [jo, kit] = await Promise.all(['Jo', 'Kit'].map(person));
  await connect(jo, kit);
  const t = await trip(jo);
  await join(jo, t.id, kit);
  const chat = await jo.call('open_direct_chat', { other: kit.id });
  await jo.call('send_message', { message_id: id(), chat, message_kind: 'text', text_body: 'bye' });
  await jo.call('delete_my_account');
  assert.equal((await kit.db.from('trips').select('organizer').eq('id', t.id)).data[0].organizer, kit.id);
  assert.equal((await kit.db.from('messages').select('id').eq('conversation_id', chat)).data.length, 0);
  await fails(jo.call('find_trips'), 'signed_out');
  assert.deepEqual((await jo.db.from('trips').select('id')).data, []);
  assert.equal((await admin.auth.admin.getUserById(jo.id)).data.user, null);
});
