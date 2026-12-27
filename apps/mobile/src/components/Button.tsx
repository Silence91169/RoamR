import { StyleSheet } from 'react-native';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { Press } from './Press';
import { Txt } from './Txt';

type Props = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'outline' | 'quiet';
  small?: boolean;
  disabled?: boolean;
};

export function Button({ label, onPress, kind = 'primary', small, disabled }: Props) {
  const theme = useTheme();
  const look = {
    primary: { box: { backgroundColor: brand.trailOrange }, text: '#fff' },
    outline: { box: { borderWidth: 1.5, borderColor: theme.link }, text: theme.link },
    quiet: { box: { borderWidth: 1, borderColor: theme.border }, text: theme.sub },
  }[kind];
  return (
    <Press onPress={onPress} disabled={disabled} style={[styles.box, small && styles.small, look.box, disabled && styles.disabled]}>
      <Txt v={small ? 'small' : 'strong'} c={look.text} style={styles.label}>{label}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  box: { height: 52, borderRadius: 100, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
  small: { height: 44, paddingHorizontal: 18 },
  disabled: { opacity: 0.4 },
  label: { fontWeight: '600' },
});
