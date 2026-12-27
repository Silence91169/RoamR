import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { useApp } from '@/demo/store/useApp';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';

/** Marks a screen as simulated. Opens the note that says what that means. */
export function DemoTag({ label = 'Demo', solid }: { label?: string; solid?: boolean }) {
  const theme = useTheme();
  const setAbout = useApp((s) => s.setAbout);
  return (
    <Press onPress={() => setAbout(true)} accessibilityLabel={`${label}. What is simulated?`} style={styles.hit}>
      <View style={[styles.tag, { borderColor: theme.sub }, solid && { backgroundColor: theme.surface }]}>
        <Icon name="info" size={15} color={theme.text} weight={2.2} />
        <Txt v="caption" style={styles.bold}>{label}</Txt>
      </View>
    </Press>
  );
}

const facts: { icon: IconName; title: string; body: string }[] = [
  { icon: 'users', title: 'The people are made up', body: 'Raj, the crew and the travelers follow scripted trips. Your own location is never used.' },
  { icon: 'chat', title: 'Chats are scripted', body: 'Replies are written in advance. Nothing you type leaves this device.' },
  { icon: 'shield', title: 'SOS alerts nobody', body: 'Aman’s alert is staged and yours is not sent. In a real emergency in India, call 112.' },
  { icon: 'map', title: 'The roads are real', body: 'Maps, routes and distances come from OpenStreetMap and Overture data.' },
];

export function DemoFacts() {
  const theme = useTheme();
  return (
    <>
      {facts.map((f) => (
        <View key={f.title} style={styles.fact}>
          <View style={[styles.icon, { backgroundColor: theme.raised }]}><Icon name={f.icon} color={theme.text} /></View>
          <View style={styles.grow}>
            <Txt v="strong">{f.title}</Txt>
            <Txt v="small" c="sub">{f.body}</Txt>
          </View>
        </View>
      ))}
    </>
  );
}

export function DemoSheet() {
  const { about, setAbout } = useApp();
  return (
    <Sheet open={about} title="What is simulated" onClose={() => setAbout(false)} footer={<Button label="Got it" onPress={() => setAbout(false)} />}>
      <DemoFacts />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  bold: { fontWeight: '700' },
  hit: { minHeight: 44, justifyContent: 'center' },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1.5, borderRadius: 7, paddingHorizontal: 8, height: 28 },
  fact: { flexDirection: 'row', gap: 14 },
  icon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
