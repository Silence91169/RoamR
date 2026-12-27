import type * as Gl from 'maplibre-gl';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { config } from '@/lib/config';
import { areasOf, boundsOf, lineOf, paint, plainStyle, type MapHandle, type MapProps, type Pin } from './types';

let library: Promise<typeof Gl> | null = null;
const load = () => (library ??= (async () => {
  if (!document.querySelector('link[data-map]')) {
    const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/map/maplibre-gl.css' });
    css.dataset.map = '';
    document.head.append(css);
  }
  const gl = await import('maplibre-gl');
  gl.setWorkerUrl(new URL('/map/maplibre-gl-worker.mjs', location.origin).href);
  return gl;
})().catch((e) => { library = null; throw e; }));

export function TripMap({ route, pins = [], areas, show, onPick, inset = { top: 0, bottom: 0 }, ref }: MapProps & { ref?: Ref<MapHandle> }) {
  const theme = useTheme();
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<Gl.Map | null>(null);
  const [plain, setPlain] = useState(false);
  const [broken, setBroken] = useState(false);
  const now = useRef({ route, areas, onPick, inset, dark: theme.dark });
  now.current = { route, areas, onPick, inset, dark: theme.dark };

  const room = () => ({ top: now.current.inset.top + 48, bottom: now.current.inset.bottom + 48, left: 48, right: 48 });
  useImperativeHandle(ref, () => ({
    fit: (points) => map?.fitBounds(boundsOf(points), { padding: room(), maxZoom: 14, duration: still ? 0 : 600 }),
    go: (p) => map?.easeTo({ center: p, zoom: Math.max(map.getZoom(), 13), duration: still ? 0 : 600, offset: [0, -now.current.inset.bottom / 2] }),
  }), [map, still]);

  useEffect(() => {
    let m: Gl.Map | null = null;
    let gone = false;
    load().then((gl) => {
      if (gone || !box.current) return;
      const dark = now.current.dark;
      m = new gl.Map({
        container: box.current, style: dark ? config.mapStyleDark : config.mapStyleLight, bounds: boundsOf(show), fitBoundsOptions: { padding: room(), maxZoom: 14 },
        attributionControl: { compact: true, customAttribution: 'Routes © openrouteservice.org by HeiGIT' }, pitchWithRotate: false, dragRotate: false,
      });
      m.touchZoomRotate.disableRotation();
      let loaded = false;
      const draw = () => {
        loaded = true;
        const p = paint(now.current.dark);
        if (m!.getSource('route')) return;
        m!.addSource('areas', { type: 'geojson', data: areasOf(now.current.areas) });
        m!.addLayer({ id: 'areas', type: 'fill', source: 'areas', paint: p.area });
        m!.addSource('route', { type: 'geojson', data: lineOf(now.current.route) });
        m!.addLayer({ id: 'route-casing', type: 'line', source: 'route', paint: p.casing, layout: { 'line-cap': 'round', 'line-join': 'round' } });
        m!.addLayer({ id: 'route', type: 'line', source: 'route', paint: p.line, layout: { 'line-cap': 'round', 'line-join': 'round' } });
      };
      m.on('style.load', draw);
      m.on('error', () => { if (!loaded) { loaded = true; setPlain(true); m!.setStyle(plainStyle(now.current.dark)); } });
      m.on('click', (e) => now.current.onPick?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
      setMap(m);
    }).catch(() => setBroken(true));
    return () => { gone = true; m?.remove(); setMap(null); };
    // The theme is part of the map's own drawing, so a change of theme makes a new one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme.dark]);

  // The map's licences need their credit in view, so keep it above whatever covers the bottom of the map.
  useEffect(() => { map?.getContainer().querySelector<HTMLElement>('.maplibregl-ctrl-bottom-right')?.style.setProperty('bottom', `${inset.bottom}px`); }, [map, inset.bottom]);
  useEffect(() => { (map?.getSource('route') as Gl.GeoJSONSource | undefined)?.setData(lineOf(route)); }, [map, route]);
  useEffect(() => { (map?.getSource('areas') as Gl.GeoJSONSource | undefined)?.setData(areasOf(areas)); }, [map, areas]);

  return (
    <View style={[styles.fill, { backgroundColor: theme.dark ? '#16222F' : '#E9F1F6' }]}>
      <div ref={box} style={{ position: 'absolute', inset: 0 }} />
      {map && pins.map((p) => <WebPin key={p.id} map={map} pin={p} />)}
      {(plain || broken) && (
        <View pointerEvents="none" style={[styles.note, { bottom: inset.bottom + 34, backgroundColor: theme.surface }]}>
          <Txt v="caption" c="sub">{broken ? 'The map could not be opened in this browser.' : 'Map pictures could not be loaded. Routes and people still show.'}</Txt>
        </View>
      )}
    </View>
  );
}

function WebPin({ map, pin }: { map: Gl.Map; pin: Pin }) {
  const [el] = useState(() => document.createElement('div'));
  const marker = useRef<Gl.Marker>(null);
  useEffect(() => {
    let gone = false;
    load().then((gl) => {
      if (gone) return;
      marker.current = new gl.Marker({ element: el, anchor: pin.at ?? 'center' }).setLngLat(pin).addTo(map);
      // The drawing inside says what it is.
      el.removeAttribute('aria-label');
      el.removeAttribute('role');
    });
    return () => { gone = true; marker.current?.remove(); };
  }, [map, el, pin.at]);
  useEffect(() => { marker.current?.setLngLat(pin); }, [pin.lat, pin.lng]);
  el.style.zIndex = String(pin.z ?? 1);
  return createPortal(
    pin.onPress
      ? <button type="button" aria-label={pin.label} onClick={(e) => { e.stopPropagation(); pin.onPress!(); }} style={{ all: 'unset', cursor: 'pointer', display: 'flex' }}>{pin.node}</button>
      : <div role="img" aria-label={pin.label} style={{ display: 'flex', pointerEvents: 'none' }}>{pin.node}</div>,
    el,
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  note: { position: 'absolute', alignSelf: 'center', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '86%' },
});
