import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { sign, Txt } from '@/components/Txt';
import { brand, fill, mapPalette } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { duration, km, modes, tripWhen } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import type { SavedTrip } from '@/lib/queries';
import type { Point, Route, Stop, Trip } from '@/lib/types';

/** The shape of the real route, drawn small. With no route yet, dots for the places chosen. */
export function RouteSketch({ route, places, width, height }: { route: Route | null; places: Point[]; width: number; height: number }) {
  const theme = useTheme();
  const colors = mapPalette[theme.dark ? 'dark' : 'light'];
  const line = route?.line.map(([x, y]) => ({ lng: x, lat: y })) ?? [];
  const all = line.length ? line : places;
  if (!all.length) {
    return <View style={{ width, height, backgroundColor: colors.land, alignItems: 'center', justifyContent: 'center' }}><Icon name="route" color={theme.sub} /></View>;
  }
  const squash = Math.cos((all[0].lat * Math.PI) / 180);
  const xs = all.map((p) => p.lng * squash), ys = all.map((p) => -p.lat);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 14;
  const k = Math.min((width - pad * 2) / (x1 - x0 || 1e-6), (height - pad * 2) / (y1 - y0 || 1e-6), 4000);
  const at = (p: Point) => ({ x: width / 2 + (p.lng * squash - (x0 + x1) / 2) * k, y: height / 2 + (-p.lat - (y0 + y1) / 2) * k });
  const d = line.filter((_, i) => i % Math.ceil(line.length / 120) === 0 || i === line.length - 1).map(at).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  return (
    <Svg width={width} height={height} style={{ backgroundColor: colors.land }}>
      {!!d && <Path d={d} stroke={colors.route} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {places.map((p, i) => {
        const { x, y } = at(p);
        const end = i === 0 || i === places.length - 1;
        return <Circle key={i} cx={x} cy={y} r={end ? 5.5 : 4} fill={i === places.length - 1 && i > 0 ? colors.route : colors.land} stroke={colors.route} strokeWidth={3} />;
      })}
    </Svg>
  );
}
export const placesOf = (t: Pick<Trip, 'origin' | 'destination' | 'stops'>) => [t.origin, ...t.stops, t.destination].filter((p) => !!p);

/** A trip's photo through a link that runs out, because covers are private to people who can see the trip. */
export function useCover(path: string | null) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let live = true;
    setUrl(undefined);
    if (path) supabase.storage.from('trip-covers').createSignedUrl(path, 3600).then(({ data }) => { if (live) setUrl(data?.signedUrl); }).catch(() => {});
    return () => { live = false; };
  }, [path]);
  return url;
}

export function TripPicture({ trip, width, height }: { trip: Trip; width: number; height: number }) {
  const url = useCover(trip.cover_path);
  return url
    ? <Image source={url} style={{ width, height }} contentFit="cover" accessibilityLabel={`Photo for ${trip.title}`} transition={150} cachePolicy="memory" />
    : <RouteSketch route={trip.route} places={placesOf(trip)} width={width} height={height} />;
}

const nextStep = (t: SavedTrip) =>
  t.refused ? 'Could not be saved. Open to fix it.' : t.waiting ? 'Saved on this device. It will sync when you are online.'
    : t.status === 'draft' ? (!t.destination ? 'Choose where you are going' : !t.departs_local ? 'Choose when you leave' : 'Ready to publish') : null;

export function TripRow({ trip, onPress, note }: { trip: SavedTrip; onPress: () => void; note?: string }) {
  const theme = useTheme();
  const step = nextStep(trip);
  const way = trip.destination ? `${trip.origin?.area || 'Start not set'} to ${trip.destination.area}` : 'No destination yet';
  return (
    <Press onPress={onPress} scale={0.985} style={styles.row}>
      <View style={styles.thumb}><TripPicture trip={trip} width={92} height={92} /></View>
      <View style={styles.grow}>
        <Txt v="strong" numberOfLines={1}>{trip.title || way}</Txt>
        <Txt v="small" c="sub" numberOfLines={1}>{trip.title ? way : modes[trip.mode].label}</Txt>
        {trip.departs_local && <Txt v="small" numberOfLines={1}>{tripWhen(trip)}</Txt>}
        {(note || step) && <Txt v="small" c={trip.refused ? 'alert' : 'link'} style={styles.bold}>{step ?? note}</Txt>}
      </View>
      <Icon name="right" size={18} color={theme.sub} />
    </Press>
  );
}

/** Green direction sign. This is how a trip looks everywhere it is named. */
export function TripSign({ to, line, value, unit, exits = [], onPress, label }: { to: string; line: string; value?: string; unit?: string; exits?: { name: string; far: string }[]; onPress?: () => void; label?: string }) {
  const narrow = useWindowDimensions().width < 370;
  // Sized by the longest word, so a town's name is never broken in two.
  const word = Math.max(...to.split(/[\s-]+/).map((w) => w.length));
  const long = to.length > 11;
  const board = (
    <View style={styles.edge}>
      <View style={styles.main}>
        <Icon name="ahead" size={30} color="#fff" weight={3} />
        <View style={styles.grow}>
          <Txt c="#fff" numberOfLines={2} style={[styles.town, (long || narrow) && styles.longTown, word > (narrow ? 9 : 14) && styles.longWord]}>{to}</Txt>
          <Txt v="small" c="#fff">{line}</Txt>
        </View>
        {value && <Txt c="#fff" style={[styles.value, narrow && styles.narrowValue]}>{value}<Txt c="#fff" style={styles.unit}> {unit}</Txt></Txt>}
      </View>
      {exits.map((x) => (
        <View key={x.name} style={styles.exit}>
          <Txt v="number" c="#fff" numberOfLines={1} style={styles.grow}>{x.name}</Txt>
          <Txt v="number" c="#fff">{x.far}</Txt>
        </View>
      ))}
    </View>
  );
  return onPress ? <Press onPress={onPress} accessibilityLabel={label} scale={0.985} style={styles.sign}>{board}</Press> : <View style={styles.sign}>{board}</View>;
}

/** The trip as a road with a marker for each place on it. */
export function StopLine({ trip }: { trip: Pick<Trip, 'origin' | 'destination' | 'stops' | 'route'> }) {
  const theme = useTheme();
  const all: (Stop | (Point & { label: string; area: string }))[] = placesOf(trip);
  const legs = trip.route?.legs?.length === all.length - 1 ? trip.route.legs : null;
  let far = 0;
  return (
    <View role="list">
      {all.map((p, i) => {
        if (i) far += legs?.[i - 1].distance_m ?? 0;
        const end = i === 0 || i === all.length - 1;
        return (
          <View key={i} role="listitem" style={styles.stop}>
            <View style={styles.rail}>
              <View style={[styles.road, { backgroundColor: theme.asphalt, top: i ? 0 : 14, bottom: i < all.length - 1 ? 0 : undefined, height: i < all.length - 1 ? undefined : 14 }]} />
              <View style={[styles.mark, { backgroundColor: end ? fill.sign : theme.surface, borderColor: end ? '#fff' : theme.sub }]} />
            </View>
            <View style={styles.grow}>
              <Txt v="strong" numberOfLines={2}>{p.label}</Txt>
              <Txt v="small" c="sub">{i === 0 ? 'Start' : legs ? `${km(far)} from the start, ${duration(legs[i - 1].duration_s)} from the last place` : i === all.length - 1 ? 'Destination' : `Stop ${i}`}</Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export const routeLine = (t: Pick<Trip, 'route' | 'mode' | 'origin' | 'destination'>) =>
  t.route ? `${km(t.route.distance_m)}, about ${duration(t.route.duration_s)}`
    : t.mode === 'transit' ? 'Travel time depends on the timetable' : t.origin && t.destination ? 'Distance and time not available' : 'Choose a start and a destination';

export const markers = {
  end: { width: 22, height: 22, borderRadius: 11, borderWidth: 4, borderColor: '#fff', backgroundColor: fill.sign, boxShadow: '0 1px 4px rgba(0,0,0,0.5)' },
  stop: { width: 16, height: 16, borderRadius: 8, borderWidth: 4, borderColor: fill.sign, backgroundColor: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.5)' },
  me: { width: 24, height: 24, borderRadius: 12, borderWidth: 4, borderColor: '#fff', backgroundColor: brand.roamrBlue, boxShadow: '0 1px 6px rgba(0,0,0,0.6)' },
} as const;

const styles = StyleSheet.create({
  grow: { flex: 1 },
  bold: { fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  thumb: { borderRadius: 12, overflow: 'hidden' },
  sign: { backgroundColor: fill.sign, borderRadius: 16, padding: 5 },
  edge: { borderWidth: 2.5, borderColor: '#fff', borderRadius: 11 },
  main: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  town: { fontFamily: sign.heavy, fontSize: 30, lineHeight: 35, letterSpacing: -0.3 },
  longTown: { fontSize: 23, lineHeight: 28 },
  longWord: { fontSize: 18, lineHeight: 24 },
  narrowValue: { fontSize: 30, lineHeight: 36 },
  value: { fontFamily: sign.heavy, fontSize: 38, lineHeight: 44, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: sign.bold, fontSize: 18, letterSpacing: 0 },
  exit: { flexDirection: 'row', gap: 12, paddingHorizontal: 14, paddingVertical: 8, borderTopWidth: 2, borderColor: 'rgba(255,255,255,0.45)' },
  stop: { flexDirection: 'row', gap: 14, paddingBottom: 18 },
  rail: { width: 20, alignItems: 'center' },
  road: { position: 'absolute', width: 8, top: 0, bottom: 0, marginBottom: -18 },
  mark: { marginTop: 3, width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
});
