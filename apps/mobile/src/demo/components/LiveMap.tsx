import { type ComponentRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { mapPalette } from '@/constants/colors';
import { fit, world, type Camera, type Point, type RouteKey } from '@/demo/lib/geo';
import { MapCanvas } from './MapCanvas';

const MIN_K = 0.045;
const MAX_K = 0.9;
const EASE = Easing.bezier(0.77, 0, 0.175, 1);
/** Drawn area relative to the viewport, so a pan has map to move into. */
const OVER_X = 2.2;
const OVER_Y = 1.7;

/** The whole region, shown under the detailed window while the camera zooms out so no bare edge appears. */
const BASE = { x: -world.w * 0.5, y: -world.h * 0.5, w: world.w * 2, h: world.h * 2, k: 0.05 };

export type LiveMapHandle = {
  flyTo: (p: Point, k?: number) => void;
  fitTo: (points: Point[], pad?: number) => void;
  zoomBy: (factor: number) => void;
};
export type MapMarker = { id: string; point: Point; node: ReactNode; z?: number };
type Props = {
  ref?: Ref<LiveMapHandle>;
  initial: Camera;
  markers: MapMarker[];
  route?: RouteKey;
  /** When set, the camera keeps this point centred until the user pans. */
  follow?: Point;
  onUserMove?: () => void;
  /** Called with the new scale once a zoom settles. */
  onScale?: (k: number) => void;
};

type View3 = { cx: SharedValue<number>; cy: SharedValue<number>; k: SharedValue<number>; vw: SharedValue<number>; vh: SharedValue<number> };

const clamp = (v: number, lo: number, hi: number) => {
  'worklet';
  return Math.min(hi, Math.max(lo, v));
};

export function LiveMap({ ref, initial, markers, route, follow, onUserMove, onScale }: Props) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  // The camera the vector layer was last drawn for.
  const [drawn, setDrawn] = useState(initial);
  const [zoomingOut, setZoomingOut] = useState(false);
  const cx = useSharedValue(initial.cx);
  const cy = useSharedValue(initial.cy);
  const k = useSharedValue(initial.k);
  const vw = useSharedValue(0);
  const vh = useSharedValue(0);
  const view: View3 = { cx, cy, k, vw, vh };

  const redraw = useCallback((x: number, y: number, z: number) => setDrawn({ cx: x, cy: y, k: z }), []);
  const settle = useCallback((x: number, y: number, z: number, done?: boolean) => {
    setZoomingOut(false);
    if (done) redraw(x, y, z);
  }, [redraw]);

  useEffect(() => onScale?.(drawn.k), [drawn.k, onScale]);

  // Redraw only when the view is about to leave the drawn area or the zoom has drifted.
  useAnimatedReaction(
    () => {
      const dx = (Math.abs(cx.get() - drawn.cx) * drawn.k) / Math.max(1, vw.get());
      const dy = (Math.abs(cy.get() - drawn.cy) * drawn.k) / Math.max(1, vh.get());
      const z = k.get() / drawn.k;
      return dx > (OVER_X - 1) * 0.36 || dy > (OVER_Y - 1) * 0.36 || z > 1.35 || z < 0.76;
    },
    (stale, before) => {
      if (stale && !before) scheduleOnRN(redraw, cx.get(), cy.get(), k.get());
    },
    [drawn],
  );

  const move = useCallback(
    (to: Camera, ms: number, easing = EASE) => {
      const cfg = { duration: ms, easing };
      if (to.k < k.get() * 0.7) setZoomingOut(true);
      cx.set(withTiming(to.cx, cfg));
      cy.set(withTiming(to.cy, cfg));
      k.set(withTiming(to.k, cfg, (done) => {
        scheduleOnRN(settle, to.cx, to.cy, to.k, done);
      }));
    },
    [cx, cy, k, settle],
  );

  useImperativeHandle(ref, () => ({
    flyTo: (p, zoom) => move({ cx: p.x, cy: p.y, k: zoom ?? Math.max(k.get(), 0.22) }, 600),
    fitTo: (points, pad = 70) => move(fit(points, size.w, size.h, pad), 600),
    zoomBy: (f) => move({ cx: cx.get(), cy: cy.get(), k: clamp(k.get() * f, MIN_K, MAX_K) }, 220),
  }));

  useEffect(() => {
    if (!follow) return;
    cx.set(withTiming(follow.x, { duration: 1000, easing: Easing.linear }));
    cy.set(withTiming(follow.y, { duration: 1000, easing: Easing.linear }));
  }, [follow, cx, cy]);

  const notify = useCallback(() => onUserMove?.(), [onUserMove]);
  const pan = usePanGesture({
    minDistance: 4,
    onActivate: () => {
      'worklet';
      scheduleOnRN(notify);
    },
    onUpdate: (e) => {
      'worklet';
      cx.set(clamp(cx.get() - e.changeX / k.get(), 0, world.w));
      cy.set(clamp(cy.get() - e.changeY / k.get(), 0, world.h));
    },
    onDeactivate: (e) => {
      'worklet';
      const glide = { duration: 420, easing: Easing.out(Easing.cubic) };
      cx.set(withTiming(clamp(cx.get() - (e.velocityX * 0.14) / k.get(), 0, world.w), glide));
      cy.set(withTiming(clamp(cy.get() - (e.velocityY * 0.14) / k.get(), 0, world.h), glide));
    },
  });
  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet';
      scheduleOnRN(notify);
    },
    onUpdate: (e) => {
      'worklet';
      const next = clamp(k.get() * e.scaleChange, MIN_K, MAX_K);
      // Keep the map point under the fingers in place.
      const ox = e.focalX - vw.get() / 2;
      const oy = e.focalY - vh.get() / 2;
      cx.set(cx.get() + ox / k.get() - ox / next);
      cy.set(cy.get() + oy / k.get() - oy / next);
      k.set(next);
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch);

  const surface = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = surface.current as unknown as HTMLElement | null;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      notify();
      const box = el!.getBoundingClientRect();
      const ox = e.clientX - box.left - box.width / 2;
      const oy = e.clientY - box.top - box.height / 2;
      const now = k.get();
      const next = clamp(now * Math.exp(-e.deltaY * 0.0016), MIN_K, MAX_K);
      cx.set(cx.get() + ox / now - ox / next);
      cy.set(cy.get() + oy / now - oy / next);
      k.set(next);
    };
    el?.addEventListener('wheel', wheel, { passive: false });
    return () => el?.removeEventListener('wheel', wheel);
  }, [cx, cy, k, notify]);

  const world2screen = useAnimatedStyle(() => ({
    transform: [
      { translateX: vw.get() / 2 - cx.get() * k.get() },
      { translateY: vh.get() / 2 - cy.get() * k.get() },
      { scale: k.get() },
    ],
  }));

  const win = useMemo(() => {
    const w = (size.w * OVER_X) / drawn.k;
    const h = (size.h * OVER_Y) / drawn.k;
    return { x: drawn.cx - w / 2, y: drawn.cy - h / 2, w, h, k: drawn.k };
  }, [drawn, size]);

  return (
    <View
      style={styles.fill}
      onLayout={({ nativeEvent: { layout } }) => {
        vw.set(layout.width);
        vh.set(layout.height);
        setSize({ w: layout.width, h: layout.height });
      }}
    >
      <GestureDetector gesture={gesture}>
        <View ref={surface} collapsable={false} style={styles.surface}>
          {size.w > 0 && (
            <Animated.View style={[styles.origin, world2screen]}>
              {zoomingOut && <View style={[styles.origin, { left: BASE.x, top: BASE.y, width: BASE.w * BASE.k, height: BASE.h * BASE.k, transform: [{ scale: 1 / BASE.k }] }]}>
                <MapCanvas win={BASE} dark lite forest ends={false} route={route} />
              </View>}
              <View style={[styles.origin, { left: win.x, top: win.y, width: win.w * win.k, height: win.h * win.k, transform: [{ scale: 1 / win.k }] }]}>
                <MapCanvas win={win} dark route={route} />
              </View>
            </Animated.View>
          )}
        </View>
      </GestureDetector>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {size.w > 0 && markers.map((m) => <Marker key={m.id} marker={m} view={view} />)}
      </View>
    </View>
  );
}

function Marker({ marker: { point, node, z = 1 }, view: { cx, cy, k, vw, vh } }: { marker: MapMarker; view: View3 }) {
  const x = useSharedValue(point.x);
  const y = useSharedValue(point.y);
  useEffect(() => {
    // Positions arrive once a second; glide between them.
    x.set(withTiming(point.x, { duration: 1000, easing: Easing.linear }));
    y.set(withTiming(point.y, { duration: 1000, easing: Easing.linear }));
  }, [point.x, point.y, x, y]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: (x.get() - cx.get()) * k.get() + vw.get() / 2 },
      { translateY: (y.get() - cy.get()) * k.get() + vh.get() / 2 },
    ],
  }));
  return <Animated.View pointerEvents="box-none" style={[styles.marker, { zIndex: z }, style]}>{node}</Animated.View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden', backgroundColor: mapPalette.dark.land },
  surface: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  origin: { position: 'absolute', left: 0, top: 0, transformOrigin: '0 0' },
  marker: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
});
