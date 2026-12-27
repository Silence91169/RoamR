import { StyleSheet, View } from 'react-native';
import { brand } from '@/constants/colors';
import type { Person } from '@/data/people';
import { Press } from './Press';
import { Pulse } from './Pulse';
import { Txt } from './Txt';

export function MeDot({ sos }: { sos?: boolean }) {
  const color = sos ? brand.trailOrange : brand.roamrBlue;
  return (
    <View pointerEvents="none" style={styles.center}>
      <Pulse size={sos ? 220 : 84} color={color} rings={sos ? 3 : 1} />
      <View style={[styles.me, { backgroundColor: color }]} />
    </View>
  );
}

/** Traveler (blue) or crew member (purple, with a name). */
export function PersonDot({ who, crew, selected, sos, onPress }: { who: Person; crew?: boolean; selected?: boolean; sos?: boolean; onPress?: () => void }) {
  const color = sos ? brand.trailOrange : who.offline ? brand.smokeGray : crew ? '#7A70E0' : brand.roamrBlue;
  const size = selected ? 22 : crew ? 18 : 15;
  return (
    <Press onPress={onPress} disabled={!onPress} accessibilityLabel={who.name} style={styles.hit} scale={0.9}>
      {sos && <Pulse size={120} color={color} rings={2} />}
      <View style={[styles.dot, { width: size, height: size, backgroundColor: color }]} />
      {crew && (
        <View style={styles.tag}>
          <Txt v="caption" c="#fff" numberOfLines={1} style={styles.tagText}>{who.name}</Txt>
        </View>
      )}
    </Press>
  );
}

/** Small static dot for map previews. */
export function TinyDot({ color = brand.roamrBlue, size = 11 }: { color?: string; size?: number }) {
  return <View style={[styles.dot, { width: size, height: size, backgroundColor: color, flexShrink: 0 }]} />;
}

const styles = StyleSheet.create({
  center: { width: 44, height: 44, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  me: { width: 24, height: 24, borderRadius: 12, borderWidth: 3, borderColor: '#fff' },
  hit: { width: 44, height: 44, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  dot: { borderRadius: 20, borderWidth: 2, borderColor: '#fff' },
  tag: { position: 'absolute', top: 34, paddingHorizontal: 7, paddingVertical: 1, borderRadius: 10, backgroundColor: 'rgba(15,25,35,0.85)' },
  tagText: { fontWeight: '600' },
});
