import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { Txt } from './Txt';

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.box}>
      <Txt v="small" c="sub">{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor={theme.sub} {...input} style={[styles.input, { color: theme.text, backgroundColor: theme.raised }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 6 },
  input: { height: 50, borderRadius: 12, paddingHorizontal: 16, fontSize: 16 },
});
