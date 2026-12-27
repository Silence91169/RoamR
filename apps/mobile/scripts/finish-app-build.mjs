// Turns the web export in dist-app into the real app: its own page, name and map worker.
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const out = new URL('../dist-app/', import.meta.url);
const read = (f) => readFileSync(new URL(f, out), 'utf8');
const swaps = [
  ['<title>RoamR app demo</title>', '<title>RoamR</title>'],
  ['content="Try the RoamR travel app with sample data."', 'content="Plan trips, travel with your crew and talk on the way."'],
  // Invite links pass through this page, so the address must not leak to other sites.
  ['<meta name="robots" content="noindex" />', '<meta name="robots" content="noindex" />\n    <meta name="referrer" content="no-referrer" />'],
  ['The RoamR demo needs JavaScript.', 'RoamR needs JavaScript.'],
];
let html = read('index.html');
for (const [from, to] of swaps) {
  if (!html.includes(from)) throw new Error(`public/index.html no longer contains: ${from}`);
  html = html.replace(from, to);
}
writeFileSync(new URL('index.html', out), html);
writeFileSync(new URL('manifest.json', out), read('manifest.json').replace('"RoamR demo"', '"RoamR"'));
copyFileSync(new URL('../vercel.app.json', import.meta.url), new URL('vercel.json', out));
rmSync(new URL('metadata.json', out), { force: true });
