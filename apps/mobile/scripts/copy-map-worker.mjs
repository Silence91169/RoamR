// maplibre-gl runs its worker from a file of its own, which the bundler does not pick up.
import { copyFileSync, mkdirSync } from 'node:fs';

const from = new URL('../node_modules/maplibre-gl/dist/', import.meta.url);
const to = new URL('../public/map/', import.meta.url);
mkdirSync(to, { recursive: true });
for (const f of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs', 'maplibre-gl.css']) copyFileSync(new URL(f, from), new URL(f, to));
