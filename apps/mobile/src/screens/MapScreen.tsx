import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { TravelerRow, useDistance } from '@/components/Cards';
import { MeDot, PersonDot } from '@/components/Dots';
import { goBack } from '@/components/Header';
import { Icon, type IconName } from '@/components/Icon';
import { LiveMap, type LiveMapHandle, type MapMarker } from '@/components/LiveMap';
import { Press } from '@/components/Press';
import { SosButton } from '@/components/SosButton';
import { Txt } from '@/components/Txt';
import { brand, darkTheme as night } from '@/constants/colors';
import { FRIENDS, ME, person, positionOf, TRAVELERS, type Person } from '@/data/people';
import { distance, formatDuration, getRoute, places, type RouteKey } from '@/lib/geo';
import { LIVE_GROUP, useApp } from '@/store/useApp';

type Mode = 'solo' | 'crew';
const PEEK = 74;
const FULL = 420;

export function MapScreen() {
  const params = useLocalSearchParams<{ who?: string; route?: string; search?: string; sos?: string; group?: string }>();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const map = useRef<LiveMapHandle>(null);
  const t = useApp((s) => s.t);
  const sosActive = useApp((s) => s.sos);
  const { sharing } = useApp((s) => s.settings);
  const toggle = useApp((s) => s.toggle);
  const group = useApp((s) => s.groups.find((g) => g.id === (params.group ?? LIVE_GROUP)));
  const crew = useMemo(() => (group?.members ?? []).map(person), [group?.members]);
  const inCrew = (id: string) => crew.some((p) => p.id === id);
  const [mode, setMode] = useState<Mode>(params.group || (params.who && inCrew(params.who)) ? 'crew' : 'solo');
  const [picked, setPicked] = useState<string | undefined>(params.who);
  const [follow, setFollow] = useState(!params.who && !params.route);
  const [searching, setSearching] = useState(params.search === '1');
  const [query, setQuery] = useState('');

  const route = (params.route ?? ME.route) as RouteKey;
  const viewingRoute = !!params.route;
  const people = mode === 'crew' ? crew : TRAVELERS;
  const me = useMemo(() => positionOf(ME, t), [t]);

  const pick = (id: string) => {
    if (inCrew(id)) setMode('crew');
    else if (id !== 'me') setMode('solo');
    setPicked(id);
    setFollow(false);
    const p = positionOf(person(id), t);
    // Sit a little above centre so the card does not cover the dot.
    map.current?.flyTo({ x: p.x, y: p.y + 260 }, 0.26);
  };

  // Frame whatever the screen was opened for, once the map has a size.
  useEffect(() => {
    const id = setTimeout(() => {
      if (params.route) map.current?.fitTo(getRoute(route).points, 60);
      else if (params.who) pick(params.who);
      else if (params.group) showCrew();
    }, 80);
    return () => clearTimeout(id);
    // Runs once per opening; the params do not change afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showCrew = () => {
    setMode('crew');
    setPicked(undefined);
    setFollow(false);
    map.current?.fitTo([me, ...crew.map((f) => positionOf(f, t))], 90);
  };
  const showSolo = () => {
    setMode('solo');
    setPicked(undefined);
    setFollow(true);
    map.current?.flyTo(me, 0.2);
  };

  const markers: MapMarker[] = [
    ...people.map((p) => ({
      id: p.id,
      point: positionOf(p, t),
      z: p.id === picked ? 5 : 1,
      node: <PersonDot who={p} crew={mode === 'crew'} selected={p.id === picked} sos={p.id === 'aman' && params.sos === '1'} onPress={() => pick(p.id)} />,
    })),
    { id: 'me', point: me, z: 3, node: <MeDot sos={sosActive} /> },
  ];

  const q = query.trim().toLowerCase();
  const hits = searching
    ? [
        ...places.filter((p) => !q || p.name.toLowerCase().includes(q)).slice(0, 5).map((p) => ({
          key: p.name, label: p.name, icon: 'pin' as IconName, go: () => { setFollow(false); map.current?.flyTo(p, 0.14); },
        })),
        ...[...FRIENDS, ...TRAVELERS].filter((p) => q && p.name.toLowerCase().includes(q)).map((p) => ({
          key: p.id, label: p.name, icon: 'user' as IconName, go: () => pick(p.id),
        })),
      ]
    : [];

  const trip = getRoute(route);
  const summary = viewingRoute
    ? { title: route.replace('-', ' to '), sub: `${trip.km} km, about ${formatDuration(trip.min)}` }
    : mode === 'crew'
      ? { title: group?.name ?? 'My crew', sub: `${crew.filter((f) => !f.offline).length} of ${crew.length} friends moving now` }
      : { title: `${TRAVELERS.length} travelers around you`, sub: `${TRAVELERS.filter((p) => distance(positionOf(p, t), me) <= 500).length} within 5 km` };

  return (
    <View style={styles.page}>
      <LiveMap
        ref={map}
        initial={{ cx: me.x, cy: me.y, k: 0.2 }}
        markers={markers}
        route={route}
        follow={follow ? me : undefined}
        onUserMove={() => setFollow(false)}
      />

      <View pointerEvents="box-none" style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <View style={styles.bar}>
          <Press onPress={searching ? () => setSearching(false) : goBack} accessibilityLabel="Back" style={styles.icon}>
            <Icon name="left" color="#fff" />
          </Press>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => setSearching(true)}
            autoFocus={params.search === '1'}
            placeholder="Search places, people..."
            placeholderTextColor={night.sub}
            accessibilityLabel="Search places and people"
            style={styles.input}
          />
          {searching && (
            <Press onPress={() => { setQuery(''); setSearching(false); }} accessibilityLabel="Clear search" style={styles.icon}>
              <Icon name="close" size={18} color="#fff" />
            </Press>
          )}
        </View>
        {searching ? (
          <View style={styles.results}>
            {hits.map((h) => (
              <Press key={h.key} scale={0.99} style={styles.hit} onPress={() => { h.go(); setSearching(false); setQuery(''); }}>
                <Icon name={h.icon} size={18} color={night.sub} />
                <Txt c="#fff">{h.label}</Txt>
              </Press>
            ))}
            {!hits.length && <Txt v="small" c={night.sub} style={styles.none}>No match. Try Lonavala, Karjat or Priya.</Txt>}
          </View>
        ) : (
          <View role="tablist" style={styles.modes}>
            <ModeTab label="Nearby" on={mode === 'solo'} onPress={showSolo} />
            <ModeTab label="My crew" on={mode === 'crew'} onPress={showCrew} />
          </View>
        )}
        {!sharing && !searching && (
          <Press onPress={() => toggle('sharing')} style={styles.hidden}>
            <Txt v="small" c={brand.deepNight} style={styles.bold}>Your location is hidden. Tap to share it.</Txt>
          </Press>
        )}
      </View>

      {!searching && !(picked && height < 720) && (
        <View style={[styles.controls, { top: insets.top + 124 }]}>
          <View style={styles.zoom}>
            <Press onPress={() => map.current?.zoomBy(1.7)} accessibilityLabel="Zoom in" style={styles.icon}><Icon name="plus" color="#fff" /></Press>
            <View style={styles.rule} />
            <Press onPress={() => map.current?.zoomBy(1 / 1.7)} accessibilityLabel="Zoom out" style={styles.icon}><Icon name="minus" color="#fff" /></Press>
          </View>
          <Press
            onPress={() => { setPicked(undefined); setFollow(true); map.current?.flyTo(me, 0.24); }}
            accessibilityLabel="Center on me"
            style={[styles.icon, styles.solo]}
          >
            <Icon name="locate" color={follow ? brand.roamrBlue : '#fff'} />
          </Press>
        </View>
      )}

      <PeopleSheet people={people} title={summary.title} sub={summary.sub} onPick={pick} bottom={insets.bottom}>
        <SosButton />
        {picked && picked !== 'me' && (
          <PersonCard key={picked} who={person(picked)} group={mode === 'crew' ? group?.id : undefined} sos={picked === 'aman' && params.sos === '1'} onClose={() => setPicked(undefined)} />
        )}
      </PeopleSheet>
      <Txt v="caption" c="rgba(255,255,255,0.55)" style={[styles.credit, { bottom: PEEK + insets.bottom + 6 }]}>© OpenStreetMap, Overture</Txt>
    </View>
  );
}

function ModeTab({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Press role="tab" aria-selected={on} onPress={onPress} style={[styles.mode, on && styles.modeOn]}>
      <Txt v="small" c={on ? brand.deepNight : '#fff'} style={styles.bold}>{label}</Txt>
    </Press>
  );
}

function PersonCard({ who, group, sos, onClose }: { who: Person; group?: string; sos: boolean; onClose: () => void }) {
  const away = useDistance(who);
  const { connected, connect, say } = useApp();
  const on = connected.includes(who.id);
  return (
    <View style={styles.person}>
      <View style={styles.personRow}>
        <Avatar name={who.name} size={48} status={who.offline ? 'offline' : 'online'} />
        <View style={styles.grow}>
          <Txt v="heading" c="#fff">{sos ? `${who.name} needs help` : who.name}</Txt>
          <Txt v="small" c={night.sub}>{who.offline ? `${who.offline}, ${away} back` : `${away} away`}</Txt>
        </View>
        <Press onPress={onClose} accessibilityLabel="Close" style={styles.icon}><Icon name="close" size={18} color={night.sub} /></Press>
      </View>
      <Txt v="small" c="#fff">{who.trip}. {who.note}.</Txt>
      {group ? (
        <Button small kind={sos ? 'primary' : 'outline'} label={sos ? 'Reply to Aman' : 'Message in group'} onPress={() => router.push(`/chat/${group}`)} />
      ) : (
        <Button
          small
          kind={on ? 'quiet' : 'outline'}
          label={on ? 'Connected' : 'Connect'}
          onPress={() => {
            connect(who.id);
            say(on ? `Disconnected from ${who.name}` : `You and ${who.name} are connected`);
          }}
        />
      )}
    </View>
  );
}

const SPRING = { duration: 320, dampingRatio: 0.85 };

function PeopleSheet({ people, title, sub, onPick, bottom, children }: {
  people: Person[]; title: string; sub: string; onPick: (id: string) => void; bottom: number; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const travel = FULL - PEEK;
  const y = useSharedValue(travel);
  const toggle = (next: boolean) => {
    setOpen(next);
    y.set(withSpring(next ? 0 : travel, SPRING));
  };
  const pan = usePanGesture({
    activeOffsetY: [-6, 6],
    onUpdate: (e) => {
      'worklet';
      y.set(Math.min(travel, Math.max(0, y.get() + e.changeY)));
    },
    onDeactivate: (e) => {
      'worklet';
      const next = Math.abs(e.velocityY) > 400 ? e.velocityY < 0 : y.get() < travel / 2;
      y.set(withSpring(next ? 0 : travel, { ...SPRING, velocity: e.velocityY }));
      scheduleOnRN(setOpen, next);
    },
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View pointerEvents="box-none" style={[styles.sheetHost, slide]}>
      <View pointerEvents="box-none" style={styles.above}>{!open && children}</View>
      <View style={[styles.sheet, { height: FULL + bottom }]}>
        <GestureDetector gesture={pan}>
          <View collapsable={false}>
            <Press scale={1} onPress={() => toggle(!open)} aria-expanded={open} style={styles.handleArea}>
              <View style={styles.handle} />
              <View style={styles.sheetHead}>
                <View style={styles.grow}>
                  <Txt v="strong" c="#fff">{title}</Txt>
                  <Txt v="caption" c={night.sub}>{sub}</Txt>
                </View>
                <Icon name={open ? 'down' : 'up'} color={night.sub} size={20} />
              </View>
            </Press>
          </View>
        </GestureDetector>
        <ScrollView aria-hidden={!open} pointerEvents={open ? 'auto' : 'none'} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 16 }}>
          {people.map((p) => (
            <TravelerRow key={p.id} who={p} onPress={() => { toggle(false); onPick(p.id); }} />
          ))}
        </ScrollView>
      </View>
    </Animated.View>
  );
}

const glass = 'rgba(15,25,35,0.88)';
const styles = StyleSheet.create({
  // `clip` stops browsers scrolling the closed sheet into view on focus.
  page: { flex: 1, backgroundColor: brand.deepNight, overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden' },
  grow: { flex: 1 },
  bold: { fontWeight: '600' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 16, gap: 10 },
  bar: { height: 50, borderRadius: 100, backgroundColor: glass, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, height: 44, color: '#fff', fontSize: 16 },
  results: { backgroundColor: '#1A2635', borderRadius: 16, paddingVertical: 6 },
  hit: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingHorizontal: 16 },
  none: { padding: 16 },
  modes: { alignSelf: 'center', flexDirection: 'row', backgroundColor: glass, borderRadius: 100, padding: 4 },
  hidden: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', backgroundColor: '#fff', borderRadius: 100, paddingHorizontal: 18 },
  mode: { height: 44, paddingHorizontal: 20, borderRadius: 100, justifyContent: 'center' },
  modeOn: { backgroundColor: '#fff' },
  controls: { position: 'absolute', right: 16, gap: 10 },
  zoom: { backgroundColor: glass, borderRadius: 14 },
  rule: { height: 1, backgroundColor: night.border, marginHorizontal: 10 },
  solo: { backgroundColor: glass, borderRadius: 14 },
  sheetHost: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  above: { paddingHorizontal: 16, paddingBottom: 14, gap: 12, alignItems: 'flex-end' },
  sheet: { backgroundColor: '#1A2635', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
  handleArea: { height: PEEK, paddingHorizontal: 20, paddingTop: 8 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: '#4A5C70' },
  sheetHead: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  person: { alignSelf: 'stretch', backgroundColor: '#1A2635', borderRadius: 18, padding: 16, gap: 12 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  credit: { position: 'absolute', left: 16, fontSize: 10 },
});
