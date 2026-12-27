import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { PersonDot, TinyDot } from '@/components/Dots';
import { TextAction } from '@/components/Header';
import { GoogleMark } from '@/components/Icon';
import { MiniMap } from '@/components/MiniMap';
import { Press } from '@/components/Press';
import { Pulse } from '@/components/Pulse';
import { Roamy } from '@/components/Roamy';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { FRIENDS, ME, positionOf, TRAVELERS } from '@/data/people';
import { useTheme } from '@/hooks/useTheme';
import { useApp } from '@/store/useApp';

const slides = [
  { title: "See who's nearby", body: 'Discover real travelers moving through the same spaces as you.' },
  { title: 'Travel with your crew', body: 'Create a group, share your route, track everyone live.' },
  { title: 'Your safety, first', body: 'One tap SOS broadcasts your location to nearby travelers and trusted contacts.' },
];

export function OnboardingScreen() {
  const [step, setStep] = useState(0);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const start = useApp((s) => s.start);
  const signIn = step === 3;

  return (
    <View style={[styles.page, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 20 }]}>
      <Animated.View key={step} entering={FadeIn.duration(250)} style={styles.art}>
        {step === 0 && <NearbyArt />}
        {step === 1 && <CrewArt />}
        {step === 2 && <SafetyArt />}
        {signIn && <Roamy size={170} mood="happy" />}
      </Animated.View>
      <View style={[styles.skip, { top: insets.top + 8 }]}>
        {step < 2 && <TextAction label="Skip" tone="#fff" onPress={() => setStep(3)} />}
      </View>

      <Animated.View key={`t${step}`} entering={FadeIn.duration(250)} style={[styles.copy, signIn && styles.center]}>
        <Txt style={styles.headline} role="heading">{signIn ? 'Ready to roam?' : slides[step].title}</Txt>
        <Txt c="sub" style={signIn && styles.centerText}>{signIn ? 'Sign in to get started' : slides[step].body}</Txt>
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
            <Txt v="strong" c={brand.deepNight}>Continue with Google</Txt>
          </Press>
          <Txt v="caption" c="sub" style={styles.centerText}>
            This is a demo with sample people. No account is needed and nothing you type is sent anywhere.
          </Txt>
        </View>
      ) : (
        <View style={styles.nav}>
          <View style={styles.dots}>
            {slides.map((s, i) => (
              <View key={s.title} style={[styles.dot, { backgroundColor: i === step ? theme.link : theme.raised, width: i === step ? 22 : 8 }]} />
            ))}
          </View>
          <Button label={step === 2 ? 'Get started' : 'Next'} onPress={() => setStep(step + 1)} />
        </View>
      )}
    </View>
  );
}

const here = positionOf(ME, 0);

function NearbyArt() {
  const dots = [
    ...TRAVELERS.slice(0, 5).map((p) => ({ key: p.id, point: positionOf(p, 0), node: <TinyDot size={16} /> })),
    { key: 'me', point: here, node: <View style={styles.pin}><Roamy size={72} mood="happy" /></View> },
  ];
  return <MiniMap detailed dark camera={NEAR} dots={dots} style={styles.map} />;
}

function CrewArt() {
  const dots = [
    ...FRIENDS.map((p) => ({ key: p.id, point: positionOf(p, 0), node: <PersonDot who={p} crew /> })),
    { key: 'me', point: here, node: <View style={styles.pin}><Roamy size={72} mood="group" /></View> },
  ];
  return <MiniMap detailed dark route="Mumbai-Lonavala" camera={CREW} dots={dots} style={styles.map} />;
}

function SafetyArt() {
  const dots = [
    ...TRAVELERS.slice(0, 5).map((p) => ({ key: p.id, point: positionOf(p, 0), node: <TinyDot size={16} /> })),
    { key: 'me', point: here, node: <View style={styles.sosPin}><Pulse size={300} color={brand.trailOrange} rings={2} /><Roamy size={84} mood="sos" /></View> },
  ];
  return <MiniMap detailed dark camera={NEAR} dots={dots} style={styles.map} />;
}

const NEAR = { cx: here.x, cy: here.y, k: 0.24 };
const CREW = { cx: here.x - 250, cy: here.y - 250, k: 0.14 };

const styles = StyleSheet.create({
  page: { flex: 1 },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  map: { ...StyleSheet.absoluteFill },
  // Anchored so the tip of the pin marks the spot.
  pin: { flexShrink: 0, marginTop: -68 },
  sosPin: { width: 84, height: 84, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  skip: { position: 'absolute', right: 20 },
  copy: { paddingHorizontal: 20, paddingTop: 28, gap: 8, minHeight: 132 },
  center: { alignItems: 'center' },
  centerText: { textAlign: 'center' },
  headline: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 20 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { height: 8, borderRadius: 4 },
  signIn: { paddingHorizontal: 20, gap: 16 },
  google: { height: 52, borderRadius: 100, backgroundColor: '#fff', borderWidth: 1, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center' },
});
