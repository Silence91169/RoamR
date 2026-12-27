import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

const ring = { from: { transform: [{ scale: 0.4 }], opacity: 0.55 }, to: { transform: [{ scale: 1 }], opacity: 0 } };

/** Expanding rings centred on the parent. Holds still when reduced motion is on. */
export function Pulse({ size, color, rings = 1 }: { size: number; color: string; rings?: number }) {
  const still = useReducedMotion();
  const box = { width: size, height: size, borderRadius: size, backgroundColor: color };
  return (
    <View pointerEvents="none" style={styles.center}>
      {still ? (
        <View style={[box, { opacity: 0.2 }]} />
      ) : (
        Array.from({ length: rings }, (_, i) => (
          <Animated.View
            key={i}
            style={[
              box,
              i > 0 && styles.over,
              { opacity: 0, animationName: ring, animationDuration: 2200, animationDelay: i * 730, animationIterationCount: 'infinite', animationTimingFunction: 'ease-out' },
            ]}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  over: { position: 'absolute' },
});
