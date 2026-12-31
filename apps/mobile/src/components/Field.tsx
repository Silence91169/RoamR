import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { brandFonts } from '@/hooks/useBrandFonts';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.box}>
      <Txt v="small" style={styles.label}>{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor={theme.sub} {...input} style={[styles.input, input.multiline && styles.tall, { color: theme.text, backgroundColor: theme.raised }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6 },
  label: { fontWeight: '600' },
  input: { height: 54, borderRadius: 14, paddingHorizontal: 16, fontSize: 16, fontFamily: brandFonts.body },
  tall: { height: 112, paddingTop: 14, textAlignVertical: 'top' },
});
