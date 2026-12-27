import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { explain, type ApiError } from '@/lib/api';
import { ago } from '@/lib/format';
import { goBack, IconButton } from './Nav';

export { goBack, IconButton };

export function Header({ title, sub, back, right }: { title: string; sub?: string; back?: boolean | string; right?: ReactNode }) {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: top + 10 }]}>
      {back && <IconButton icon="left" label="Back" onPress={() => goBack(typeof back === 'string' ? back : undefined)} style={styles.back} color={theme.text} />}
      <View style={styles.title}>
        <Txt v={back ? 'heading' : 'title'} numberOfLines={1} role="heading">{title}</Txt>
        {sub && <Txt v="caption" c="sub" numberOfLines={1}>{sub}</Txt>}
      </View>
      {right}
    </View>
  );
}

type ScreenProps = { children: ReactNode; header?: ReactNode; footer?: ReactNode; onRefresh?: () => void; pad?: boolean };

export function Screen({ children, header, footer, onRefresh, pad = true }: ScreenProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.page, { backgroundColor: theme.bg }]}>
      {header}
      <ScrollView
        style={styles.page}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[pad && styles.body, { paddingBottom: footer ? 24 : bottom + 32 }]}
        refreshControl={onRefresh && Platform.OS !== 'web' ? <RefreshControl refreshing={false} onRefresh={onRefresh} tintColor={theme.sub} /> : undefined}
      >
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: Math.max(bottom, 16), borderColor: theme.border, backgroundColor: theme.bg }]}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

export function Section({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.section}>
      {title && <View style={styles.sectionHead}><Txt v="heading" role="heading" aria-level={2} style={styles.page}>{title}</Txt>{action}</View>}
      {children}
    </View>
  );
}

export function TextAction({ label, onPress, tone = 'link', disabled }: { label: string; onPress: () => void; tone?: string; disabled?: boolean }) {
  return <Press onPress={onPress} disabled={disabled} style={[styles.action, disabled && styles.faint]}><Txt v="small" c={tone} style={styles.bold}>{label}</Txt></Press>;
}

/** Something to know, with what to do about it. */
export function Note({ children, tone = 'plain', icon = 'info', action, onPress }: { children: ReactNode; tone?: 'plain' | 'alert'; icon?: IconName; action?: string; onPress?: () => void }) {
  const theme = useTheme();
  const color = tone === 'alert' ? theme.alert : theme.sub;
  return (
    <View role={tone === 'alert' ? 'alert' : undefined} style={[styles.note, { backgroundColor: theme.raised }]}>
      <Icon name={icon} size={20} color={color} />
      <View style={styles.noteText}>
        <Txt v="small" c={tone === 'alert' ? 'alert' : 'text'}>{children}</Txt>
        {action && onPress && <TextAction label={action} onPress={onPress} />}
      </View>
    </View>
  );
}

/** Loading, failed or empty, in place of a list. Returns null when there is something to show. */
export function Status({ of, empty, rows = 3 }: { of: { data?: unknown; loading: boolean; error: ApiError | null; refresh: () => void }; empty?: ReactNode; rows?: number }) {
  const theme = useTheme();
  if (of.loading) {
    return (
      <View aria-busy accessibilityLabel="Loading" style={styles.ghosts}>
        {Array.from({ length: rows }, (_, i) => <View key={i} style={[styles.ghost, { backgroundColor: theme.raised, opacity: 0.7 - i * 0.18 }]} />)}
      </View>
    );
  }
  if (of.data === undefined && of.error) return <Note tone="alert" action="Try again" onPress={of.refresh}>{explain(of.error)}</Note>;
  if (empty && (of.data === null || (Array.isArray(of.data) && !of.data.length))) return <>{empty}</>;
  return null;
}

export function Empty({ title, body, action, onPress }: { title: string; body: string; action?: string; onPress?: () => void }) {
  return (
    <View style={styles.empty}>
      <Txt v="strong">{title}</Txt>
      <Txt v="small" c="sub">{body}</Txt>
      {action && onPress && <Button small kind="tonal" label={action} onPress={onPress} style={styles.emptyButton} />}
    </View>
  );
}

/** Shown when a screen is running on what the phone remembers. */
export const Saved = ({ of }: { of: { saved: boolean; at?: number } }) =>
  of.saved && of.at ? <Note icon="hidden">You are offline. This was saved {ago(new Date(of.at).toISOString())}.</Note> : null;

const styles = StyleSheet.create({
  page: { flex: 1 },
  body: { paddingHorizontal: 20, gap: 26 },
  header: { flexDirection: 'row', alignItems: 'center', minHeight: 64, paddingHorizontal: 20, paddingBottom: 8, gap: 4 },
  back: { marginLeft: -14 },
  title: { flex: 1, marginRight: 8 },
  faint: { opacity: 0.4 },
  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, gap: 10 },
  section: { gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', minHeight: 32 },
  action: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
  bold: { fontWeight: '700' },
  note: { flexDirection: 'row', gap: 10, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 },
  noteText: { flex: 1 },
  ghosts: { gap: 12 },
  ghost: { height: 64, borderRadius: 14 },
  empty: { gap: 4, paddingVertical: 6 },
  emptyButton: { alignSelf: 'flex-start', marginTop: 8 },
});
