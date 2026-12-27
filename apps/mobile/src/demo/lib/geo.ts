import map from '@/demo/data/map.json';

/** Map coordinates: 1 unit is 10 metres, x grows east and y grows south. */
export type Point = { x: number; y: number };
export type RouteKey = keyof typeof map.routes;
type RouteGeometry = { km: number; min: number; points: Point[]; at: number[]; length: number; path: string };

export const world = { w: map.w, h: map.h };
export const layers = map.layers;

export function project(lon: number, lat: number): Point {
  return { x: (lon - map.origin[0]) * map.scale[0], y: (map.origin[1] - lat) * map.scale[1] };
}

const cache = new Map<RouteKey, RouteGeometry>();

export function getRoute(key: RouteKey): RouteGeometry {
  const hit = cache.get(key);
  if (hit) return hit;
  const raw = map.routes[key];
  const points: Point[] = [];
  for (let i = 0; i < raw.pts.length; i += 2) points.push({ x: raw.pts[i], y: raw.pts[i + 1] });
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + distance(points[i - 1], points[i]));
  const route = {
    km: raw.km,
    min: raw.min,
    points,
    at,
    length: at[at.length - 1],
    path: `M${points.map((p) => `${p.x} ${p.y}`).join('L')}`,
  };
  cache.set(key, route);
  return route;
}

/** Point reached after travelling `units` along a route, clamped to its ends. */
export function pointAlong(key: RouteKey, units: number): Point {
  const { points, at, length } = getRoute(key);
  if (units <= 0) return points[0];
  if (units >= length) return points[points.length - 1];
  let i = 1;
  while (at[i] < units) i++;
  const f = (units - at[i - 1]) / (at[i] - at[i - 1]);
  const a = points[i - 1];
  const b = points[i];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

export function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export type Camera = { cx: number; cy: number; k: number };

/** Camera that shows every point inside a viewport with padding. `k` is pixels per unit. */
export function fit(points: Point[], w: number, h: number, pad: number, maxK = 0.6): Camera {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(maxK, Math.max(1, w - pad * 2) / Math.max(1, x1 - x0), Math.max(1, h - pad * 2) / Math.max(1, y1 - y0));
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k };
}

export function formatKm(units: number) {
  const km = units / 100;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

export function formatDuration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

/** Labelled places. `rank` 1 shows at every zoom, 3 only when zoomed in. */
export const places = (
  [
    ['Mumbai', 72.8692, 19.055, 1], ['Pune', 73.8545, 18.5214, 1], ['Lonavala', 73.4075, 18.752, 1],
    ['Navi Mumbai', 73.0199, 19.0308, 2], ['Panvel', 73.1222, 18.9895, 2], ['Khopoli', 73.3438, 18.7877, 2],
    ['Karjat', 73.3228, 18.9128, 2], ['Alibag', 72.8765, 18.6498, 1], ['Pen', 73.095, 18.7362, 2],
    ['Thane', 72.9702, 19.1943, 2], ['Kalyan', 73.1366, 19.2397, 2], ['Matheran', 73.27, 18.9902, 2],
    ['Uran', 72.9386, 18.8808, 3], ['Rasayani', 73.1804, 18.8979, 3], ['Khalapur', 73.2852, 18.8322, 3],
    ['Khandala', 73.377, 18.759, 3], ['Neral', 73.3181, 19.0266, 3], ['Pali', 73.2198, 18.5416, 3],
    ['Kamshet', 73.5576, 18.7629, 3], ['Talegaon', 73.6729, 18.7337, 2], ['Chakan', 73.8625, 18.7623, 3],
    ['Pimpri-Chinchwad', 73.801, 18.6279, 2],
  ] as [string, number, number, 1 | 2 | 3][]
).map(([name, lon, lat, rank]) => ({ name, rank, ...project(lon, lat) }));
