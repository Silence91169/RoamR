import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { Press } from '@/components/Press';
import { useTheme } from '@/hooks/useTheme';

export function goBack(fallback = '/home') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as '/');
}

export function IconButton({ icon, label, onPress, color, badge, style, disabled }: { icon: IconName; label: string; onPress: () => void; color?: string; badge?: number; style?: object; disabled?: boolean }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={badge ? `${label}, ${badge} new` : label} disabled={disabled} style={[styles.icon, disabled && styles.faint, style]}>
      <Icon name={icon} color={color ?? theme.text} size={24} />
      {!!badge && <View style={[styles.badge, { backgroundColor: theme.link, borderColor: theme.bg }]} />}
    </Press>
  );
}

const styles = StyleSheet.create({
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  faint: { opacity: 0.4 },
  badge: { position: 'absolute', top: 8, right: 9, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
});
