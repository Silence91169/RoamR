// Small phones, dark theme, keyboard, contrast and settings that must stick.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { APP, launch, screen, wait } from './browser.mjs';
import { connect, id, join, person, trip } from './helpers.mjs';

let browser, a, b, t, chat;
before(async () => {
  browser = await launch(false);
  [a, b] = await Promise.all([person('Alexandria Montgomery-Fitzgerald'), person('Venkatanarasimharajuvaripeta')]);
  await connect(a, b);
  t = await trip(a, { title: 'Monsoon ride through the Western Ghats with everyone', visibility: 'discoverable' }, 'active');
  await join(a, t.id, b);
  chat = (await a.db.from('conversations').select('id').eq('trip_id', t.id).single()).data.id;
  await b.call('send_message', { message_id: id(), chat, message_kind: 'text', text_body: 'Averylongwordwithoutanyspaces'.repeat(5) });
});
after(() => browser.close());
const paths = () => ['/home', '/find', '/chats', '/you', '/profile', '/trip/new', `/trip/${t.id}`, `/trip/${t.id}/edit`, `/trip/${t.id}/map`, `/chat/${chat}`, '/people', `/person/${b.id}`, '/notifications', '/trusted', '/history', '/practice-sos'];

/** What a person could trip over on the screen showing now. */
const faults = (page) => page.evaluate(() => {
  const out = [], seen = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways');
  const lum = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rgba = (s) => { const m = s.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0]; return [m[0], m[1], m[2], m[3] ?? 1]; };
  for (const e of document.querySelectorAll('button,a,input,textarea,[role=button],[role=switch],[role=radio],[role=tab],[role=checkbox]')) {
    if (!seen(e) || e.closest('[aria-hidden=true],[inert],.maplibregl-map')) continue;
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    const name = e.getAttribute('aria-label') || e.innerText || e.placeholder || (e.labels?.[0]?.innerText) || '';
    if (!name.trim()) out.push(`no name: ${e.outerHTML.slice(0, 90)}`);
    if ((r.right > innerWidth + 1 || r.left < -1) && !e.closest('[data-sideways]')) out.push(`off screen: ${name}`);
  }
  for (const e of document.querySelectorAll('div,span,h1,h2,h3,button')) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !seen(e) || e.closest('.maplibregl-map,[disabled],[aria-disabled=true]')) continue;
    let bg = null, faded = false;
    for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (+s.opacity < 1) faded = true; const c = rgba(s.backgroundColor); if (c[3] === 1) { bg = c; break; } if (c[3] > 0) { faded = true; } }
    if (!bg || faded) continue;
    const s = getComputedStyle(e), f = rgba(s.color), [x, y] = [lum(f.slice(0, 3)), lum(bg.slice(0, 3))].sort((m, n) => n - m);
    const ratio = (x + 0.05) / (y + 0.05), big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5)) out.push(`contrast ${ratio.toFixed(1)}: ${e.textContent.slice(0, 40)} ${s.color} on ${bg}`);
    if (parseFloat(s.fontSize) < 12) out.push(`tiny text: ${e.textContent.slice(0, 40)}`);
  }
  return [...new Set(out)];
});

for (const colorScheme of ['light', 'dark']) test(`320 px wide, ${colorScheme}: nothing cut off, unnamed or hard to read`, async () => {
  const s = await screen(browser, a, { viewport: { width: 320, height: 640 }, colorScheme });
  const all = {};
  for (const p of paths()) {
    await s.page.goto(APP + p);
    await wait(900);
    await s.shot(`narrow-${colorScheme}-${p.split('/').filter((x) => x && x.length < 30).join('-')}`);
    const f = await faults(s.page);
    if (f.length) all[p.replace(/[0-9a-f-]{36}/, 'id')] = f;
  }
  assert.deepEqual(all, {});
  assert.deepEqual(s.page.problems, []);
  await s.close();
});

test('keyboard alone: visible focus, sheets hold it, Escape closes', async () => {
  const s = await screen(browser, a, { path: `/trip/${t.id}` });
  await s.see('Open live map');
  let found = false;
  for (let i = 0; i < 25 && !found; i++) {
    await s.page.keyboard.press('Tab');
    const at = await s.page.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e); return { name: e.ariaLabel ?? e.innerText, ring: c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2 }; });
    if (at.name) assert.ok(at.ring, `no focus ring on ${at.name}`);
    found = at.name === 'I have arrived';
  }
  assert.ok(found, 'reached by Tab');
  await s.page.keyboard.press('Enter');
  await s.see('Check in on arrival');
  for (let i = 0; i < 12; i++) { await s.page.keyboard.press('Tab'); assert.ok(await s.page.evaluate(() => !!document.activeElement.closest('[role=dialog]')), 'focus stays in the sheet'); }
  await s.page.keyboard.press('Escape');
  await s.gone('Check in on arrival');
  await s.page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'I have arrived', undefined, { timeout: 2000 });
  await s.close();
});

test('muted chat and switched off kinds stay quiet, after a reload too', async () => {
  const s = await screen(browser, a, { path: `/chat/${chat}` });
  await s.page.getByRole('button', { name: /options|more|settings/i }).last().click();
  await s.shot('chat-menu');
  await s.page.getByRole('switch', { name: /mute/i }).click();
  await wait(500);
  await s.page.goto(`${APP}/you`);
  await s.page.getByRole('switch', { name: 'Invites and requests' }).click();
  await wait(500);
  await s.page.reload();
  await s.see('Invites and requests');
  assert.equal(await s.page.getByRole('switch', { name: 'Invites and requests' }).isChecked(), false);
  const { data } = await a.db.from('conversation_settings').select('muted').eq('conversation_id', chat);
  assert.equal(data[0]?.muted, true);
  await s.close();
});
