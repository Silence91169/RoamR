import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { APP, launch, screen } from './browser.mjs';
import { join, person, trip } from './helpers.mjs';

let browser;
before(async () => { browser = await launch(false); });
after(() => browser?.close());

test('a crew member records spending and sees the budget and exact split', async () => {
  const [owner, crew] = await Promise.all([person('Sana'), person('Ravi')]);
  const t = await trip(owner);
  await join(owner, t.id, crew);
  const s = await screen(browser, owner, { path: `/trip/${t.id}` });
  try {
    await s.tap(/Trip spending/, false);
    await s.tap('Set trip budget');
    await s.field('Trip budget in rupees').fill('2000');
    await s.tap('Save');
    await s.see(/of ₹2,000 budget/);
    await s.tap('Add expense');
    await s.field('What was it for?').fill('Fuel at Khopoli');
    await s.field('Amount in rupees').fill('625.01');
    await s.tap('Save');
    await s.see('Fuel at Khopoli');
    await s.see('31%');
    await s.tap('Show your share');
    await s.see('Your share', { exact: true });
    await s.tap(/Fuel at Khopoli, .* View split/, false);
    await s.see(/You · ₹312\.5/);
    await s.see(/Ravi · ₹312\.5/);
    await s.page.goto(`${APP}/trip/${t.id}/spending`);
    await s.see('Fuel at Khopoli');
    await s.page.evaluate(() => document.fonts.ready);
    const heading = s.page.getByRole('heading', { name: 'Trip spending', exact: true }).first();
    assert.match(await heading.evaluate((e) => getComputedStyle(e).fontFamily), /AnekLatin-CondensedBold/);
    assert.deepEqual(s.page.problems, []);
  } finally {
    await s.close();
  }
});
