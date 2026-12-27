import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { DemoTag } from './Demo';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/home');
}

export function Header({ title, sub, back, right, demo }: { title: string; demo?: boolean; sub?: string; back?: boolean; right?: ReactNode }) {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.box, { paddingTop: top + 10 }]}>
      {back && (
        <Press onPress={goBack} accessibilityLabel="Back" style={styles.back}>
          <Icon name="left" color={theme.text} size={24} />
        </Press>
      )}
      <View style={styles.title}>
        <View style={styles.line}>
          <Txt v={sub ? 'heading' : 'title'} numberOfLines={1} role="heading" style={styles.shrink}>{title}</Txt>
          {demo && <DemoTag />}
        </View>
        {sub && <Txt v="caption" c="sub" numberOfLines={1}>{sub}</Txt>}
      </View>
      {right}
    </View>
  );
}

/** Text action for the right side of a header or section. */
export function TextAction({ label, onPress, tone = 'link' }: { label: string; onPress: () => void; tone?: string }) {
  return (
    <Press onPress={onPress} style={styles.action}>
      <Txt v="small" c={tone} style={styles.bold}>{label}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: 20, paddingBottom: 8 },
  back: { width: 44, height: 44, marginLeft: -14, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, marginRight: 12 },
  action: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' },
  bold: { fontWeight: '700' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  shrink: { flexShrink: 1 },
});
