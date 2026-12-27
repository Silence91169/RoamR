import { router } from 'expo-router';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { fill } from '@/constants/colors';
import { Press } from '@/components/Press';
import { sign, Txt } from '@/components/Txt';

/** Opens the SOS screen, where the alert itself needs a deliberate hold. */
export function SosButton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <Press onPress={() => router.push('/sos')} accessibilityLabel="SOS" scale={0.93} style={[styles.box, style]}>
      <Txt c="#fff" style={styles.text}>SOS</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  box: { width: 62, height: 62, borderRadius: 31, backgroundColor: fill.sos, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(0,0,0,0.3)' },
  text: { fontFamily: sign.heavy, fontSize: 19, lineHeight: 24, letterSpacing: 0.4 },
});
