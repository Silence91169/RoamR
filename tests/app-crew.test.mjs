import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { APP, launch, newUser, screen, wait } from './browser.mjs';
import { connect, id, join, person, places, trip } from './helpers.mjs';

let browser;
before(async () => { browser = await launch(false); });
after(() => browser.close());

test('find an open trip, ask, get approved, see the plan, answer', async () => {
  const [a, b] = await Promise.all([person('Meera'), person('Jon')]);
  const town = `Matheran${id().slice(0, 6)}`;
  const to = { ...places.lonavala, area: town };
  const open = await trip(a, { visibility: 'discoverable', destination: to, title: 'Open ride' });
  await trip(a, { destination: to, title: 'Private ride' });
  const s = await screen(browser, b, { path: '/find' });
  await s.field('To').fill(town);
  await s.see(`Mumbai to ${town}`);
  await wait(600);
  assert.equal(await s.page.getByText('Private ride').count(), 0);
  await s.shot('find');
  await s.page.getByText(`Mumbai to ${town}`).first().click();
  await s.see('Ask to join');
  assert.ok(!(await s.page.content()).includes('Secret tea stall'));
  await s.field('Message to Meera (optional)').fill('I ride a Himalayan, joining from Thane');
  await s.shot('found');
  await s.tap('Ask to join');
  await s.see('Your request is waiting', { exact: false });
  const o = await screen(browser, a, { path: `/trip/${open.id}` });
  await o.see('I ride a Himalayan, joining from Thane');
  await o.shot('request');
  await o.tap('Approve');
  await o.see('Jon is on the trip.');
  // Moves by itself, through the live hint.
  await s.page.waitForURL(`**/trip/${open.id}`);
  await s.see('Secret tea stall', { exact: false });
  await s.page.getByRole('radio', { name: 'Maybe' }).last().click();
  await o.see('Maybe');
  // Removed: loses the trip while looking at it.
  await a.call('remove_member', { trip: open.id, who: b.id });
  await s.see('You cannot see this trip');
  const kept = await s.page.evaluate(() => Object.entries(localStorage).filter(([, v]) => v.includes('Secret tea stall')).map(([k]) => k));
  assert.deepEqual(kept, [], 'nothing about the trip stays on the device');
  assert.deepEqual([...s.page.problems, ...o.page.problems], []);
  await Promise.all([s.close(), o.close()]);
});

test('live map: nothing shared until asked, then crew sees it, then it stops', async () => {
  const [a, b] = await Promise.all([person('Lena'), person('Tom')]);
  const t = await trip(a, {}, 'active');
  await join(a, t.id, b);
  const s = await screen(browser, a, { path: `/trip/${t.id}/map`, at: { lat: 18.99, lng: 73.1 } });
  const o = await screen(browser, b, { path: `/trip/${t.id}/map` });
  await s.see('Share with crew');
  await o.see('Not sharing their location');
  await s.shot('map-off');
  await s.tap('Share with crew');
  await s.see('Everyone on this trip sees exactly where you are', { exact: false });
  await s.shot('consent');
  await s.tap('Share with crew');
  await s.see('Your crew sees where you are');
  await o.see(/^Live, /);
  await o.page.getByRole('button', { name: /^Lena, Live/ }).waitFor();
  await wait(500);
  await s.shot('map-sharing');
  await o.shot('map-crew');
  await s.tap('Stop sharing');
  await o.see('Not sharing their location');
  const live = await b.call('crew_live', { trip: t.id });
  assert.equal(live.find((p) => p.user_id === a.id).lat, null);
  assert.deepEqual([...s.page.problems, ...o.page.problems], []);
  await Promise.all([s.close(), o.close()]);
});

test('Around Me: off until turned on, shows an area and a reason, can lead to connecting', async () => {
  // Old nearby fixtures can still be visible if this test runs again before their share expires.
  const label = id().slice(0, 8);
  const [a, b] = await Promise.all([person(`Kabir ${label}`), person(`Elif ${label}`)]);
  const spot = { lat: 18.5 + Math.random() * 0.3, lng: 74 + Math.random() * 0.3 };
  const [ta] = await Promise.all([trip(a, {}, 'active'), trip(b, { visibility: 'discoverable' }, 'active').then(async (t) => {
    await b.call('start_sharing', { trip: t.id, what: 'nearby', hours: 2 });
    await b.call('report_position', { trip: t.id, lat: spot.lat, lng: spot.lng, accuracy: 5, heading: null, speed: null, recorded_at: new Date().toISOString() });
  })]);
  const s = await screen(browser, a, { path: `/trip/${ta.id}/map`, at: spot });
  await s.page.getByRole('tab', { name: 'Around Me' }).click();
  await s.see('Off. Nobody outside your crew can see you.');
  await s.page.getByRole('switch', { name: 'Around Me' }).click();
  await s.see('a square about 2 km wide', { exact: false });
  await s.tap('Turn on Around Me');
  const nearby = new RegExp(`^${b.name}, about \\d+ km away$`);
  await s.see(nearby);
  await s.see(/Going your way, about \d+% of your route, toward Lonavala/);
  await s.shot('around');
  await s.page.getByText(nearby).click();
  await s.tap('Connect');
  await s.see(`${b.name} will see your request.`);
  const other = await screen(browser, b, { path: '/people' });
  await other.tap('Accept');
  await other.see(`You and ${a.name} are connected.`);
  await other.shot('people');
  await Promise.all([s.close(), other.close()]);
});

test('refused location explains itself and shares nothing', async () => {
  const s = await newUser(browser, 'Vera');
  const t = await trip(s.who, {}, 'active');
  await s.page.goto(`${APP}/trip/${t.id}/map`);
  await s.tap('Share with crew');
  await s.tap('Share with crew');
  await s.see('Location is turned off for RoamR.', { exact: false });
  await s.shot('location-denied');
  const { data } = await s.who.db.from('location_shares').select('kind');
  assert.deepEqual(data, []);
  await s.close();
});

test('arrival goes only to the people chosen, and ending the trip ends sharing', async () => {
  const [a, b, c] = await Promise.all([person('Hana'), person('Ben'), person('Cleo')]);
  await connect(a, c);
  await a.call('add_trusted_contact', { other: c.id });
  const t = await trip(a, {}, 'active');
  await join(a, t.id, b);
  const s = await screen(browser, a, { path: `/trip/${t.id}`, at: places.lonavala });
  await s.tap('I have arrived');
  await s.page.getByRole('switch', { name: 'My crew' }).click();
  await s.page.getByRole('switch', { name: 'Cleo' }).click();
  await s.shot('check-in');
  await s.tap('Send check-in');
  await s.see('Sent to 1 person in the app, seen by 0', { exact: false });
  const o = await screen(browser, c, { path: '/notifications' });
  await o.page.getByRole('button', { name: /Hana arrived/ }).click();
  await o.see('Hana has arrived');
  await o.shot('arrival');
  await s.see('seen by 1', { exact: false });
  const { data: told } = await b.db.from('notifications').select('title').like('link', '/arrival/%');
  assert.deepEqual(told, []);
  await a.call('start_sharing', { trip: t.id, what: 'crew', hours: 4 });
  await s.tap('More for this trip');
  await s.tap('End trip', false);
  await s.tap('End trip');
  await s.see('Trip ended.');
  await assert.rejects(a.call('report_position', { trip: t.id, lat: 1, lng: 1, accuracy: 5, heading: null, speed: null, recorded_at: new Date().toISOString() }).then((r) => { if (!r.crew && !r.nearby) throw new Error('off'); }));
  await s.page.goto(`${APP}/history`);
  await s.see('Lonavala by sunrise');
  await s.shot('history');
  await Promise.all([s.close(), o.close()]);
});

test('practice SOS sends nothing at all', async () => {
  const s = await newUser(browser, 'Zoe', { path: '/you' });
  await s.see('Practice SOS');
  await s.shot('you');
  await s.tap('Practice SOS', false);
  await s.see('Practice only. Nobody is contacted.');
  await wait(1000);
  const calls = [];
  s.page.on('request', (r) => { if (!r.url().endsWith('.js')) calls.push(r.url()); });
  const hold = s.button('Hold for two seconds to practice');
  await hold.dispatchEvent('mousedown');
  await s.shot('sos-before');
  await s.tap('Practice without holding').catch(() => {});
  await s.see('This is what would happen');
  await s.see('You would cancel it here once you are safe.');
  await s.shot('sos-during');
  await s.tap('End practice');
  await s.see('Nobody was contacted and nothing was saved.');
  assert.deepEqual(calls.filter((u) => !/auth\/v1\/token/.test(u)), []);
  await s.close();
});

test('blocked people cannot message or call each other', async () => {
  const [a, b] = await Promise.all([person('Rosa'), person('Finn')]);
  await connect(a, b);
  const s = await screen(browser, a, { path: `/person/${b.id}` });
  await s.see('Message');
  await s.shot('person');
  await s.tap('Block');
  await s.tap('Block');
  await s.see('You blocked Finn', { exact: false });
  await assert.rejects(b.call('start_direct_call', { other: a.id }), /cannot_call/);
  await assert.rejects(b.call('open_direct_chat', { other: a.id }));
  await s.close();
});
