import { StyleSheet, View } from 'react-native';
import { brand, fill } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { sign, Txt } from '@/components/Txt';

/** Hue says who someone is to you; the shade only tells people apart. */
const fills = {
  me: ['#0F1923'],
  crew: ['#6457D6', '#5146AE', '#7A4FC0', '#4A53B8'],
  traveler: ['#0A7CAB', '#0B6688', '#2A6FB5', '#0D7580'],
};
export type Role = keyof typeof fills;

export function Avatar({ name, role = 'traveler', size = 44, ring, faded }: { name: string; role?: Role; size?: number; ring?: string; faded?: boolean }) {
  const set = fills[role];
  const backgroundColor = faded ? fill.offline : set[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % set.length];
  const edge = ring ?? (role === 'me' ? brand.roamrBlue : undefined);
  return (
    <View aria-hidden style={[styles.box, { width: size, height: size, borderRadius: size, backgroundColor }, edge && { borderWidth: Math.max(2, size / 24), borderColor: edge }]}>
      <Txt c="#fff" style={{ fontFamily: sign.bold, fontSize: size * 0.44, lineHeight: size * 0.6 }}>{([...name][0] ?? '?').toUpperCase()}</Txt>
    </View>
  );
}

export function AvatarStack({ people, max = 5, size = 30 }: { people: { name: string; me?: boolean }[]; max?: number; size?: number }) {
  const theme = useTheme();
  const rest = people.length - max;
  return (
    <View style={styles.stack}>
      {people.slice(0, max).map((p, i) => (
        <View key={i} style={i > 0 && { marginLeft: -size * 0.24 }}><Avatar name={p.name} role={p.me ? 'me' : 'crew'} size={size} ring={theme.surface} /></View>
      ))}
      {rest > 0 && <Txt v="caption" c="sub" style={styles.rest}>+{rest}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  stack: { flexDirection: 'row', alignItems: 'center' },
  rest: { marginLeft: 6, fontWeight: '600' },
});
