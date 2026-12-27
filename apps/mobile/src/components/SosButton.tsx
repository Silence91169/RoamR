import { router } from 'expo-router';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { brand } from '@/constants/colors';
import { Press } from './Press';
import { Txt } from './Txt';

/** Opens the SOS screen, where the alert itself needs a deliberate hold. */
export function SosButton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <Press onPress={() => router.push('/sos')} accessibilityLabel="SOS" scale={0.93} style={[styles.box, style]}>
      <Txt v="small" c="#fff" style={styles.text}>SOS</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  box: { width: 60, height: 60, borderRadius: 30, backgroundColor: brand.trailOrange, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(0,0,0,0.22)' },
  text: { fontWeight: '700', letterSpacing: 0.5 },
});
