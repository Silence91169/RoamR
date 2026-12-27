// The real app must not contain demo people or data, and the demo must not contain a way to
// reach real accounts. Checks the import graph, then the built bundles if they exist.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; }) : []);
const problems = [];

for (const file of walk(join(root, 'src'))) {
  const name = relative(join(root, 'src'), file);
  if (!/\.tsx?$/.test(name)) continue;
  const code = readFileSync(file, 'utf8');
  if (name.startsWith('demo/')) {
    if (/@\/(lib|screens|parts)\/|supabase|livekit/.test(code)) problems.push(`${name} imports real app code`);
  } else if (/@\/demo|\/demo\//.test(code)) problems.push(`${name} imports demo code`);
}

// Practice SOS: follow every import, however deep.
const seen = new Set();
const follow = (file, trail) => {
  if (seen.has(file)) return;
  seen.add(file);
  const code = readFileSync(file, 'utf8');
  if (/\bfetch\(|XMLHttpRequest|WebSocket/.test(code) || /from '(@supabase|livekit-client|expo-location|expo-notifications|expo-contacts|expo-sms)/.test(code)) problems.push(`practice SOS can reach outside the device: ${trail}`);
  for (const [, from] of code.matchAll(/(?:from |import\()'(@\/[^']+|\.[^']+)'/g)) {
    const base = from.startsWith('@/') ? join(root, 'src', from.slice(2)) : join(file, '..', from);
    const next = [`${base}.tsx`, `${base}.ts`, join(base, 'index.ts')].find(existsSync);
    if (next) follow(next, `${trail} > ${relative(join(root, 'src'), next)}`);
  }
};
const practice = join(root, 'src/screens/PracticeSosScreen.tsx');
if (existsSync(practice)) follow(practice, 'PracticeSosScreen.tsx');

const demoWords = ['Aanya', 'Vikram', 'Mumbai-Lonavala', 'Simulated alert'];
const realWords = ['supabase', 'save_trip', 'call_heartbeat', 'livekit'];
for (const [dir, words, what] of [['dist-app', demoWords, 'demo data'], ['dist', realWords, 'the real backend']]) {
  const files = walk(join(root, dir)).filter((f) => f.endsWith('.js'));
  if (!files.length) { console.log(`${dir}: not built, bundle not checked`); continue; }
  const code = files.map((f) => readFileSync(f, 'utf8')).join('\n').toLowerCase();
  const found = words.filter((w) => code.includes(w.toLowerCase()));
  if (found.length) problems.push(`${dir} contains ${what}: ${found.join(', ')}`);
  else console.log(`${dir}: clean (${files.length} files)`);
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('Demo and app are separate.');
