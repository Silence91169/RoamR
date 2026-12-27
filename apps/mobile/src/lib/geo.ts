import { edge } from './api';
import type { Mode, Place, Point, Route } from './types';

export const searchPlaces = async (text: string, near?: Point) => (await edge<{ places: Place[] }>('geo', { action: 'search', text, near })).places;
export const nameOf = async (point: Point) => (await edge<{ places: Place[] }>('geo', { action: 'reverse', point })).places[0];
export const planRoute = async (points: Point[], mode: Mode) => (await edge<{ route: Route }>('geo', { action: 'route', points: points.map(({ lat, lng }) => ({ lat, lng })), mode })).route;

const rad = Math.PI / 180;
/** Straight-line metres. */
export function between(a: Point, b: Point) {
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6371000;
}

/** How much of a route is left from the point on it nearest to `at`, or null when `at` is well off the route. */
export function remaining(route: Route, at: Point) {
  const pts = route.line.map(([lng, lat]) => ({ lat, lng }));
  const legs = pts.slice(1).map((p, i) => between(pts[i], p));
  const total = legs.reduce((n, l) => n + l, 0);
  let best = Infinity, index = 0;
  pts.forEach((p, i) => { const d = between(p, at); if (d < best) { best = d; index = i; } });
  if (best > 5000 || !total) return null;
  const share = legs.slice(index).reduce((n, l) => n + l, 0) / total;
  return { distance_m: route.distance_m * share, duration_s: route.duration_s * share, share };
}
