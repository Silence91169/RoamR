import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, type CSSAnimationKeyframes, useReducedMotion } from 'react-native-reanimated';
import { Roamy } from '@/components/Roamy';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';

const pop = { from: { transform: [{ scale: 0.8 }] }, to: { transform: [{ scale: 1 }] } };
const rise = { from: { opacity: 0, transform: [{ translateY: 14 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } };
const ease = cubicBezier(0.23, 1, 0.32, 1);

export function SplashScreen() {
  const still = useReducedMotion();
  useEffect(() => {
    const id = setTimeout(() => router.replace('/onboarding'), 1900);
    return () => clearTimeout(id);
  }, []);
  const anim = (name: CSSAnimationKeyframes, delay: number) =>
    still ? undefined : { animationName: name, animationDuration: 500, animationDelay: delay, animationFillMode: 'both' as const, animationTimingFunction: ease };
  return (
    <View style={styles.box}>
      <Animated.View style={[styles.roamy, anim(pop, 0)]}>
        <Roamy size={180} />
      </Animated.View>
      <Animated.View style={anim(rise, 200)}>
        <Txt c="#fff" style={styles.word}>ROAMR</Txt>
      </Animated.View>
      <Animated.View style={anim(rise, 300)}>
        <Txt c={brand.roamrBlue} style={styles.tag}>TRAVEL TOGETHER.</Txt>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, backgroundColor: brand.deepNight, alignItems: 'center', justifyContent: 'center' },
  roamy: { marginBottom: 12 },
  word: { fontSize: 36, lineHeight: 44, fontWeight: '700', letterSpacing: -1 },
  tag: { fontSize: 12, letterSpacing: 1.5 },
});
