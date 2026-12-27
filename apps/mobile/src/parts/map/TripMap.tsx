import { Camera, GeoJSONSource, Layer, Map, Marker, type CameraRef } from '@maplibre/maplibre-react-native';
import { useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { config } from '@/lib/config';
import { areasOf, boundsOf, lineOf, paint, plainStyle, type MapHandle, type MapProps } from './types';

export function TripMap({ route, pins = [], areas, show, onPick, inset = { top: 0, bottom: 0 }, ref }: MapProps & { ref?: Ref<MapHandle> }) {
  const theme = useTheme();
  const still = useReducedMotion();
  const camera = useRef<CameraRef>(null);
  const [plain, setPlain] = useState(false);
  const padding = { top: inset.top + 48, bottom: inset.bottom + 48, left: 48, right: 48 };
  const colors = paint(theme.dark);
  const line = useMemo(() => lineOf(route), [route]);
  const squares = useMemo(() => areasOf(areas), [areas]);
  // Only the first view: after that the map belongs to the person's fingers.
  const [first] = useState(() => ({ bounds: boundsOf(show), padding }));
  const fallback = useMemo(() => plainStyle(theme.dark), [theme.dark]);

  useImperativeHandle(ref, () => ({
    fit: (points) => camera.current?.fitBounds(boundsOf(points), { padding, duration: still ? 0 : 600 }),
    go: (p) => camera.current?.easeTo({ center: [p.lng, p.lat], zoom: 13, duration: still ? 0 : 600 }),
  }));

  return (
    <View style={StyleSheet.absoluteFill}>
      <Map
        style={styles.fill}
        mapStyle={plain ? fallback : theme.dark ? config.mapStyleDark : config.mapStyleLight}
        touchRotate={false}
        touchPitch={false}
        attribution
        attributionPosition={{ bottom: inset.bottom + 8, right: 8 }}
        logo={false}
        onDidFailLoadingMap={() => setPlain(true)}
        onPress={(e) => { const [lng, lat] = e.nativeEvent.lngLat; onPick?.({ lat, lng }); }}
      >
        <Camera ref={camera} initialViewState={first} maxZoom={18} />
        <GeoJSONSource id="areas" data={squares}><Layer id="areas-fill" type="fill" paint={colors.area} /></GeoJSONSource>
        <GeoJSONSource id="route" data={line}>
          <Layer id="route-casing" type="line" paint={colors.casing} layout={{ 'line-cap': 'round', 'line-join': 'round' }} />
          <Layer id="route-line" type="line" paint={colors.line} layout={{ 'line-cap': 'round', 'line-join': 'round' }} />
        </GeoJSONSource>
        {[...pins].sort((a, b) => (a.z ?? 1) - (b.z ?? 1)).map((p) => (
          <Marker key={p.id} id={p.id} lngLat={[p.lng, p.lat]} anchor={p.at ?? 'center'}>
            {p.onPress ? <Press onPress={p.onPress} accessibilityLabel={p.label}>{p.node}</Press> : <View accessible accessibilityLabel={p.label}>{p.node}</View>}
          </Marker>
        ))}
      </Map>
      <Txt v="caption" c="sub" pointerEvents="none" style={[styles.credit, { bottom: inset.bottom + 8 }]}>© OpenStreetMap, © openrouteservice.org by HeiGIT</Txt>
      {plain && (
        <View pointerEvents="none" style={[styles.note, { bottom: inset.bottom + 34, backgroundColor: theme.surface }]}>
          <Txt v="caption" c="sub">Map pictures could not be loaded. Routes and people still show.</Txt>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  credit: { position: 'absolute', left: 10, fontSize: 11 },
  note: { position: 'absolute', alignSelf: 'center', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '86%' },
});
