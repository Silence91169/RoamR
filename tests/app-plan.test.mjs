import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch, newUser, screen, wait, APP } from './browser.mjs';
import { id, join, person, trip } from './helpers.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser.close());

async function choose(s, slot, search, result) {
  await s.tap(slot, false);
  await s.field('Search for a town, address or landmark').fill(search);
  await s.page.getByRole('button', { name: result }).first().click();
  await s.tap('Use this place');
}

test('someone new signs in with a code and names themselves', async () => {
  const s = await screen(browser, null, { path: '/' });
  await s.see('Plan it together');
  await s.shot('welcome');
  await s.tap('Skip');
  const email = `new-${id().slice(0, 8)}@test.roamr`;
  await s.field('Email').fill(email);
  await s.tap('Email me a code');
  await s.see('We sent six digits');
  const box = 'http://127.0.0.1:54324/api/v1';
  let mail;
  for (let i = 0; i < 20 && !mail; i++) { await wait(300); mail = (await (await fetch(`${box}/search?query=${encodeURIComponent(`to:${email}`)}`)).json()).messages?.[0]; }
  const code = (await (await fetch(`${box}/message/${mail.ID}`)).json()).Text.match(/\b\d{6}\b/)[0];
  await s.field('Code from the email').fill(code === '000000' ? '111111' : '000000');
  await s.see('That code is wrong or has expired', { exact: false });
  await s.field('Code from the email').fill(code);
  await s.field('What should people call you?').fill('Asha');
  await s.shot('first-profile');
  await s.tap('Continue');
  await s.see('No trips yet');
  await s.shot('home-empty');
  assert.deepEqual(s.page.problems, []);
  await s.close();
});

test('plan a trip with two stops, publish, reload, open from Home and by link', async () => {
  const s = await newUser(browser, 'Ravi');
  await s.tap('Plan a trip');
  await s.field('Trip name').fill('Lonavala before breakfast');
  await choose(s, 'Choose the start', 'Dadar', /Dadar/);
  await choose(s, 'Choose the destination', 'Lonavala', /Lonavala/);
  await choose(s, 'Add a stop', 'Panvel', /Panvel/);
  await choose(s, 'Add a stop', 'Khopoli', /Khopoli/);
  await s.see(/^\d+ km, about/);
  await s.tap(/^Move Khopoli.* earlier$/, false);
  await wait(900);
  await s.see(/^\d+ km, about/);
  await s.tap(/^Move Khopoli.* later$/, false);
  const day = new Date(Date.now() + 4 * 864e5).toISOString().slice(0, 10);
  await s.page.getByLabel('Departure date').fill(day);
  await s.page.getByLabel('Departure time').fill('06:30');
  await s.shot('builder');
  await s.tap('Publish trip');
  await s.see('Trip published.');
  await s.see('Start trip');
  await s.see('Khopoli', { exact: false });
  await s.shot('trip-detail');
  const url = s.page.url();
  await s.page.reload();
  await s.see('Start trip');
  await s.page.goto(`${APP}/home`);
  await s.see('Lonavala before breakfast');
  await s.shot('home-upcoming');
  await s.page.getByText('Lonavala before breakfast').first().click();
  await s.page.waitForURL(url);
  const { data } = await s.who.db.from('trips').select('stops, status, departs_local, timezone, route').single();
  assert.deepEqual(data.stops.map((p) => p.area), ['Panvel', 'Khopoli']);
  assert.equal(data.status, 'upcoming');
  assert.equal(data.departs_local.slice(0, 16), `${day}T06:30`);
  assert.equal(data.timezone, 'Asia/Kolkata');
  assert.ok(data.route.distance_m > 50000);
  assert.deepEqual(s.page.problems, []);
  await s.close();
});

test('an unfinished plan and a failed save lose nothing', async () => {
  const s = await newUser(browser, 'Ilse');
  await s.tap('Plan a trip');
  await s.field('Trip name').fill('Half an idea');
  await s.tap('Publish trip');
  await s.see('Choose where the trip starts.');
  await wait(600);
  await s.page.reload();
  await s.see('This is a trip you had not saved.', { exact: false });
  assert.equal(await s.field('Trip name').inputValue(), 'Half an idea');
  await s.tap('Save draft');
  await s.see('Draft saved.');
  // Two devices edit the same trip.
  const { data: t } = await s.who.db.from('trips').select('id, version').single();
  await s.page.goto(`${APP}/trip/${t.id}/edit`);
  await s.field('Trip name').fill('Mine');
  await s.who.call('save_trip', { trip: { id: t.id, title: 'Theirs' }, mutation: id(), base_version: t.version });
  await s.tap('Save draft');
  await s.see('This trip changed on another device');
  await s.tap('Keep my edits');
  await s.see('Draft saved.');
  const { data: after } = await s.who.db.from('trips').select('title').single();
  assert.equal(after.title, 'Mine');
  await s.close();
});

test('offline: saved trip opens, message and edit wait, nothing is sent twice', async () => {
  const [a, b] = await Promise.all([person('Omar'), person('Pia')]);
  const t = await trip(a, {}, 'active');
  await join(a, t.id, b);
  const s = await screen(browser, a);
  await s.see('Crew call', { exact: false });
  await s.page.goto(`${APP}/trip/${t.id}`);
  await s.see('Secret tea stall', { exact: false });
  await s.tap(/Crew chat|^Chat/, false);
  await s.field('Message').fill('Sent before the tunnel');
  await s.tap('Send');
  await s.see('Sent before the tunnel');
  await s.context.setOffline(true);
  await s.field('Message').fill('Sent in the tunnel');
  await s.tap('Send');
  await s.see('Waiting to send');
  await s.shot('chat-offline');
  await s.tap('Back');
  await s.see('Secret tea stall', { exact: false });
  await s.tap('I have arrived');
  await s.tap('Send check-in');
  await s.see('Your arrival will be sent when you are online', { exact: false });
  await s.shot('trip-offline');
  await s.context.setOffline(false);
  await s.see('You checked in', { exact: false });
  await wait(1500);
  const { data: messages } = await b.db.from('messages').select('body').eq('sender', a.id).order('seq');
  assert.deepEqual(messages.map((m) => m.body), ['Sent before the tunnel', 'Sent in the tunnel']);
  const { data: arrivals } = await a.db.from('checkins').select('id');
  assert.equal(arrivals.length, 1);
  await s.close();
});

test('invite link survives sign-in, and a dead one says why', async () => {
  const [a, b] = await Promise.all([person('Nico'), person('Sam')]);
  const t = await trip(a);
  const token = await join(a, t.id);
  const s = await screen(browser, null, { path: `/join/${token}` });
  await s.see('Nico invited you to Lonavala by sunrise');
  const page = await s.page.content();
  assert.ok(!page.includes('Secret tea stall') && !page.includes('Private Lane'), 'the preview keeps places private');
  await s.shot('invite');
  await s.tap('Sign in to join');
  await s.see('Sign in to open your invite', { exact: false });
  // Finish signing in the way the code screen does.
  await s.page.evaluate(([k, v]) => localStorage.setItem(k, v), ['sb-127-auth-token', JSON.stringify(b.session)]);
  await s.page.goto(APP);
  await s.tap('Join this trip');
  await s.page.waitForURL(`**/trip/${t.id}`);
  await s.see('Secret tea stall', { exact: false });
  const { data: [invite] } = await a.db.from('trip_invites').select('id');
  await a.call('revoke_invite', { invite: invite.id });
  const other = await newUser(browser, 'Uma', { path: `/join/${token}` });
  await other.see('The organizer turned this invite off', { exact: false });
  await other.shot('invite-off');
  await Promise.all([s.close(), other.close()]);
});
