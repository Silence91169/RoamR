import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { fit, getRoute, type Camera, type Point, type RouteKey } from '@/demo/lib/geo';
import { MapCanvas } from './MapCanvas';

type Props = {
  /** Show a whole route, or a fixed camera. */
  route?: RouteKey;
  /** Several past routes at once. */
  routes?: RouteKey[];
  camera?: Camera;
  dots?: { point: Point; node: ReactNode; key: string }[];
  detailed?: boolean;
  dark?: boolean;
  pad?: number;
  style?: StyleProp<ViewStyle>;
};

/** Non-interactive map preview. */
export function MiniMap({ route, routes, camera, dots, detailed, dark, pad = 14, style }: Props) {
  const theme = useTheme();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const cam = useMemo(
    () => camera ?? (size.w && (route || routes) ? fit((routes ?? [route!]).flatMap((r) => getRoute(r).points), size.w, size.h, pad) : undefined),
    [camera, route, routes, size, pad],
  );
  const win = useMemo(
    () => cam && { x: cam.cx - size.w / 2 / cam.k, y: cam.cy - size.h / 2 / cam.k, w: size.w / cam.k, h: size.h / cam.k, k: cam.k },
    [cam, size],
  );
  return (
    <View
      style={[styles.box, style]}
      onLayout={({ nativeEvent: { layout } }) => setSize({ w: layout.width, h: layout.height })}
    >
      {win && size.w > 0 && <MapCanvas win={win} dark={dark ?? theme.dark} route={route} routes={routes} lite={!detailed} />}
      {win && size.w > 0 && dots?.map(({ point, node, key }) => (
        <View key={key} style={[styles.dot, { left: (point.x - win.x) * win.k, top: (point.y - win.y) * win.k }]}>{node}</View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  dot: { position: 'absolute', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
});
