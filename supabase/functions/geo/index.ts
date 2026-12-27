import { json, serve } from '../_shared/http.ts';
import { asCaller } from '../_shared/supabase.ts';

/**
 * Place search and routes from openrouteservice (OpenStreetMap data). Going through here keeps
 * the key off phones and keeps people's searches from being tied to their address.
 */
const base = Deno.env.get('ORS_URL') ?? 'https://api.openrouteservice.org';
const key = Deno.env.get('ORS_API_KEY');

type Feature = { geometry: { coordinates: [number, number] }; properties: Record<string, string> };
type Point = { lat: number; lng: number };

const profiles: Record<string, string> = { moto: 'driving-car', car: 'driving-car', cycle: 'cycling-regular', foot: 'foot-walking' };

const place = ({ geometry: { coordinates: [lng, lat] }, properties: p }: Feature) => ({
  label: p.label, area: p.locality ?? p.localadmin ?? p.county ?? p.region ?? '', lat, lng,
});

const ok = (p: Point) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180;

/** Keeps at most `max` points, always including both ends. */
function thin(line: [number, number][], max: number) {
  const step = Math.max(1, (line.length - 1) / (max - 1));
  const out: [number, number][] = [];
  for (let i = 0; i < line.length - 1; i += step) out.push(line[Math.floor(i)]);
  out.push(line[line.length - 1]);
  return out.map(([x, y]) => [+x.toFixed(5), +y.toFixed(5)]);
}

serve('geo', async (req) => {
  const { data: { user } } = await asCaller(req).auth.getUser();
  if (!user) return json({ error: 'signed_out' }, 401);
  if (!key) return json({ error: 'maps_not_configured' }, 503);
  const body = await req.json();
  const get = async (path: string, query: Record<string, string>) => {
    const res = await fetch(`${base}/geocode/${path}?${new URLSearchParams({ api_key: key, size: '6', ...query })}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('geocoder');
    return ((await res.json()).features as Feature[]).map(place);
  };

  if (body.action === 'search') {
    const text = String(body.text ?? '').trim().slice(0, 120);
    if (text.length < 3) return json({ places: [] });
    const focus: Record<string, string> = ok(body.near) ? { 'focus.point.lat': body.near.lat.toFixed(1), 'focus.point.lon': body.near.lng.toFixed(1) } : {};
    return json({ places: await get('search', { text, ...focus }) });
  }

  if (body.action === 'reverse') {
    if (!ok(body.point)) return json({ error: 'bad_place' }, 400);
    return json({ places: await get('reverse', { 'point.lat': `${body.point.lat}`, 'point.lon': `${body.point.lng}` }) });
  }

  if (body.action === 'route') {
    const points = body.points as Point[];
    const profile = profiles[body.mode];
    // Trains and buses follow timetables this service does not have.
    if (!profile) return json({ error: 'no_route' }, 422);
    if (!Array.isArray(points) || points.length < 2 || points.length > 22 || !points.every(ok)) return json({ error: 'bad_place' }, 400);
    const res = await fetch(`${base}/v2/directions/${profile}/geojson`, {
      method: 'POST',
      headers: { Authorization: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ coordinates: points.map((p) => [p.lng, p.lat]), instructions: false }),
      signal: AbortSignal.timeout(15000),
    });
    // 400 and 404 mean these points cannot be joined by road, or are too far apart.
    if (res.status === 400 || res.status === 404) return json({ error: 'no_route' }, 422);
    if (!res.ok) throw new Error('router');
    const f = (await res.json()).features[0];
    return json({
      route: {
        line: thin(f.geometry.coordinates, 600),
        distance_m: Math.round(f.properties.summary.distance),
        duration_s: Math.round(f.properties.summary.duration),
        legs: (f.properties.segments ?? []).map((s: { distance: number; duration: number }) => ({ distance_m: Math.round(s.distance), duration_s: Math.round(s.duration) })),
        profile, provider: 'openrouteservice', computed_at: new Date().toISOString(),
      },
    });
  }
  return json({ error: 'action' }, 400);
});
