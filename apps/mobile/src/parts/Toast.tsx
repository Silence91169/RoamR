import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { Txt } from '@/components/Txt';
import { explain } from '@/lib/api';

const useToast = create<{ text: string; n: number }>(() => ({ text: '', n: 0 }));
export const say = (text: string) => useToast.setState((s) => ({ text, n: s.n + 1 }));

/** Runs an action and tells the person if it failed. Returns whether it worked. */
export async function attempt(work: () => Promise<unknown>, done?: string) {
  try {
    await work();
    if (done) say(done);
    return true;
  } catch (e) {
    say(explain(e));
    return false;
  }
}

export function Toast() {
  const { text, n } = useToast();
  const { top } = useSafeAreaInsets();
  useEffect(() => {
    if (!text) return;
    const id = setTimeout(() => useToast.setState({ text: '' }), Math.max(3500, text.length * 70));
    return () => clearTimeout(id);
  }, [text, n]);
  return (
    <View pointerEvents="none" aria-live="polite" style={[styles.host, { top: top + 66 }]}>
      {!!text && (
        <Animated.View key={n} entering={FadeInUp.duration(200).reduceMotion(ReduceMotion.System)} exiting={FadeOutUp.duration(150)} style={styles.box}>
          <Txt v="small" c="#fff">{text}</Txt>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 90 },
  box: { backgroundColor: '#22354A', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, maxWidth: 480, boxShadow: '0 6px 20px rgba(0,0,0,0.3)' },
});
