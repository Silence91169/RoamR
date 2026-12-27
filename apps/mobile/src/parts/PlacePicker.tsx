import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { explain } from '@/lib/api';
import { nameOf, searchPlaces } from '@/lib/geo';
import { allowLocation, locationSettings } from '@/lib/location';
import type { Place, Point } from '@/lib/types';
import { Row } from './Controls';
import { TripMap } from './map/TripMap';
import type { MapHandle } from './map/types';
import { Header, Note, TextAction } from './Screen';

/** Full-screen: search for a place, or put a pin on the map. */
export function PlacePicker({ title, near, value, onDone, onClose, byPin }: { title: string; near?: Point | null; value: Place | null; onDone: (p: Place) => void; onClose: () => void; byPin?: boolean }) {
  const theme = useTheme();
  const map = useRef<MapHandle>(null);
  const [text, setText] = useState('');
  const [found, setFound] = useState<Place[] | null>(null);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [place, setPlace] = useState<Place | null>(value);
  const [area, setArea] = useState('');
  const [denied, setDenied] = useState(false);
  const turn = useRef(0);

  useEffect(() => {
    const query = text.trim();
    const mine = ++turn.current;
    if (query.length < 3) { setFound(null); setProblem(undefined); return; }
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const list = await searchPlaces(query, near ?? undefined);
        if (mine === turn.current) { setFound(list); setProblem(undefined); }
      } catch (e) { if (mine === turn.current) { setFound(null); setProblem(explain(e)); } } finally { if (mine === turn.current) setBusy(false); }
    }, 400);
    return () => clearTimeout(id);
  }, [text, near]);

  const pin = async (p: Point) => {
    turn.current++;
    setFound(null);
    setText('');
    const at = { lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) };
    // Shown at once; the name follows if the lookup works.
    setPlace({ ...at, label: 'Dropped pin', area: '' });
    const mine = turn.current;
    const named = await nameOf(at).catch(() => undefined);
    if (named && mine === turn.current) setPlace({ ...at, label: named.label, area: named.area });
  };
  const here = async () => {
    if (!(await allowLocation())) { setDenied(true); return; }
    setDenied(false);
    try {
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const p = { lat: coords.latitude, lng: coords.longitude };
      map.current?.go(p);
      pin(p);
    } catch { setProblem('Your location could not be read. Search for the place, or tap it on the map.'); }
  };

  const listing = found || problem || busy;
  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <Header title={title} right={<TextAction label="Cancel" onPress={onClose} />} />
      <View style={styles.search}>
        <Field label={byPin ? 'Search, or tap the exact spot on the map' : 'Search for a town, address or landmark'} value={text} onChangeText={setText} autoFocus={!byPin} autoCorrect={false} returnKeyType="search" />
      </View>
      <View style={styles.page}>
        <TripMap ref={map} show={place ? [place] : near ? [near] : []} pins={place ? [{ ...place, id: 'place', at: 'bottom', label: place.label, node: <Icon name="pin" size={40} color="#fff" solid="#0B6E4F" weight={1.6} /> }] : []} onPick={pin} />
        {listing && (
          <View style={[styles.results, { backgroundColor: theme.surface }]} aria-live="polite">
            {problem ? <Note tone="alert">{problem}</Note> : busy && !found ? <Txt v="small" c="sub">Searching</Txt>
              : found?.length ? found.map((p, i) => <Row key={i} icon="pin" title={p.label} sub={p.area} right={null} onPress={() => { turn.current++; setPlace(p); setFound(null); setText(''); setProblem(undefined); map.current?.go(p); }} />)
                : <Txt v="small" c="sub">Nothing found for “{text.trim()}”. Try a nearby town, or tap the place on the map.</Txt>}
          </View>
        )}
      </View>
      <View style={[styles.foot, { borderColor: theme.border }]}>
        {denied && <Note tone="alert" action={locationSettings ? 'Open settings' : undefined} onPress={locationSettings ?? undefined}>Location is turned off for RoamR. {locationSettings ? 'Allow it in settings, or search instead.' : 'Allow it in your browser’s site settings, or search instead.'}</Note>}
        {place ? (
          <>
            <Txt v="strong" numberOfLines={2}>{place.label}</Txt>
            {place.area
              ? <Txt v="small" c="sub">People who find this trip see only “{place.area}”.</Txt>
              : <Field label="Town or area (this is what other people see)" value={area} onChangeText={setArea} maxLength={80} />}
          </>
        ) : <Button kind="tonal" icon="locate" label="Use where I am now" onPress={here} />}
        <Button label="Use this place" disabled={!place} onPress={() => place && onDone({ ...place, area: place.area || area.trim() })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  search: { paddingHorizontal: 20, paddingBottom: 12 },
  results: { position: 'absolute', top: 0, left: 12, right: 12, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8, boxShadow: '0 6px 18px rgba(0,0,0,0.25)' },
  foot: { padding: 20, gap: 10, borderTopWidth: 1 },
});
