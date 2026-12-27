// Test stand-ins for openrouteservice and Expo's push service. Never deployed.
import { createServer } from 'node:http';

const towns = [
  ['Dadar, Mumbai, India', 'Mumbai', 19.0178, 72.8478], ['Lonavala, Maharashtra, India', 'Lonavala', 18.7546, 73.4062],
  ['Khopoli, Maharashtra, India', 'Khopoli', 18.7877, 73.3438], ['Panvel, Maharashtra, India', 'Panvel', 18.9894, 73.1175],
  ['Pune, Maharashtra, India', 'Pune', 18.5204, 73.8567], ['Alibag, Maharashtra, India', 'Alibag', 18.6414, 72.8722],
];
const feature = ([label, locality, lat, lng]) => ({ geometry: { coordinates: [lng, lat] }, properties: { label, locality } });
const km = (a, b) => Math.hypot((a[1] - b[1]) * 111, (a[0] - b[0]) * 105);
export const pushes = [];

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let raw = '';
  for await (const c of req) raw += c;
  const send = (body, status = 200) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
  if (url.pathname === '/geocode/search') {
    const q = url.searchParams.get('text').toLowerCase();
    return send({ features: towns.filter((t) => t[0].toLowerCase().includes(q)).map(feature) });
  }
  if (url.pathname === '/geocode/reverse') {
    const at = [+url.searchParams.get('point.lon'), +url.searchParams.get('point.lat')];
    return send({ features: [[...towns]].flat().sort((a, b) => km([a[3], a[2]], at) - km([b[3], b[2]], at)).slice(0, 1).map((t) => feature([`Near ${t[1]}`, t[1], at[1], at[0]])) });
  }
  if (url.pathname.startsWith('/v2/directions/')) {
    const { coordinates: c } = JSON.parse(raw);
    const segments = c.slice(1).map((p, i) => ({ distance: km(c[i], p) * 1200, duration: km(c[i], p) * 90 }));
    if (segments.some((s) => s.distance > 3e6)) return send({ error: { code: 2010 } }, 404);
    const line = c.slice(1).flatMap((p, i) => Array.from({ length: 40 }, (_, n) => [c[i][0] + ((p[0] - c[i][0]) * n) / 40, c[i][1] + ((p[1] - c[i][1]) * n) / 40 + Math.sin(n / 3) * 0.004])).concat([c.at(-1)]);
    const sum = (k) => segments.reduce((n, s) => n + s[k], 0);
    return send({ features: [{ geometry: { coordinates: line }, properties: { segments, summary: { distance: sum('distance'), duration: sum('duration') } } }] });
  }
  if (url.pathname === '/push') {
    const list = JSON.parse(raw);
    pushes.push(...list);
    return send({ data: list.map((m) => (m.to.includes('dead') ? { status: 'error', details: { error: 'DeviceNotRegistered' } } : { status: 'ok' })) });
  }
  if (url.pathname === '/pushes') return send(pushes);
  send({}, 404);
}).listen(8099, '0.0.0.0', () => console.log('test services on 8099'));
