// Drives the built web app as real accounts. Needs Playwright with Chromium on the machine.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { person, wait } from './helpers.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
export const APP = process.env.APP_URL ?? 'http://127.0.0.1:8081';
if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(APP).hostname)) throw new Error('These tests create accounts. Run them against a local build only.');
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });

/** A buzz that rises and falls like syllables. Chromium's own test beep is too short to count as someone speaking. */
function voice() {
  const rate = 48000, n = rate * 4, out = Buffer.alloc(44 + n * 2);
  out.write('RIFF', 0); out.writeUInt32LE(36 + n * 2, 4); out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(rate, 24);
  out.writeUInt32LE(rate * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(n * 2, 40);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    phase = (phase + (130 + 35 * Math.sin(t * 5)) / rate) % 1;
    out.writeInt16LE(Math.round((phase * 2 - 1) * (0.25 + 0.75 * Math.abs(Math.sin(t * 11))) * 16000), 44 + i * 2);
  }
  const file = join(tmpdir(), 'roamr-test-voice.wav');
  writeFileSync(file, out);
  return file;
}

/** With `mic`, every page has a working microphone and says yes to the browser's question. */
export const launch = (mic = true) => chromium.launch({
  executablePath: process.env.ROAMR_CHROMIUM_EXECUTABLE,
  args: mic ? ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${voice()}`, '--autoplay-policy=no-user-gesture-required'] : [],
});

export async function screen(browser, who, { path = '/home', at, ...options } = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', timezoneId: 'Asia/Kolkata', locale: 'en-IN',
    ...(at && { geolocation: { latitude: at.lat, longitude: at.lng, accuracy: 10 }, permissions: ['geolocation'] }), ...options,
  });
  if (who) await context.addInitScript(([key, session]) => { if (!localStorage.getItem('test.in')) { localStorage.setItem(key, session); localStorage.setItem('test.in', '1'); } }, ['sb-127-auth-token', JSON.stringify(who.session)]);
  const page = await context.newPage();
  // Sockets go through here so a test can cut them, which `setOffline` does not do to open ones.
  const sockets = new Set();
  let cut = false;
  await page.routeWebSocket(/.*/, (ws) => {
    if (cut) return void ws.close();
    const server = ws.connectToServer();
    sockets.add([ws, server]);
  });
  const network = async (on) => {
    cut = !on;
    await context.setOffline(!on);
    if (!on) { for (const pair of sockets) await Promise.all(pair.map((x) => x.close().catch(() => {}))); sockets.clear(); }
  };
  page.problems = [];
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(APP + path);
  const button = (name, exact = true) => page.getByRole('button', { name, exact }).locator('visible=true').last();
  return {
    page, context, who, button, network,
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
