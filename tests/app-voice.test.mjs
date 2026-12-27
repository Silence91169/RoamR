// Real calls between browsers, through the local LiveKit server. Each page has a beeping microphone.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { APP, launch, screen, wait } from './browser.mjs';
import { connect, join, person, trip } from './helpers.mjs';

let browser, silent;
before(async () => { [browser, silent] = await Promise.all([launch(), launch(false)]); });
after(() => Promise.all([browser.close(), silent.close()]));
const label = (s, name) => s.page.getByLabel(name).locator('visible=true').first().waitFor({ timeout: 25000 });
/** Seconds of sound actually played on this page from other people. */
const heard = (s) => s.page.evaluate(() => [...document.querySelectorAll('audio')].filter((a) => a.srcObject && !a.paused).map((a) => a.currentTime));

test('one to one: ring, answer, hear each other, mute, hang up', async () => {
  const [a, b] = await Promise.all([person('Ana'), person('Bilal')]);
  await connect(a, b);
  const [s, o] = await Promise.all([screen(browser, a, { path: `/person/${b.id}` }), screen(browser, b)]);
  await s.tap('Call');
  await s.see('Ringing');
  await o.see('is calling you');
  await o.shot('incoming');
  await o.tap('Answer');
  await Promise.all([s.see(/^In call, /), o.see(/^In call, /)]);
  await Promise.all([label(s, /^Bilal, speaking/), label(o, /^Ana, speaking/)]);
  assert.ok((await heard(s)).some((t) => t > 0));
  await s.shot('direct-call');
  await s.tap('Mute');
  await label(o, /^Ana, muted/);
  await s.tap('Unmute');
  await label(o, /^Ana, speaking/);
  await s.tap('Hang up');
  await o.see('Call ended.');
  assert.deepEqual([...s.page.problems, ...o.page.problems], []);
  await Promise.all([s.close(), o.close()]);
});

test('decline tells the caller; nobody answering becomes a missed call', async () => {
  const [a, b] = await Promise.all([person('Dev'), person('Esha')]);
  await connect(a, b);
  const [s, o] = await Promise.all([screen(browser, a, { path: `/person/${b.id}` }), screen(browser, b)]);
  await s.tap('Call');
  await o.see('is calling you');
  await o.tap('Decline');
  await s.see('Esha declined.');
  await s.see('Travels by', { exact: false });
  await s.tap('Call');
  await o.see('is calling you');
  await s.page.getByText('Esha did not answer.').first().waitFor({ timeout: 60000 });
  await o.gone('is calling you');
  await o.page.goto(`${APP}/notifications`);
  await o.see('Missed call from Dev');
  await Promise.all([s.close(), o.close()]);
});

test('no microphone permission: direct call explains, crew call can listen', async () => {
  const [a, b] = await Promise.all([person('Gita'), person('Hugo')]);
  await connect(a, b);
  const t = await trip(a, {}, 'active');
  await join(a, t.id, b);
  const s = await screen(silent, a, { path: `/person/${b.id}` });
  await s.tap('Call');
  await s.see(/RoamR cannot use your microphone|No microphone found/);
  await s.shot('mic-denied');
  assert.deepEqual(await b.call('my_calls'), [], 'nobody rings for a call that cannot happen');
  await s.page.goto(`${APP}/trip/${t.id}`);
  await s.tap('Crew call');
  await s.tap('Join and only listen');
  await s.see('You are listening only.', { exact: false });
  await s.see(/^Crew call, /);
  await s.close();
});

test('five in one crew call: late join, map, leave, lost network, removal', async () => {
  const names = ['Olga', 'Pia', 'Quin', 'Ravi', 'Sara'];
  const people = await Promise.all(names.map(person));
  const t = await trip(people[0], {}, 'active');
  await join(people[0], t.id, ...people.slice(1));
  const [o, p, q, r, late] = await Promise.all(people.map((who) => screen(browser, who, { path: `/trip/${t.id}` })));
  await o.tap('Crew call');
  await o.see(/^Crew call, /);
  await Promise.all([p, q, r].map(async (s) => { await s.button(/^Join call, /).click(); await s.see(/^Crew call, /); }));
  await wait(3000);
  await late.button('Join call, 4 people').click();
  await late.see(/^Crew call, /);
  for (const s of [o, p, q, r]) await label(s, /^Sara/);
  // Everyone gets sound from the other four.
  await wait(2500);
  for (const s of [o, p, q, r, late]) { const played = await heard(s); assert.equal(played.length, 4); assert.ok(played.every((x) => x > 0)); }
  await late.shot('crew-call');

  // The call stays while moving around the app.
  await late.tap('Keep talking and go back');
  await late.tap('Open live map');
  await late.button(/^Return to call with/).waitFor();
  const before = Math.max(...await heard(late));
  await wait(1500);
  assert.ok(Math.max(...await heard(late)) > before, 'sound keeps playing on the map');
  await late.shot('call-on-map');
  await late.button(/^Return to call with/).click();

  await p.tap('Leave');
  await o.gone('Pia');
  // Lost network, then back.
  await q.network(false);
  await q.page.getByText('Connection lost. Trying to get back in').first().waitFor({ timeout: 40000 });
  await q.shot('reconnecting');
  await wait(8000);
  await q.network(true);
  await q.page.getByText(/^Crew call, /).last().waitFor({ timeout: 40000 });
  await label(o, /^Quin, speaking/);

  // Removal takes effect in the call, and there is no way back.
  await people[0].call('remove_member', { trip: t.id, who: people[3].id });
  await r.see('You no longer have access to this call.');
  await assert.rejects(people[3].call('start_crew_call', { trip: t.id }), /not_found/);
  await wait(1500);
  assert.equal((await heard(o)).length, 2);
  for (const s of [o, p, q, r, late]) assert.deepEqual(s.page.problems, []);
  await Promise.all([o, p, q, r, late].map((s) => s.close()));
});
