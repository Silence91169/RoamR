import { StyleSheet, View } from 'react-native';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

const fills = ['#0A7CAB', brand.duskPurple, '#15795A', '#B8461A', '#4C6072'];
const fillFor = (name: string) => fills[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % fills.length];

export function Avatar({ name, size = 40, status, ring }: { name: string; size?: number; status?: 'online' | 'offline'; ring?: string }) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: size, backgroundColor: fillFor(name) }, ring && { borderWidth: 2, borderColor: ring }]}>
      <Txt v="strong" c="#fff" style={{ fontSize: size * 0.42, lineHeight: size * 0.6 }}>{name[0]}</Txt>
      {status && (
        <View style={[styles.dot, { borderColor: theme.bg, backgroundColor: status === 'online' ? '#35C795' : brand.smokeGray }]} />
      )}
    </View>
  );
}

export function AvatarStack({ names, max = 3, size = 26, edge }: { names: string[]; max?: number; size?: number; edge?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.stack}>
      {names.slice(0, max).map((n, i) => (
        <View key={`${n}${i}`} style={i > 0 && { marginLeft: -size * 0.28 }}>
          <Avatar name={n} size={size} ring={edge ?? theme.bg} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', right: -3, bottom: -3, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  stack: { flexDirection: 'row' },
});
