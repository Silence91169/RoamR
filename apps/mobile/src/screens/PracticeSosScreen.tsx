import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { brand, fill } from '@/constants/colors';
import { ForceDark } from '@/hooks/useTheme';
import { goBack, IconButton } from '@/parts/Nav';

/**
 * A rehearsal. Nothing here may reach the network, contacts, calls or location:
 * scripts/check-isolation.mjs fails the build if this file reaches anything that can,
 * even through another file.
 */
const HOLD = 2000;
const RING = 2 * Math.PI * 74;
const Ring = Animated.createAnimatedComponent(Circle);
const steps = [
  { at: 0, text: 'You held the button for two seconds.' },
  { at: 2500, text: 'A real alert would now show your trusted contacts where you are.' },
  { at: 5500, text: 'They could call you, or call for help near you.' },
  { at: 8500, text: 'You would cancel it here once you are safe.' },
];

export function PracticeSosScreen() {
  const { top, bottom } = useSafeAreaInsets();
  const [stage, setStage] = useState<'before' | 'during' | 'after'>('before');
  const [holding, setHolding] = useState(false);
  const [shown, setShown] = useState(1);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const progress = useSharedValue(0);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: RING * (1 - progress.get()) }));

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (stage !== 'during') return;
    setShown(1);
    const all = steps.slice(1).map((s, i) => setTimeout(() => setShown(i + 2), s.at));
    return () => all.forEach(clearTimeout);
  }, [stage]);

  const down = () => {
    setHolding(true);
    progress.set(withTiming(1, { duration: HOLD, easing: Easing.linear }));
    timer.current = setTimeout(() => { setHolding(false); setStage('during'); }, HOLD);
  };
  const up = () => { setHolding(false); clearTimeout(timer.current); cancelAnimation(progress); progress.set(withTiming(0, { duration: 200 })); };

  return (
    <ForceDark>
      <View style={[styles.page, { paddingTop: top }]}>
        <View style={styles.banner}><Txt v="strong" c={brand.deepNight} style={styles.center}>Practice only. Nobody is contacted.</Txt></View>
        <View style={styles.bar}><IconButton icon="close" label="Close practice" onPress={() => goBack()} /></View>
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: bottom + 24 }]}>
          {stage === 'before' && (
            <>
              <Txt v="title" role="heading" style={styles.center}>Practice an SOS alert</Txt>
              <Txt c="sub" style={styles.center}>RoamR cannot send a real alert yet. This shows how one would feel, so the button is not new to you when it matters.</Txt>
              <View style={styles.hold}>
                <Svg width={164} height={164} style={StyleSheet.absoluteFill}>
                  <Circle cx={82} cy={82} r={74} stroke="rgba(255,107,53,0.3)" strokeWidth={8} fill="none" />
                  <Ring cx={82} cy={82} r={74} stroke="#fff" strokeWidth={8} strokeLinecap="round" fill="none" strokeDasharray={`${RING}`} animatedProps={ring} transform="rotate(-90 82 82)" />
                </Svg>
                <Press onPressIn={down} onPressOut={up} accessibilityLabel="Hold for two seconds to practice" scale={0.95} style={styles.button}>
                  <Txt v="number" c="#fff" style={styles.center}>{holding ? 'Keep holding' : 'Hold to practice'}</Txt>
                </Press>
              </View>
              <Button kind="quiet" label="Practice without holding" onPress={() => setStage('during')} />
            </>
          )}
          {stage === 'during' && (
            <>
              <Txt v="title" role="heading" style={styles.center}>This is what would happen</Txt>
              <View aria-live="polite" style={styles.steps}>
                {steps.slice(0, shown).map((s) => <View key={s.text} style={styles.step}><Icon name="check" color="#FF8A5E" size={20} weight={2.6} /><Txt style={styles.grow}>{s.text}</Txt></View>)}
              </View>
              <Txt v="small" c="sub" style={styles.center}>No message was sent and your location was not read.</Txt>
              <Button label="End practice" onPress={() => setStage('after')} />
            </>
          )}
          {stage === 'after' && (
            <>
              <Txt v="title" role="heading" style={styles.center}>Practice over</Txt>
              <Txt c="sub" style={styles.center}>Nobody was contacted and nothing was saved.</Txt>
              <Button label="Choose trusted contacts" onPress={() => router.replace('/trusted')} />
              <Button kind="quiet" label="Done" onPress={() => goBack()} />
            </>
          )}
          <Txt v="small" c="sub" style={styles.center}>In a real emergency in India, call 112. Elsewhere, call your local emergency number.</Txt>
        </ScrollView>
      </View>
    </ForceDark>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: brand.deepNight },
  grow: { flex: 1 },
  center: { textAlign: 'center' },
  banner: { backgroundColor: '#FFB59A', paddingVertical: 8, paddingHorizontal: 16 },
  bar: { alignItems: 'flex-end', paddingHorizontal: 8 },
  body: { flexGrow: 1, justifyContent: 'center', gap: 22, paddingHorizontal: 24 },
  hold: { width: 164, height: 164, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  button: { width: 128, height: 128, borderRadius: 64, backgroundColor: fill.sos, alignItems: 'center', justifyContent: 'center' },
  steps: { gap: 14, minHeight: 190 },
  step: { flexDirection: 'row', gap: 12 },
});
