import { spawnSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';

const mode = process.env.ROAMR_VERCEL_MODE || 'demo';
if (mode !== 'demo' && mode !== 'app') throw new Error('ROAMR_VERCEL_MODE must be demo or app.');
if (mode === 'app' && !(process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY)) {
  throw new Error('Set the Supabase URL and publishable key on the app project before deploying.');
}

const result = spawnSync('npm', ['run', `build:${mode}`], { stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

if (mode === 'app') {
  // Vercel serves the same output path in each project. Clear prior demo assets before staging the app.
  rmSync(new URL('../dist/', import.meta.url), { recursive: true, force: true });
  cpSync(new URL('../dist-app/', import.meta.url), new URL('../dist/', import.meta.url), { recursive: true });
}
