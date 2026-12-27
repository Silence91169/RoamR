import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/Button';
import { GroupRow } from '@/components/Cards';
import { Field } from '@/components/Field';
import { Header, TextAction } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Roamy } from '@/components/Roamy';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { FRIENDS, person, TRAVELERS } from '@/data/people';
import { useTheme } from '@/hooks/useTheme';
import { useApp } from '@/store/useApp';

const CODE = 'ROAM-482';

export function GroupsScreen() {
  const theme = useTheme();
  const { create } = useLocalSearchParams<{ create?: string }>();
  const { groups, connected, createGroup, say } = useApp();
  const [open, setOpen] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const [name, setName] = useState('');
  const [invited, setInvited] = useState<string[]>([]);
  const active = groups.filter((g) => !g.past);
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
      <Header title="Groups" right={<TextAction label="New group" onPress={() => setOpen(true)} />} />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {active.length === 0 && (
          <View style={styles.empty}>
            <Roamy mood="group" size={140} />
            <Txt v="heading">No groups yet</Txt>
            <Txt c="sub">Create one or ask a friend for an invite code</Txt>
          </View>
        )}
        {active.map((g) => <GroupRow key={g.id} group={g} />)}
        <Press onPress={() => setShowPast(!showPast)} aria-expanded={showPast} scale={0.99} style={styles.past}>
          <Txt v="strong" c="sub" style={styles.grow}>Past groups ({past.length})</Txt>
          <Icon name={showPast ? 'up' : 'down'} size={18} color={theme.sub} />
        </Press>
        {showPast && past.map((g) => <GroupRow key={g.id} group={g} />)}
      </ScrollView>
      <View style={styles.cta}><Button label="Create group" onPress={() => setOpen(true)} /></View>

      <Sheet open={open} title="New group" onClose={() => setOpen(false)} footer={<Button label="Create group" disabled={!name.trim()} onPress={submit} />}>
        <Field label="Group name" value={name} onChangeText={setName} placeholder="Sunrise at Rajmachi" autoFocus maxLength={30} />
        <View>
          <Txt v="small" c="sub">Invite friends</Txt>
          {contacts.map((p) => {
            const on = invited.includes(p.id);
            return (
              <View key={p.id} style={styles.contact}>
                <Avatar name={p.name} />
                <Txt v="strong" style={styles.grow}>{person(p.id).name}</Txt>
                <Button small kind={on ? 'quiet' : 'outline'} label={on ? 'Invited' : 'Invite'} onPress={() => setInvited(on ? invited.filter((i) => i !== p.id) : [...invited, p.id])} />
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
  body: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 100 },
  past: { flexDirection: 'row', alignItems: 'center', minHeight: 48, marginTop: 8 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 40 },
  cta: { position: 'absolute', left: 20, right: 20, bottom: 16 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  code: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 16 },
});
