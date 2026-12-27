import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, TextAction } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { ME } from '@/data/people';
import { useTheme } from '@/hooks/useTheme';
import { getRoute, type RouteKey } from '@/lib/geo';
import { useApp, type Appearance } from '@/store/useApp';

const history: { route: RouteKey; date: string }[] = [
  { route: 'Mumbai-Alibag', date: '6 Dec' },
  { route: 'Mumbai-Pune', date: '22 Nov' },
  { route: 'Mumbai-Matheran', date: '19 Oct' },
];
const modes: { key: Appearance; label: string }[] = [{ key: 'auto', label: 'Auto' }, { key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }];

export function ProfileScreen() {
  const theme = useTheme();
  const { routes, groups, contacts, settings, appearance, toggle, setAppearance, addContact, removeContact, reset } = useApp();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const card = [styles.card, { borderColor: theme.border }];
  const travelled = history.reduce((sum, h) => sum + getRoute(h.route).km, 0);

  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <Header title="Profile" />
        <View style={[card, styles.pad]}>
          <View style={styles.row}>
            <Avatar name={ME.name} size={80} />
            <View style={styles.grow}>
              <Txt v="heading">{ME.name}</Txt>
              <Txt v="caption" c="sub">Last seen near Khopoli, just now</Txt>
            </View>
          </View>
          <View style={styles.stats}>
            <Stat n={`${routes.length}`} label="Routes" onPress={() => router.push('/routes')} />
            <Stat n={`${groups.length}`} label="Groups" onPress={() => router.navigate('/groups')} />
            <Stat n={`${travelled} km`} label="Traveled" />
          </View>
        </View>

        <Title text="Travel history" />
        <View style={card}>
          {history.map((h, i) => (
            <Press key={h.route} scale={0.99} onPress={() => router.push(`/map?route=${h.route}`)} style={[styles.item, i > 0 && { borderTopWidth: 1, borderColor: theme.border }]}>
              <View style={styles.grow}>
                <Txt v="strong">{h.route.replace('-', ' to ')}</Txt>
                <Txt v="caption" c="sub">{h.date}, {getRoute(h.route).km} km</Txt>
              </View>
              <Icon name="right" size={18} color={theme.sub} />
            </Press>
          ))}
        </View>

        <Title text="Trusted contacts" sub="They are alerted when you send an SOS" />
        <View style={card}>
          {contacts.map((c) => (
            <View key={c.id} style={styles.item}>
              <Avatar name={c.name} size={36} />
              <Txt v="strong" style={styles.grow}>{c.name}</Txt>
              <TextAction label="Remove" onPress={() => removeContact(c.id)} />
            </View>
          ))}
          <Press onPress={() => setAdding(true)} scale={0.99} style={styles.item}>
            <Icon name="plus" color={theme.link} />
            <Txt v="strong" c="link">Add contact</Txt>
          </Press>
        </View>

        <Title text="Settings" />
        <View style={card}>
          <Setting label="Location sharing" on={settings.sharing} onChange={() => toggle('sharing')} />
          <Setting label="Show me to nearby travelers" on={settings.visible} onChange={() => toggle('visible')} />
          <Setting label="Notifications" on={settings.notifications} onChange={() => toggle('notifications')} />
          <View style={styles.item}>
            <Txt style={styles.grow}>Theme</Txt>
            <View role="radiogroup" style={[styles.segment, { backgroundColor: theme.raised }]}>
              {modes.map((m) => {
                const on = appearance === m.key;
                return (
                  <Press key={m.key} role="radio" aria-checked={on} onPress={() => setAppearance(m.key)} style={[styles.mode, on && { backgroundColor: theme.dark ? '#3A4D64' : '#fff' }]}>
                    <Txt v="small" c={on ? 'text' : 'sub'} style={styles.bold}>{m.label}</Txt>
                  </Press>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.out}>
          <Button kind="quiet" label="Sign out" onPress={() => { reset(); router.replace('/onboarding'); }} />
          <Txt v="caption" c="sub" style={styles.note}>RoamR demo with sample data. Signing out starts it over.</Txt>
        </View>
      </ScrollView>

      <Sheet
        open={adding}
        title="Add a trusted contact"
        onClose={() => setAdding(false)}
        footer={<Button label="Add contact" disabled={!name.trim()} onPress={() => { addContact(name.trim()); setName(''); setAdding(false); }} />}
      >
        <Field label="Name" value={name} onChangeText={setName} placeholder="Someone you trust" autoFocus maxLength={24} />
      </Sheet>
    </View>
  );
}

function Title({ text, sub }: { text: string; sub?: string }) {
  return (
    <View style={styles.titleBox}>
      <Txt v="heading" role="heading">{text}</Txt>
      {sub && <Txt v="caption" c="sub">{sub}</Txt>}
    </View>
  );
}

function Stat({ n, label, onPress }: { n: string; label: string; onPress?: () => void }) {
  return (
    <Press onPress={onPress} disabled={!onPress} style={styles.stat}>
      <Txt v="heading">{n}</Txt>
      <Txt v="caption" c="sub">{label}</Txt>
    </Press>
  );
}

function Setting({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <View style={styles.item}>
      <Txt style={styles.grow}>{label}</Txt>
      <Switch
        value={on}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: brand.roamrBlue, false: brand.smokeGray }}
        thumbColor="#fff"
        {...({ activeThumbColor: '#fff' } as object)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  grow: { flex: 1 },
  bold: { fontWeight: '600' },
  body: { paddingBottom: 32 },
  card: { borderTopWidth: 1, borderBottomWidth: 1 },
  pad: { borderTopWidth: 0, borderBottomWidth: 0, paddingHorizontal: 20, paddingTop: 4, gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, minHeight: 44 },
  titleBox: { paddingHorizontal: 20, marginTop: 24, marginBottom: 10 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingHorizontal: 20 },
  segment: { flexDirection: 'row', borderRadius: 100, padding: 3 },
  mode: { height: 38, paddingHorizontal: 13, borderRadius: 100, justifyContent: 'center' },
  out: { padding: 20, paddingTop: 28, gap: 12 },
  note: { textAlign: 'center' },
});
