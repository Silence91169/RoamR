import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Roamy } from '@/components/Roamy';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { config } from '@/lib/config';
import { TextAction } from '@/parts/Screen';

const steps = [
  { title: 'Plan it together', body: 'Set the route, the stops and where you meet. Send your crew one link.' },
  { title: 'Ride in one call', body: 'Your crew talks in one voice call while everyone keeps their map open.' },
  { title: 'You choose who sees you', body: 'Your location is off until you turn it on, and sharing ends with the trip.' },
];

/** Ridge lines, like the shading on a road map, with a road running up to where Roamy stands. */
function Hills({ width, height }: { width: number; height: number }) {
  const ridge = (base: number, amp: number, shift: number) => {
    let d = `M0 ${height}`;
    for (let x = 0; x <= width + 12; x += 12) d += `L${x} ${(base + Math.sin(x / 71 + shift) * amp + Math.sin(x / 29 + shift * 3) * amp * 0.3).toFixed(1)}`;
    return `${d}L${width} ${height}Z`;
  };
  const cx = width / 2, end = height * 0.62;
  const lane = (near: number, far: number) =>
    `M${cx - 90 - near} ${height} C${cx + 40 - near} ${height * 0.84} ${cx + 60 - far * 3} ${height * 0.74} ${cx - far} ${end} L${cx + far} ${end} C${cx + 66 + far * 3} ${height * 0.74} ${cx + 60 + near} ${height * 0.84} ${cx - 90 + near} ${height}Z`;
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Path d={ridge(height * 0.46, 34, 0.4)} fill="#17303D" />
      <Path d={ridge(height * 0.6, 20, 2.1)} fill="#1B3E45" />
      <Path d={`M0 ${height}L0 ${height * 0.68}Q${cx} ${height * 0.56} ${width} ${height * 0.7}L${width} ${height}Z`} fill="#1F4F4A" />
      <Path d={lane(48, 5)} fill="#0B131B" />
      <Path d={lane(3, 0.6)} fill="#F0F8FF" />
    </Svg>
  );
}

export function WelcomeScreen() {
  const theme = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [step, setStep] = useState(0);
  const last = step === steps.length - 1;
  const signIn = () => router.push('/sign-in');
  return (
    <View style={styles.page}>
      <View style={styles.scene} onLayout={(e) => setSize(e.nativeEvent.layout)}>
        {size.height > 0 && <Hills {...size} />}
        <View style={[styles.top, { top: top + 8 }]}>{!last && <TextAction label="Skip" tone="#fff" onPress={signIn} />}</View>
        <View style={styles.roamy}><Roamy size={height < 700 ? 96 : 136} mood={step === 1 ? 'group' : step === 2 ? 'proud' : 'happy'} /></View>
      </View>
      <View style={[styles.panel, { backgroundColor: theme.surface, paddingBottom: bottom + 14 }]}>
        <View style={styles.copy} aria-live="polite">
          <Txt v="display" role="heading">{steps[step].title}</Txt>
          <Txt c="sub">{steps[step].body}</Txt>
        </View>
        <View role="progressbar" aria-label={`Step ${step + 1} of ${steps.length}`} style={styles.dots}>
          {steps.map((s, i) => <View key={s.title} style={[styles.dot, { backgroundColor: i <= step ? theme.link : theme.raised }]} />)}
        </View>
        <Button label={last ? 'Sign in or create an account' : 'Next'} onPress={() => (last ? signIn() : setStep(step + 1))} />
        <View style={styles.demo}><TextAction label="Try the demo with made-up people" onPress={() => Linking.openURL(config.demoUrl)} /></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: brand.deepNight },
  scene: { flex: 1, overflow: 'hidden' },
  top: { position: 'absolute', right: 20 },
  // The tip of the pin touches the end of the road.
  roamy: { position: 'absolute', left: 0, right: 0, bottom: '37%', alignItems: 'center' },
  panel: { paddingHorizontal: 22, paddingTop: 24, gap: 18 },
  copy: { gap: 6, minHeight: 100 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { flex: 1, height: 5, borderRadius: 3 },
  demo: { alignItems: 'center', marginTop: -8 },
});
