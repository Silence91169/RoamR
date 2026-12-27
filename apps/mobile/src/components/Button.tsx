import { StyleSheet, useWindowDimensions, type StyleProp, type ViewStyle } from 'react-native';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

type Props = {
  label: string;
  /** Shown instead of the label on very narrow phones. */
  short?: string;
  onPress: () => void;
  kind?: 'primary' | 'tonal' | 'quiet';
  icon?: IconName;
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Blue is for actions. Orange is kept for SOS so an alert never looks like an ordinary button. */
export function Button({ label, short, onPress, kind = 'primary', icon, small, disabled, style }: Props) {
  const theme = useTheme();
  const narrow = useWindowDimensions().width < 370;
  const look = {
    primary: { box: { backgroundColor: brand.roamrBlue }, text: brand.deepNight },
    tonal: { box: { backgroundColor: theme.raised }, text: theme.text },
    quiet: { box: { borderWidth: 1.5, borderColor: theme.border }, text: theme.sub },
  }[kind];
  return (
    <Press onPress={onPress} accessibilityLabel={label} disabled={disabled} style={[styles.box, narrow && styles.narrow, small && styles.small, small && narrow && styles.narrow, look.box, disabled && styles.disabled, style]}>
      {icon && <Icon name={icon} color={look.text} size={small ? 18 : 20} weight={2.2} />}
      <Txt v={small ? 'small' : 'strong'} c={look.text} numberOfLines={1} style={styles.label}>{narrow && short ? short : label}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  box: { height: 54, borderRadius: 100, paddingHorizontal: 26, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  small: { height: 44, paddingHorizontal: 18 },
  narrow: { paddingHorizontal: 12 },
  disabled: { opacity: 0.4 },
  label: { fontWeight: '700' },
});
