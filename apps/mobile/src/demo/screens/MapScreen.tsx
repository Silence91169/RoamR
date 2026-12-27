import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Avatar, AvatarStack } from '@/demo/components/Avatar';
import { Button } from '@/components/Button';
import { TravelerRow, useDistance } from '@/demo/components/Cards';
import { DemoTag } from '@/demo/components/Demo';
import { MeDot, PersonDot, SosRings } from '@/demo/components/Dots';
import { goBack } from '@/demo/components/Header';
import { Icon, type IconName } from '@/components/Icon';
import { LiveMap, type LiveMapHandle, type MapMarker } from '@/demo/components/LiveMap';
import { Press } from '@/components/Press';
import { SosButton } from '@/demo/components/SosButton';
import { Txt } from '@/components/Txt';
import { brand, darkTheme as night, fill } from '@/constants/colors';
import { FRIENDS, ME, person, positionOf, TRAVELERS, vehicles, type Person } from '@/demo/data/people';
import { distance, formatDuration, getRoute, places, type RouteKey } from '@/demo/lib/geo';
import { LIVE_GROUP, useApp } from '@/demo/store/useApp';

type Mode = 'solo' | 'crew';
const START = 0.28;
const PEEK = 88;
const ROW = 70;

export function MapScreen() {
  const params = useLocalSearchParams<{ who?: string; route?: string; search?: string; sos?: string; group?: string }>();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const short = height < 700;
  const map = useRef<LiveMapHandle>(null);
  const t = useApp((s) => s.t);
  const sosActive = useApp((s) => s.sos);
  const { sharing } = useApp((s) => s.settings);
  const toggle = useApp((s) => s.toggle);
  const say = useApp((s) => s.say);
  const group = useApp((s) => s.groups.find((g) => g.id === (params.group ?? LIVE_GROUP)));
  const crew = useMemo(() => (group?.members ?? []).map(person), [group?.members]);
  const inCrew = (id: string) => crew.some((p) => p.id === id);
  const [mode, setMode] = useState<Mode>(params.group || (params.who && inCrew(params.who)) ? 'crew' : 'solo');
  const [picked, setPicked] = useState<string | undefined>(params.who);
  const [follow, setFollow] = useState(!params.who && !params.route);
  const [searching, setSearching] = useState(params.search === '1');
  const [query, setQuery] = useState('');
  const [scale, setScale] = useState(START);
  const far = scale < (mode === 'crew' ? 0.075 : 0.14);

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
    map.current?.flyTo({ x: p.x, y: p.y + (short ? 350 : 230) }, 0.3);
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
    map.current?.flyTo(me, START);
  };

  const markers: MapMarker[] = [
    ...people.map((p) => ({
      id: p.id,
      point: positionOf(p, t),
      z: p.id === picked ? 5 : 1,
      node: <PersonDot who={p} crew={mode === 'crew'} small={far} selected={p.id === picked} sos={p.id === 'aman' && params.sos === '1'} onPress={() => pick(p.id)} />,
    })),
    ...(sosActive ? [{ id: 'rings', point: me, z: 0, node: <SosRings /> }] : []),
    { id: 'me', point: me, z: 3, node: <MeDot sos={sosActive} hidden={!sharing} /> },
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
        initial={{ cx: me.x, cy: me.y, k: START }}
        markers={markers}
        route={route}
        follow={follow ? me : undefined}
        onScale={setScale}
        onUserMove={() => setFollow(false)}
      />

      {!picked && <Txt v="caption" c="rgba(255,255,255,0.72)" style={[styles.credit, { bottom: PEEK + insets.bottom + 6 }]}>© OpenStreetMap, Overture</Txt>}

      <View pointerEvents="box-none" style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <View style={styles.bar}>
          <Press onPress={searching ? () => setSearching(false) : goBack} accessibilityLabel="Back" style={styles.icon}>
            <Icon name="left" color="#fff" size={24} />
          </Press>
          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => setSearching(true)}
            autoFocus={params.search === '1'}
            placeholder={width < 370 ? 'Search' : 'Search places or people'}
            placeholderTextColor={night.sub}
            accessibilityLabel="Search places and people"
            style={styles.input}
          />
          {searching ? (
            <Press onPress={() => { setQuery(''); setSearching(false); }} accessibilityLabel="Clear search" style={styles.icon}>
              <Icon name="close" size={20} color="#fff" />
            </Press>
          ) : (
            <View style={styles.demo}><DemoTag /></View>
          )}
        </View>
        {searching ? (
          <View style={styles.results}>
            {hits.map((h) => (
              <Press key={h.key} scale={0.99} style={styles.hit} onPress={() => { h.go(); setSearching(false); setQuery(''); }}>
                <Icon name={h.icon} size={20} color={night.sub} />
                <Txt c="#fff">{h.label}</Txt>
              </Press>
            ))}
            {!hits.length && <Txt v="small" c={night.sub} style={styles.none}>No match. Try Lonavala, Karjat or Priya.</Txt>}
          </View>
        ) : (
          <View role="tablist" style={styles.modes}>
            <ModeTab label="Nearby" n={TRAVELERS.length} tint={fill.traveler} on={mode === 'solo'} onPress={showSolo} />
            <ModeTab label="My crew" n={crew.length} tint={fill.crew} on={mode === 'crew'} onPress={showCrew} />
          </View>
        )}
      </View>

      <PeopleSheet people={people} title={summary.title} sub={summary.sub} onPick={pick} bottom={insets.bottom}>
        {!searching && (
          <View pointerEvents="box-none" style={styles.dock}>
            {picked && short ? <View /> : <Press
              onPress={() => { toggle('sharing'); say(sharing ? 'Your location is hidden from everyone' : 'Your crew and nearby travelers can see you again'); }}
              accessibilityLabel={sharing ? 'Sharing your location. Tap to hide it' : 'Your location is hidden. Tap to share it'}
              style={[styles.state, !sharing && styles.stateOff]}
            >
              <Icon name={sharing ? 'eye' : 'hidden'} size={20} color={sharing ? night.live : brand.deepNight} weight={2.2} />
              <Txt v="small" c={sharing ? '#fff' : brand.deepNight} style={styles.bold}>{sharing ? 'Visible to others' : 'You are hidden'}</Txt>
            </Press>}
            <View pointerEvents="box-none" style={styles.controls}>
              {!picked && height >= 600 && (
                <View style={styles.zoom}>
                  <Press onPress={() => map.current?.zoomBy(1.7)} accessibilityLabel="Zoom in" style={styles.control}><Icon name="plus" color="#fff" /></Press>
                  <View style={styles.rule} />
                  <Press onPress={() => map.current?.zoomBy(1 / 1.7)} accessibilityLabel="Zoom out" style={styles.control}><Icon name="minus" color="#fff" /></Press>
                </View>
              )}
              {!(picked && short) && <Press
                onPress={() => { setPicked(undefined); setFollow(true); map.current?.flyTo(me, START); }}
                accessibilityLabel="Center on me"
                style={[styles.control, styles.solo, follow && styles.following]}
              >
                <Icon name="locate" size={24} color={follow ? brand.deepNight : '#fff'} />
              </Press>}
              <SosButton />
            </View>
          </View>
        )}
        {picked && picked !== 'me' && !searching && (
          <PersonCard key={picked} who={person(picked)} group={mode === 'crew' ? group?.id : undefined} sos={picked === 'aman' && params.sos === '1'} onClose={() => setPicked(undefined)} />
        )}
      </PeopleSheet>
    </View>
  );
}

function ModeTab({ label, n, tint, on, onPress }: { label: string; n: number; tint: string; on: boolean; onPress: () => void }) {
  return (
    <Press role="tab" aria-selected={on} accessibilityLabel={label} onPress={onPress} style={[styles.mode, on && { backgroundColor: tint }]}>
      {!on && <View style={[styles.key, { backgroundColor: tint }]} />}
      <Txt v="small" c="#fff" style={styles.bold}>{label}</Txt>
      <Txt v="small" c={on ? '#fff' : night.sub} style={styles.bold}>{n}</Txt>
    </Press>
  );
}

function PersonCard({ who, group, sos, onClose }: { who: Person; group?: string; sos: boolean; onClose: () => void }) {
  const away = useDistance(who);
  const { connected, connect, say } = useApp();
  const on = connected.includes(who.id);
  return (
    <View style={[styles.person, sos && styles.personSos]}>
      <View style={styles.personRow}>
        <Avatar name={who.name} size={54} status={who.offline ? 'offline' : 'online'} />
        <View style={styles.grow}>
          <Txt v="heading" c="#fff">{sos ? `${who.name} needs help` : who.name}</Txt>
          <Txt v="small" c={night.sub}>{who.offline ? `${who.offline}, ${away} back` : `${away} away, ${vehicles[who.by].toLowerCase()}`}</Txt>
        </View>
        <Press onPress={onClose} accessibilityLabel="Close" style={styles.icon}><Icon name="close" size={18} color={night.sub} /></Press>
      </View>
      <Txt v="small" c="#fff">{sos ? 'This alert is simulated. Reply to see how the crew sorts it out.' : `${who.trip}. ${who.note}.`}</Txt>
      {group ? (
        <Button small icon="chat" label={sos ? 'Reply to Aman' : 'Message in group'} onPress={() => router.push(`/chat/${group}`)} />
      ) : (
        <Button
          small
          kind={on ? 'quiet' : 'primary'}
          icon={on ? 'check' : 'plus'}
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
  const { height, width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  // Only as tall as the list needs, so a small crew does not open an empty drawer.
  const full = Math.min(PEEK + people.length * ROW + 20, Math.round(height * 0.6));
  const travel = full - PEEK;
  // 0 is open and 1 is closed, so the drawer stays put when its height changes.
  const shut = useSharedValue(1);
  const toggle = (next: boolean) => {
    setOpen(next);
    shut.set(withSpring(next ? 0 : 1, SPRING));
  };
  const pan = usePanGesture({
    activeOffsetY: [-6, 6],
    onUpdate: (e) => {
      'worklet';
      shut.set(Math.min(1, Math.max(0, shut.get() + e.changeY / travel)));
    },
    onDeactivate: (e) => {
      'worklet';
      const next = Math.abs(e.velocityY) > 400 ? e.velocityY < 0 : shut.get() < 0.5;
      shut.set(withSpring(next ? 0 : 1, { ...SPRING, velocity: e.velocityY / travel }));
      scheduleOnRN(setOpen, next);
    },
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: shut.get() * travel }] }));
  return (
    <Animated.View pointerEvents="box-none" style={[styles.sheetHost, slide]}>
      <View pointerEvents="box-none" style={styles.above}>{!open && children}</View>
      <View style={[styles.sheet, { height: full + bottom }]}>
        <GestureDetector gesture={pan}>
          <View collapsable={false}>
            <Press scale={1} onPress={() => toggle(!open)} aria-expanded={open} style={styles.handleArea}>
              <View style={styles.handle} />
              <View style={styles.sheetHead}>
                <View style={styles.grow}>
                  <Txt v="heading" c="#fff" numberOfLines={1}>{title}</Txt>
                  <Txt v="small" c={night.sub} numberOfLines={1}>{sub}</Txt>
                </View>
                {!open && width >= 400 && <AvatarStack names={people.map((p) => p.name)} max={3} />}
                <Icon name={open ? 'down' : 'up'} color={night.sub} size={20} />
              </View>
            </Press>
          </View>
        </GestureDetector>
        <ScrollView showsVerticalScrollIndicator={false} aria-hidden={!open} pointerEvents={open ? 'auto' : 'none'} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 16 }}>
          {people.map((p) => (
            <TravelerRow key={p.id} who={p} onPress={() => { toggle(false); onPick(p.id); }} />
          ))}
        </ScrollView>
      </View>
    </Animated.View>
  );
}

const panel = 'rgba(26,40,56,0.96)';
const lift = '0 4px 14px rgba(0,0,0,0.32)';
const styles = StyleSheet.create({
  // `clip` stops browsers scrolling the closed sheet into view on focus.
  page: { flex: 1, backgroundColor: brand.deepNight, overflow: (Platform.OS === 'web' ? 'clip' : 'hidden') as 'hidden' },
  grow: { flex: 1 },
  bold: { fontWeight: '700' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 14, gap: 10 },
  bar: { height: 54, borderRadius: 16, backgroundColor: panel, boxShadow: lift, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 },
  demo: { paddingHorizontal: 8 },
  icon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, height: 46, color: '#fff', fontSize: 16, borderRadius: 10 },
  results: { backgroundColor: night.surface, borderRadius: 16, paddingVertical: 6, boxShadow: lift },
  hit: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, paddingHorizontal: 16 },
  none: { padding: 16 },
  modes: { flexDirection: 'row', backgroundColor: panel, boxShadow: lift, borderRadius: 14, padding: 4, gap: 4 },
  mode: { flex: 1, height: 44, borderRadius: 11, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' },
  key: { width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderColor: '#fff' },
  dock: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  state: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: 14, paddingHorizontal: 14, backgroundColor: panel, boxShadow: lift, marginBottom: 14 },
  stateOff: { backgroundColor: '#fff' },
  controls: { gap: 10, alignItems: 'center' },
  control: { width: 50, height: 48, alignItems: 'center', justifyContent: 'center' },
  zoom: { backgroundColor: panel, borderRadius: 14, boxShadow: lift },
  rule: { height: 1, backgroundColor: night.border, marginHorizontal: 10 },
  solo: { height: 50, backgroundColor: panel, borderRadius: 14, boxShadow: lift },
  following: { backgroundColor: brand.roamrBlue },
  sheetHost: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  above: { paddingHorizontal: 14, paddingBottom: 14, gap: 12, alignItems: 'flex-end' },
  sheet: { backgroundColor: night.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden', boxShadow: '0 -6px 22px rgba(0,0,0,0.35)' },
  handleArea: { height: PEEK, paddingHorizontal: 20, paddingTop: 9 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#5C7086' },
  sheetHead: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  person: { alignSelf: 'stretch', backgroundColor: night.surface, borderRadius: 20, padding: 16, gap: 12, boxShadow: lift },
  personSos: { borderWidth: 2.5, borderColor: brand.trailOrange },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  credit: { position: 'absolute', left: 16, fontSize: 12, lineHeight: 16 },
});
