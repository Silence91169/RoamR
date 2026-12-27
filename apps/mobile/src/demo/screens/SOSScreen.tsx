import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Avatar } from '@/demo/components/Avatar';
import { TextAction, goBack } from '@/demo/components/Header';
import { DemoTag } from '@/demo/components/Demo';
import { MeDot, PersonDot, SosRings } from '@/demo/components/Dots';
import { LiveMap } from '@/demo/components/LiveMap';
import { Press } from '@/components/Press';
import { Roamy } from '@/components/Roamy';
import { Txt } from '@/components/Txt';
import { brand, darkTheme as night, fill } from '@/constants/colors';
import { ME, positionOf, TRAVELERS } from '@/demo/data/people';
import { distance, formatKm } from '@/demo/lib/geo';
import { useApp } from '@/demo/store/useApp';

const HOLD_MS = 1500;
const RING = 2 * Math.PI * 66;
const ACircle = Animated.createAnimatedComponent(Circle);

export function SOSScreen() {
  const active = useApp((s) => s.sos);
  return active ? <Active /> : <Confirm />;
}

function Confirm() {
  const insets = useSafeAreaInsets();
  const setSos = useApp((s) => s.setSos);
  const short = useWindowDimensions().height < 640;
  const [holding, setHolding] = useState(false);
  const progress = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: RING * (1 - progress.get()) }));

  useEffect(() => () => clearTimeout(timer.current), []);

  const press = () => {
    setHolding(true);
    progress.set(withTiming(1, { duration: HOLD_MS, easing: Easing.linear }));
    timer.current = setTimeout(() => {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setSos(true);
    }, HOLD_MS);
  };
  const release = () => {
    setHolding(false);
    clearTimeout(timer.current);
    cancelAnimation(progress);
    progress.set(withTiming(0, { duration: 200 }));
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={[styles.confirm, { paddingTop: insets.top + (short ? 6 : 24), paddingBottom: insets.bottom + 16 }, short && styles.tight]}>
      <DemoTag label="Practice alert" />
      <Roamy size={short ? 84 : 132} mood="sos" />
      <View style={styles.copy}>
        <Txt v="title" c="#fff" role="heading">Practice an SOS alert</Txt>
        <Txt c={night.sub} style={styles.center}>See what an alert would look like. Nothing is sent, and real alerts are not part of RoamR yet.</Txt>
      </View>
      <View style={styles.holdBox}>
        <Svg width={144} height={144} style={styles.ring}>
          <Circle cx={72} cy={72} r={66} stroke="rgba(255,107,53,0.30)" strokeWidth={7} fill="none" />
          <ACircle cx={72} cy={72} r={66} stroke="#fff" strokeWidth={7} strokeLinecap="round" fill="none" strokeDasharray={`${RING}`} animatedProps={ring} transform="rotate(-90 72 72)" />
        </Svg>
        <Press onPressIn={press} onPressOut={release} accessibilityLabel="Hold to practice SOS" scale={0.95} style={styles.hold}>
          <Txt v="number" c="#fff" style={styles.center}>{holding ? 'Keep holding' : 'Hold to practice'}</Txt>
        </Press>
      </View>
      <View style={styles.foot}>
        <Press onPress={goBack} style={styles.cancel}><Txt v="strong" c="#fff">Cancel</Txt></Press>
        <TextAction label="Manage trusted contacts" tone="link" onPress={() => router.replace('/profile')} />
        <Txt v="caption" c={night.sub} style={styles.center}>Demo only: nobody is contacted. In a real emergency in India, call 112.</Txt>
      </View>
    </ScrollView>
  );
}

function Active() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { t, contacts, setSos, say } = useApp();
  const me = positionOf(ME, t);
  const alerted = TRAVELERS.map((p) => ({ p, d: distance(positionOf(p, t), me) })).sort((a, b) => a.d - b.d).slice(0, 4);
  return (
    <Animated.View entering={FadeIn.duration(250)} style={styles.page}>
      <LiveMap
        initial={{ cx: me.x, cy: me.y + 500, k: 0.18 }}
        route={ME.route}
        markers={[...alerted.map(({ p }) => ({ id: p.id, point: positionOf(p, t), node: <PersonDot who={p} /> })), { id: 'rings', point: me, z: 0, node: <SosRings /> }, { id: 'me', point: me, z: 3, node: <MeDot sos /> }]}
      />
      <View pointerEvents="none" style={styles.tint} />
      <View style={[styles.status, { paddingTop: insets.top + 14 }]} role="alert">
        <Txt v="heading" c="#fff">Practice SOS</Txt>
        <Txt v="small" c="#fff">Simulated. Nobody has been contacted.</Txt>
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Txt v="strong" c="#fff">Would alert {alerted.length} nearby travelers and {contacts.length} trusted {contacts.length === 1 ? 'contact' : 'contacts'}</Txt>
        <ScrollView style={[styles.people, height < 640 && styles.peopleShort]} showsVerticalScrollIndicator={false}>
          {contacts.map((c) => <Notified key={c.id} name={c.name} detail="Trusted contact" />)}
          {alerted.map(({ p, d }) => <Notified key={p.id} name={p.name} detail={`${formatKm(d)} away`} />)}
        </ScrollView>
        <Press
          style={styles.stop}
          onPress={() => {
            setSos(false);
            say('Practice over. Nobody was contacted.');
            goBack();
          }}
        >
          <Txt v="strong" c={brand.deepNight}>End practice</Txt>
        </Press>
        <Txt v="caption" c={night.sub} style={styles.center}>Demo only: nobody was contacted. In a real emergency in India, call 112.</Txt>
      </View>
    </Animated.View>
  );
}

function Notified({ name, detail }: { name: string; detail: string }) {
  return (
    <View style={styles.notified}>
      <Avatar name={name} size={40} />
      <Txt v="strong" c="#fff" style={styles.grow}>{name}</Txt>
      <Txt v="small" c={night.sub}>{detail}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: brand.deepNight },
  grow: { flex: 1 },
  bold: { fontWeight: '700' },
  center: { textAlign: 'center' },
  confirm: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, gap: 24 },
  tight: { gap: 8 },
  copy: { alignItems: 'center', gap: 10 },
  holdBox: { width: 144, height: 144, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
  hold: { width: 116, height: 116, borderRadius: 58, backgroundColor: fill.sos, alignItems: 'center', justifyContent: 'center', padding: 12 },
  foot: { alignItems: 'center', gap: 4 },
  cancel: { height: 48, paddingHorizontal: 32, justifyContent: 'center' },
  tint: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,107,53,0.10)' },
  status: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: fill.sos, alignItems: 'center', paddingBottom: 14 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: night.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  people: { maxHeight: 216 },
  peopleShort: { maxHeight: 108 },
  notified: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54 },
  stop: { height: 52, borderRadius: 100, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
