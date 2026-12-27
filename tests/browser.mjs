// Drives the built web app as real accounts. Needs Playwright with Chromium on the machine.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { person, wait } from './helpers.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
export const APP = process.env.APP_URL ?? 'http://127.0.0.1:8081';
if (!/127\.0\.0\.1|localhost/.test(APP)) throw new Error('These tests create accounts. Run them against a local build only.');
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });

/** `--use-fake-…` gives each page a beeping microphone and answers yes to the browser's question. */
export const launch = (mic = true) => chromium.launch({ args: mic ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] : [] });

export async function screen(browser, who, { path = '/home', at, ...options } = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', timezoneId: 'Asia/Kolkata', locale: 'en-IN',
    ...(at && { geolocation: { latitude: at.lat, longitude: at.lng, accuracy: 10 }, permissions: ['geolocation'] }), ...options,
  });
  if (who) await context.addInitScript(([key, session]) => { if (!localStorage.getItem('test.in')) { localStorage.setItem(key, session); localStorage.setItem('test.in', '1'); } }, ['sb-127-auth-token', JSON.stringify(who.session)]);
  const page = await context.newPage();
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(APP + path);
  const button = (name, exact = true) => page.getByRole('button', { name, exact }).locator('visible=true').last();
  return {
    page, context, who, button,
    tap: (name, exact) => button(name, exact).click(),
    // Screens under the current one stay mounted, so only what can be seen counts.
    see: (text, options = {}) => page.getByText(text, options).locator('visible=true').first().waitFor(),
    gone: (text) => page.waitForFunction((t) => ![...document.querySelectorAll('div,span')].some((e) => e.childElementCount === 0 && e.textContent.includes(t) && e.checkVisibility()), text),
    field: (label) => page.getByRole('textbox', { name: label, exact: true }).locator('visible=true').last(),
    shot: async (name) => { if (shots) { await wait(500); await page.screenshot({ path: `${shots}/${name}.png` }); } },
    close: () => context.close(),
  };
}

export async function newUser(browser, name, options) {
  const who = await person(name);
  return screen(browser, who, options);
}
export { wait };
