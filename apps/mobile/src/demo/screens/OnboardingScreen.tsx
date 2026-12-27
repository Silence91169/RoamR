import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { DemoTag } from '@/demo/components/Demo';
import { PersonDot } from '@/demo/components/Dots';
import { GoogleMark } from '@/components/Icon';
import { LiveMap, type LiveMapHandle, type MapMarker } from '@/demo/components/LiveMap';
import { Press } from '@/components/Press';
import { Pulse } from '@/components/Pulse';
import { Roamy, type Mood } from '@/components/Roamy';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { FRIENDS, ME, positionOf, TRAVELERS } from '@/demo/data/people';
import { ForceDark, useTheme } from '@/hooks/useTheme';
import { getRoute } from '@/demo/lib/geo';
import { useApp } from '@/demo/store/useApp';

const slides = [
  { title: "See who's nearby", body: 'Meet travelers who are on the same road as you, right now.' },
  { title: 'Travel with your crew', body: 'Share a route and see everyone move on one live map.' },
  { title: 'Practice an SOS', body: 'See what an alert would look like. It is practice only, and nobody is contacted.' },
  { title: 'Ready to roam?', body: 'Join Raj on a morning ride from Mumbai to Lonavala.' },
];
const moods: Mood[] = ['happy', 'group', 'sos', 'happy'];
const here = positionOf(ME, 0);
const convoy = FRIENDS.filter((p) => !p.offline);

/** One map runs behind all four steps, and the camera moves to whatever the step is about. */
export function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const start = useApp((s) => s.start);
  const map = useRef<LiveMapHandle>(null);
  const signIn = step === 3;
  const crew = step === 1;
  const short = height < 700;

  useEffect(() => {
    if (step === 1) map.current?.fitTo([here, ...convoy.slice(0, 2).map((p) => positionOf(p, 0))], 84);
    if (step === 2) map.current?.flyTo({ x: here.x, y: here.y - 90 }, 0.24);
    if (step === 3) map.current?.fitTo(getRoute(ME.route).points, 56);
  }, [step]);

  const markers: MapMarker[] = [
    ...(signIn ? [] : crew ? convoy : TRAVELERS.slice(0, 5)).map((p) => ({ id: p.id, point: positionOf(p, 0), node: <PersonDot who={p} crew={crew} /> })),
    ...(step === 2 ? [{ id: 'rings', point: here, z: 0, node: <View style={styles.spot}><Pulse size={320} color={brand.trailOrange} rings={3} /></View> }] : []),
    {
      id: 'me',
      point: here,
      z: 4,
      node: (
        <View style={styles.spot}>
          <View style={styles.pin}><Roamy size={short ? 76 : 92} mood={moods[step]} /></View>
        </View>
      ),
    },
  ];

  return (
    <View style={[styles.page, { backgroundColor: brand.deepNight }]}>
      <View pointerEvents="none" style={styles.map}>
        <LiveMap ref={map} initial={{ cx: here.x, cy: here.y - 60, k: 0.34 }} markers={markers} route={ME.route} />
      </View>
      <View pointerEvents="box-none" style={[styles.top, { top: insets.top + 8 }]}>
        <ForceDark><DemoTag solid /></ForceDark>
        {step < 3 && (
          <Press onPress={() => setStep(3)} style={styles.skip}><Txt v="small" c="#fff" style={styles.bold}>Skip</Txt></Press>
        )}
      </View>

      <View style={[styles.panel, { backgroundColor: theme.surface, paddingBottom: insets.bottom + 18, minHeight: short ? 236 : 268 }]}>
        <View style={styles.progress} role="progressbar" aria-label={`Step ${step + 1} of 4`}>
          {slides.map((s, i) => <View key={s.title} style={[styles.bar, { backgroundColor: i <= step ? theme.link : theme.raised }]} />)}
        </View>
        <Animated.View key={step} entering={FadeIn.duration(250)} style={styles.copy}>
          <Txt v="display" role="heading" style={short && styles.shortTitle}>{slides[step].title}</Txt>
          <Txt c="sub" style={styles.text}>{slides[step].body}</Txt>
        </Animated.View>
        {signIn ? (
          <View style={styles.signIn}>
            <Press
              style={[styles.google, { borderColor: theme.border }]}
              onPress={() => {
                start();
                router.replace('/home');
              }}
            >
              <GoogleMark />
              <Txt v="strong" c={brand.deepNight} style={width < 360 && styles.smallLabel}>Continue with Google (demo)</Txt>
            </Press>
            <Txt v="caption" c="sub" style={styles.center}>Sign-in, people, chats and SOS are simulated. No account is needed and nothing you type is sent.</Txt>
          </View>
        ) : (
          <Button label={step === 2 ? 'Get started' : 'Next'} onPress={() => setStep(step + 1)} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bold: { fontWeight: '700' },
  map: { flex: 1, marginBottom: -26 },
  spot: { width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
  // Anchored so the tip of the pin marks the spot.
  pin: { position: 'absolute', bottom: 0 },
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  skip: { height: 44, paddingHorizontal: 18, borderRadius: 100, justifyContent: 'center', backgroundColor: 'rgba(15,25,35,0.85)' },
  panel: { borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 22, paddingTop: 20, gap: 16, justifyContent: 'space-between', boxShadow: '0 -8px 24px rgba(0,0,0,0.22)' },
  progress: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 5, borderRadius: 3 },
  copy: { gap: 6 },
  shortTitle: { fontSize: 29, lineHeight: 34 },
  text: { fontSize: 17, lineHeight: 25 },
  smallLabel: { fontSize: 15 },
  center: { textAlign: 'center' },
  signIn: { gap: 12 },
  google: { height: 54, borderRadius: 100, backgroundColor: '#fff', borderWidth: 1.5, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
});
