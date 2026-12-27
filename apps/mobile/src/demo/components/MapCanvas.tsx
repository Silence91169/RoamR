import { memo } from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text } from 'react-native-svg';
import { brand, mapPalette } from '@/constants/colors';
import { getRoute, layers, places, type RouteKey } from '@/demo/lib/geo';

export type MapWindow = { x: number; y: number; w: number; h: number; k: number };
type Props = { win: MapWindow; dark: boolean; route?: RouteKey; routes?: RouteKey[]; lite?: boolean; /** Shows forest on a lite map too. */ forest?: boolean; ends?: boolean };

const fontFamily = Platform.select({ web: 'system-ui, sans-serif' });

/** Vector base map for one window of the world. Line widths are in screen pixels. */
export const MapCanvas = memo(function MapCanvas({ win, dark, route, routes, lite, forest = !lite, ends = true }: Props) {
  const c = dark ? mapPalette.dark : mapPalette.light;
  const px = 1 / win.k;
  const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const path = route && getRoute(route);
  const start = path?.points[0];
  const end = path?.points[path.points.length - 1];
  const rank = win.k > 0.15 ? 3 : win.k > 0.045 ? 2 : 1;
  const labels = lite ? [] : places.filter((p) => p.rank <= rank && p.x > win.x && p.x < win.x + win.w && p.y > win.y && p.y < win.y + win.h);

  return (
    <Svg width={win.w * win.k} height={win.h * win.k} viewBox={`${win.x} ${win.y} ${win.w} ${win.h}`}>
      <Rect x={win.x} y={win.y} width={win.w} height={win.h} fill={c.land} />
      {/* West of the mapped region is open sea. */}
      {win.x < 0 && <Rect x={win.x} y={win.y} width={-win.x + 1} height={win.h} fill={c.water} />}
      {forest && <Path d={layers.forest} fill={c.forest} />}
      <Path d={lite ? layers.liteWater : layers.water} fill={c.water} fillRule="evenodd" />
      {!lite && win.k > 0.1 && <Path d={layers.minor} stroke={c.minor} strokeWidth={1.4 * px} {...line} />}
      {!lite && win.k > 0.04 && <Path d={layers.primary} stroke={c.primary} strokeWidth={(win.k > 0.12 ? 2.2 : 1.1) * px} {...line} />}
      <Path d={lite ? layers.liteHighway : layers.highway} stroke={c.highway} strokeWidth={(win.k > 0.12 ? 3.4 : 1.6) * px} {...line} />
      {routes?.map((r) => <Path key={r} d={getRoute(r).path} stroke={c.route} strokeWidth={3 * px} {...line} />)}
      {path && (
        <G>
          <Path d={path.path} stroke={c.casing} strokeWidth={(lite ? 6 : 9) * px} {...line} />
          <Path d={path.path} stroke={c.route} strokeWidth={(lite ? 3 : 5) * px} {...line} />
        </G>
      )}
      {ends && start && end && [start, end].map((p, i) => (
        <Circle key={i} cx={p.x} cy={p.y} r={(lite ? 4 : 6) * px} fill={i ? brand.pathGreen : '#fff'} stroke={i ? '#fff' : brand.pathGreen} strokeWidth={2 * px} />
      ))}
      {labels.map((p) => {
        const text = { x: p.x, y: p.y - 9 * px, fontSize: (p.rank === 1 ? 16 : 13.5) * px, fontWeight: p.rank === 1 ? '700' : '600', textAnchor: 'middle', fontFamily } as const;
        return (
          <G key={p.name}>
            <Text {...text} stroke={c.halo} strokeWidth={4 * px} strokeLinejoin="round" fill={c.halo}>{p.name}</Text>
            <Text {...text} fill={c.label}>{p.name}</Text>
          </G>
        );
      })}
    </Svg>
  );
});
