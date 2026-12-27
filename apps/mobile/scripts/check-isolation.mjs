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
  if (name === 'screens/PracticeSosScreen.tsx' && /@\/lib\/(api|supabase|outbox|data|queries)|fetch\(/.test(code)) problems.push(`${name} can reach the network`);
}

const demoWords = ['Aanya', 'Vikram', 'Mumbai-Lonavala', 'Simulated'];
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
