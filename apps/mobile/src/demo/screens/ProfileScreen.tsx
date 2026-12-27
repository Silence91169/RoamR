import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/demo/components/Avatar';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Header, TextAction } from '@/demo/components/Header';
import { Icon, type IconName } from '@/components/Icon';
import { MiniMap } from '@/demo/components/MiniMap';
import { Press } from '@/components/Press';
import { Scrim } from '@/components/Scrim';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { ME } from '@/demo/data/people';
import { useTheme } from '@/hooks/useTheme';
import { getRoute, type RouteKey } from '@/demo/lib/geo';
import { useApp } from '@/demo/store/useApp';
import { useAppearance, type Appearance } from '@/store/appearance';

const history: { route: RouteKey; date: string }[] = [
  { route: 'Mumbai-Alibag', date: '6 Dec' },
  { route: 'Mumbai-Pune', date: '22 Nov' },
  { route: 'Mumbai-Matheran', date: '19 Oct' },
];
const travelled = history.map((h) => h.route);
const modes: { key: Appearance; label: string }[] = [{ key: 'auto', label: 'Auto' }, { key: 'light', label: 'Light' }, { key: 'dark', label: 'Dark' }];

export function ProfileScreen() {
  const theme = useTheme();
  const { routes, groups, contacts, settings, toggle, addContact, removeContact, reset } = useApp();
  const { appearance, setAppearance } = useAppearance();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const { top } = useSafeAreaInsets();
  const card = [styles.card, { backgroundColor: theme.surface, boxShadow: theme.shadow }];
  const line = { borderTopWidth: 1, borderColor: theme.border };
  const km = history.reduce((sum, h) => sum + getRoute(h.route).km, 0);

  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
        <MiniMap detailed routes={travelled} pad={46} style={{ height: top + 236 }} />
        <Scrim color={theme.bg} height={top + 96} />
        <View style={styles.head}><Header title="Profile" demo /></View>
        <View style={styles.me}>
          <Avatar name={ME.name} size={96} />
          <View style={styles.grow}>
            <Txt v="title">{ME.name}</Txt>
            <View style={styles.place}>
              <Icon name={settings.sharing ? 'pin' : 'hidden'} size={18} color={settings.sharing ? theme.live : theme.sub} weight={2.2} />
              <Txt v="small" c="sub" style={styles.shrink}>{settings.sharing ? 'Near Khopoli, just now' : 'Location hidden'}</Txt>
            </View>
          </View>
        </View>
        <View style={[card, styles.stats]}>
          <Stat n={`${km}`} label="km so far" />
          <Stat n={`${routes.length}`} label="Routes" divided onPress={() => router.push('/routes')} />
          <Stat n={`${groups.length}`} label="Groups" divided onPress={() => router.navigate('/groups')} />
        </View>

        <Title text="Past trips" sub="Drawn on the map above" />
        <View style={card}>
          {history.map((h, i) => (
            <Press key={h.route} scale={0.99} onPress={() => router.push(`/map?route=${h.route}`)} style={[styles.item, styles.trip, i > 0 && line]}>
              <MiniMap route={h.route} pad={9} style={styles.thumb} />
              <View style={styles.grow}>
                <Txt v="strong">{h.route.split('-')[1]}</Txt>
                <Txt v="small" c="sub">From Mumbai, {h.date}</Txt>
              </View>
              <Txt v="number">{getRoute(h.route).km} km</Txt>
              <Icon name="right" size={18} color={theme.sub} />
            </Press>
          ))}
        </View>

        <Title text="Trusted contacts" sub="In a practice SOS, you see who would be told" />
        <View style={card}>
          {contacts.map((c, i) => (
            <View key={c.id} style={[styles.item, i > 0 && line]}>
              <Avatar name={c.name} size={42} />
              <Txt v="strong" style={styles.grow}>{c.name}</Txt>
              <TextAction label="Remove" tone="alert" onPress={() => removeContact(c.id)} />
            </View>
          ))}
          <Press onPress={() => setAdding(true)} scale={0.99} style={[styles.item, contacts.length > 0 && line]}>
            <View style={styles.plus}><Icon name="plus" color={theme.link} size={24} /></View>
            <Txt v="strong" c="link">Add contact</Txt>
          </Press>
        </View>

        <Title text="Settings" />
        <View style={card}>
          <Setting icon="pin" label="Location sharing" hint="Your crew can see where you are" on={settings.sharing} onChange={() => toggle('sharing')} />
          <Setting icon="eye" divided label="Visible to travelers" hint="People on your road can find you" on={settings.visible} onChange={() => toggle('visible')} />
          <Setting icon="bell" divided label="Notifications" hint="Messages, trips and SOS alerts" on={settings.notifications} onChange={() => toggle('notifications')} />
          <View style={[styles.item, line]}>
            <Icon name="theme" size={24} color={theme.sub} />
            <Txt v="strong" style={styles.grow}>Theme</Txt>
            <View role="radiogroup" style={[styles.segment, { backgroundColor: theme.raised }]}>
              {modes.map((m) => {
                const on = appearance === m.key;
                return (
                  <Press key={m.key} role="radio" aria-checked={on} onPress={() => setAppearance(m.key)} style={[styles.mode, on && { backgroundColor: theme.dark ? '#41566E' : '#fff' }]}>
                    <Txt v="small" c={on ? 'text' : 'sub'} style={styles.bold}>{m.label}</Txt>
                  </Press>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.out}>
          <Button kind="quiet" label="Sign out" onPress={() => { reset(); router.replace('/onboarding'); }} />
          <Txt v="small" c="sub" style={styles.note}>This is a demo with made-up people and trips. Signing out starts it over.</Txt>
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
      {sub && <Txt v="small" c="sub">{sub}</Txt>}
    </View>
  );
}

function Stat({ n, label, divided, onPress }: { n: string; label: string; divided?: boolean; onPress?: () => void }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} disabled={!onPress} style={[styles.stat, divided && { borderLeftWidth: 1, borderColor: theme.border }]}>
      <Txt v="title">{n}</Txt>
      <Txt v="small" c="sub">{label}</Txt>
    </Press>
  );
}

function Setting({ icon, label, hint, on, divided, onChange }: { icon: IconName; label: string; hint: string; on: boolean; divided?: boolean; onChange: () => void }) {
  const theme = useTheme();
  return (
    <View style={[styles.item, styles.setting, divided && { borderTopWidth: 1, borderColor: theme.border }]}>
      <Icon name={icon} size={24} color={theme.sub} />
      <View style={styles.grow}>
        <Txt v="strong">{label}</Txt>
        <Txt v="small" c="sub">{hint}</Txt>
      </View>
      <Switch
        value={on}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: theme.dark ? brand.roamrBlue : theme.link, false: brand.smokeGray }}
        thumbColor="#fff"
        {...({ activeThumbColor: '#fff' } as object)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  grow: { flex: 1 },
  shrink: { flexShrink: 1 },
  bold: { fontWeight: '700' },
  body: { paddingBottom: 32 },
  head: { position: 'absolute', left: 0, right: 0, top: 0 },
  me: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, paddingHorizontal: 20, marginTop: -34 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  card: { marginHorizontal: 16, borderRadius: 18, paddingHorizontal: 16 },
  stats: { flexDirection: 'row', marginTop: 20, paddingHorizontal: 0 },
  stat: { flex: 1, paddingVertical: 14, paddingHorizontal: 16 },
  titleBox: { paddingHorizontal: 20, marginTop: 28, marginBottom: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 10 },
  trip: { minHeight: 80 },
  setting: { minHeight: 74 },
  thumb: { width: 64, height: 56, borderRadius: 12 },
  plus: { width: 42, alignItems: 'center' },
  segment: { flexDirection: 'row', borderRadius: 13, padding: 3 },
  mode: { height: 44, minWidth: 48, paddingHorizontal: 10, alignItems: 'center', borderRadius: 10, justifyContent: 'center' },
  out: { padding: 20, paddingTop: 28, gap: 12 },
  note: { textAlign: 'center' },
});
