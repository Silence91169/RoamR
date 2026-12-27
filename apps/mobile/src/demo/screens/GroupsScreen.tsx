import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Avatar } from '@/demo/components/Avatar';
import { Button } from '@/components/Button';
import { GroupRow, LiveGroupCard } from '@/demo/components/Cards';
import { Field } from '@/components/Field';
import { Header } from '@/demo/components/Header';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Roamy } from '@/components/Roamy';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { FRIENDS, person, TRAVELERS } from '@/demo/data/people';
import { useTheme } from '@/hooks/useTheme';
import { useApp } from '@/demo/store/useApp';

const CODE = 'ROAM-482';

export function GroupsScreen() {
  const theme = useTheme();
  const { create } = useLocalSearchParams<{ create?: string }>();
  const { groups, connected, createGroup, say } = useApp();
  const [open, setOpen] = useState(false);
  const [showPast, setShowPast] = useState(true);
  const [name, setName] = useState('');
  const [invited, setInvited] = useState<string[]>([]);
  const active = groups.filter((g) => !g.past);
  const live = active.filter((g) => g.live);
  const planned = active.filter((g) => !g.live);
  const card = [styles.card, { backgroundColor: theme.surface, boxShadow: theme.shadow }];
  const line = { borderTopWidth: 1, borderColor: theme.border };
  const past = groups.filter((g) => g.past);
  const contacts = [...FRIENDS, ...TRAVELERS.filter((p) => connected.includes(p.id))];

  useEffect(() => {
    if (create) {
      setOpen(true);
      router.setParams({ create: undefined });
    }
  }, [create]);

  const submit = () => {
    const id = createGroup(name.trim(), invited);
    setOpen(false);
    setName('');
    setInvited([]);
    router.push(`/chat/${id}`);
  };

  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <Header title="Groups" demo right={<Button small icon="plus" label="New group" short="New" onPress={() => setOpen(true)} />} />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {active.length === 0 && (
          <View style={styles.empty}>
            <Roamy mood="group" size={140} />
            <Txt v="heading">No groups yet</Txt>
            <Txt c="sub">Create one or ask a friend for an invite code</Txt>
          </View>
        )}
        {live.map((g) => <LiveGroupCard key={g.id} group={g} />)}
        {planned.length > 0 && (
          <View>
            <Txt v="heading" role="heading" style={styles.title}>Planning</Txt>
            <View style={card}>{planned.map((g, i) => <View key={g.id} style={i > 0 && line}><GroupRow group={g} /></View>)}</View>
          </View>
        )}
        <View>
          <Press onPress={() => setShowPast(!showPast)} aria-expanded={showPast} scale={0.99} style={styles.past}>
            <Txt v="heading" style={styles.grow}>Past groups ({past.length})</Txt>
            <Icon name={showPast ? 'up' : 'down'} color={theme.sub} />
          </Press>
          {showPast && <View style={card}>{past.map((g, i) => <View key={g.id} style={i > 0 && line}><GroupRow group={g} /></View>)}</View>}
        </View>
      </ScrollView>

      <Sheet open={open} title="New group" onClose={() => setOpen(false)} footer={<Button label="Create group" disabled={!name.trim()} onPress={submit} />}>
        <Field label="Group name" value={name} onChangeText={setName} placeholder="Sunrise at Rajmachi" autoFocus maxLength={30} />
        <View>
          <Txt v="small" style={styles.bold}>Invite friends</Txt>
          {contacts.map((p) => {
            const on = invited.includes(p.id);
            return (
              <View key={p.id} style={styles.contact}>
                <Avatar name={p.name} />
                <Txt v="strong" style={styles.grow}>{person(p.id).name}</Txt>
                <Button small kind={on ? 'quiet' : 'tonal'} icon={on ? 'check' : undefined} label={on ? 'Invited' : 'Invite'} onPress={() => setInvited(on ? invited.filter((i) => i !== p.id) : [...invited, p.id])} />
              </View>
            );
          })}
        </View>
        <Press
          style={[styles.code, { backgroundColor: theme.raised }]}
          onPress={async () => {
            await Clipboard.setStringAsync(CODE).catch(() => {});
            say('Invite code copied');
          }}
        >
          <View style={styles.grow}>
            <Txt v="caption" c="sub">Invite code</Txt>
            <Txt v="heading">{CODE}</Txt>
          </View>
          <Icon name="copy" color={theme.link} />
        </Press>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  grow: { flex: 1 },
  bold: { fontWeight: '600' },
  body: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 24 },
  title: { paddingHorizontal: 4, marginBottom: 10 },
  card: { borderRadius: 18, paddingHorizontal: 16 },
  past: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: 4, marginBottom: 4 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 40 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  code: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 16 },
});
