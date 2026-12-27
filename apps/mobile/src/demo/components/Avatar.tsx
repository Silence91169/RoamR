import { StyleSheet, View } from 'react-native';
import { brand } from '@/constants/colors';
import { roleOf } from '@/demo/data/people';
import { useTheme } from '@/hooks/useTheme';
import { sign, Txt } from '@/components/Txt';

/** Hue says who someone is to you; the shade only tells people apart. */
const fills = {
  me: ['#0F1923'],
  crew: ['#6457D6', '#5146AE', '#7A4FC0', '#4A53B8'],
  traveler: ['#0A7CAB', '#0B6688', '#2A6FB5', '#0D7580'],
  other: ['#4C6072', '#5B5F78'],
};

export function Avatar({ name, size = 44, status, ring }: { name: string; size?: number; status?: 'online' | 'offline'; ring?: string }) {
  const theme = useTheme();
  const role = roleOf(name);
  const set = fills[role];
  const backgroundColor = set[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % set.length];
  const edge = ring ?? (role === 'me' ? brand.roamrBlue : undefined);
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: size, backgroundColor }, edge && { borderWidth: Math.max(2, size / 24), borderColor: edge }]}>
      <Txt c="#fff" style={{ fontFamily: sign.bold, fontSize: size * 0.44, lineHeight: size * 0.6 }}>{name[0]}</Txt>
      {status && <View style={[styles.dot, { borderColor: theme.bg, backgroundColor: status === 'online' ? '#35C795' : brand.smokeGray }]} />}
    </View>
  );
}

export function AvatarStack({ names, max = 4, size = 30, edge }: { names: string[]; max?: number; size?: number; edge?: string }) {
  const theme = useTheme();
  const rest = names.length - max;
  return (
    <View style={styles.stack}>
      {names.slice(0, max).map((n, i) => (
        <View key={`${n}${i}`} style={i > 0 && { marginLeft: -size * 0.24 }}>
          <Avatar name={n} size={size} ring={edge ?? theme.surface} />
        </View>
      ))}
      {rest > 0 && <Txt v="caption" c="sub" style={styles.rest}>+{rest}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  dot: { position: 'absolute', right: -2, bottom: -2, width: 14, height: 14, borderRadius: 7, borderWidth: 2.5 },
  stack: { flexDirection: 'row', alignItems: 'center' },
  rest: { marginLeft: 6, fontWeight: '600' },
});
