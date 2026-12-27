import type { ReactNode } from 'react';
import type { Point } from '@/lib/types';

export type Pin = Point & { id: string; node: ReactNode; label: string; onPress?: () => void; /** Where the point is on the drawing. */ at?: 'center' | 'bottom'; z?: number };
export type MapHandle = { fit: (points: Point[]) => void; go: (p: Point) => void };
export type MapProps = {
  route?: [number, number][];
  pins?: Pin[];
  /** Squares someone is somewhere inside of. */
  areas?: (Point & { id: string; radius_m: number })[];
  /** What to show first. */
  show: Point[];
  onPick?: (p: Point) => void;
  /** Space covered by panels. */
  inset?: { top: number; bottom: number };
};

const MUMBAI: Point = { lat: 19.0178, lng: 72.8478 };
export function boundsOf(points: Point[]): [number, number, number, number] {
  const list = points.length ? points : [MUMBAI];
  const lat = list.map((p) => p.lat), lng = list.map((p) => p.lng);
  // Never closer than about a kilometre, even around a single point.
  const pad = 0.006;
  return [Math.min(...lng) - pad, Math.min(...lat) - pad, Math.max(...lng) + pad, Math.max(...lat) + pad];
}
export const lineOf = (route?: [number, number][]) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'LineString' as const, coordinates: route && route.length > 1 ? route : [] } });
export const areasOf = (areas: MapProps['areas'] = []) => ({
  type: 'FeatureCollection' as const,
  features: areas.map(({ lat, lng, radius_m, id }) => ({
    type: 'Feature' as const,
    properties: { id },
    geometry: {
      type: 'Polygon' as const,
      coordinates: [Array.from({ length: 49 }, (_, i) => {
        const a = (i / 48) * 2 * Math.PI, d = radius_m / 111320;
        return [lng + (d * Math.sin(a)) / Math.cos((lat * Math.PI) / 180), lat + d * Math.cos(a)];
      })],
    },
  })),
});
export const paint = (dark: boolean) => ({
  casing: { 'line-color': dark ? '#0B131B' : '#FFFFFF', 'line-width': 9 },
  line: { 'line-color': dark ? '#35D6A0' : '#138A64', 'line-width': 5 },
  area: { 'fill-color': '#0A7CAB', 'fill-opacity': 0.22, 'fill-outline-color': dark ? '#8FD8F7' : '#0A6E98' },
});
/** Used when the map pictures cannot be loaded, so routes and people still show. */
export const plainStyle = (dark: boolean) => ({ version: 8 as const, sources: {}, layers: [{ id: 'land', type: 'background' as const, paint: { 'background-color': dark ? '#16222F' : '#E9F1F6' } }] });
