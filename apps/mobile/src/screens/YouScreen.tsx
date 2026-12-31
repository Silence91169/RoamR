import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Txt } from '@/components/Txt';
import { rpc } from '@/lib/api';
import { config } from '@/lib/config';
import { put, useData } from '@/lib/data';
import { modes } from '@/lib/format';
import { useOutbox } from '@/lib/outbox';
import { pushState, pushSupported, turnPushOn, type PushState } from '@/lib/push';
import { usePeople, usePrefs, type Prefs } from '@/lib/queries';
import { openMicSettings } from '@/lib/voice/audio';
import { useAppearance } from '@/store/appearance';
import { deleteAccount, signOut, useSession } from '@/store/session';
import { Avatar } from '@/parts/Avatar';
import { confirm } from '@/parts/Confirm';
import { Choice, Row, Toggle } from '@/parts/Controls';
import { Header, Note, Screen, Section, TextAction } from '@/parts/Screen';
import { attempt } from '@/parts/Toast';

const kinds: { key: keyof Prefs; label: string; sub: string }[] = [
  { key: 'trip', label: 'Trips', sub: 'Started, changed, canceled, arrivals' },
  { key: 'invite', label: 'Invites and requests', sub: 'Joining, connecting, trusted contacts' },
  { key: 'message', label: 'Messages', sub: 'Mute single chats from the chat itself' },
  { key: 'call', label: 'Calls', sub: 'Incoming, missed and crew calls' },
];

export function YouScreen() {
  const { profile, me } = useSession();
  const asking = usePeople(me).data?.filter((p) => p.state === 'asking').length ?? 0;
  const prefs = usePrefs();
  const moderator = useData<boolean>('can-moderate', () => rpc('can_moderate'), { volatile: true });
  const [push, setPush] = useState<PushState>();
  const { appearance, setAppearance } = useAppearance();
  const waiting = useOutbox((s) => s.items.length);
  useEffect(() => { pushState().then(setPush); }, []);
  const p = prefs.data;
  const change = (key: keyof Prefs, on: boolean) => {
    if (!p) return;
    const next = { ...p, [key]: on };
    put('prefs', next);
    attempt(() => rpc('save_notification_prefs', { trips: next.trip, invites: next.invite, messages: next.message, calls: next.call })).then((ok) => { if (!ok) put('prefs', p); });
  };
  const leave = () => (waiting
    ? confirm({ title: 'Some changes are not sent yet', body: 'You have messages or edits waiting for a connection. Signing out deletes them.', yes: 'Sign out anyway', run: signOut })
    : signOut());
  const name = profile?.display_name ?? '';
  return (
    <Screen header={<Header title="You" right={<TextAction label="Edit" onPress={() => router.push('/profile')} />} />}>
      <View style={styles.head}>
        <Avatar name={name || '?'} role="me" size={76} />
        <View style={styles.grow}>
          <Txt v="heading">{name}</Txt>
          <Txt v="small" c="sub">{[profile?.home_area, profile?.modes.map((m) => modes[m].label).join(', ')].filter(Boolean).join('. ') || 'Add where you are from and how you travel'}</Txt>
        </View>
      </View>
      {!!profile?.bio && <Txt>{profile.bio}</Txt>}
      <View>
        <Row icon="users" title="Connections" sub={asking ? `${asking} waiting for your answer` : undefined} onPress={() => router.push('/people')} />
        <Row icon="route" title="Past trips" onPress={() => router.push('/history')} />
        <Row icon="shield" title="Trusted contacts" onPress={() => router.push('/trusted')} />
        <Row icon="flag" title="Practice SOS" sub="A rehearsal. RoamR cannot send real alerts yet." onPress={() => router.push('/practice-sos')} />
        {moderator.data === true && !moderator.error && <Row icon="shield" title="Moderation" sub="Review traveler reports" onPress={() => router.push('/moderation')} />}
      </View>
      <Section title="Notifications">
        {push === 'off' && <Note icon="bell" action="Turn on" onPress={() => turnPushOn().then(setPush)}>Notifications on this phone are off, so calls and messages reach you only while RoamR is open.</Note>}
        {push === 'denied' && <Note icon="bell" action="Open settings" onPress={() => openMicSettings?.()}>Notifications are blocked in your phone’s settings.</Note>}
        {(push === 'unavailable' || !pushSupported) && <Note icon="bell">{pushSupported ? 'This build cannot receive phone notifications.' : 'In a browser, RoamR can only notify you while it is open.'}</Note>}
        {Platform.OS === 'web' && <Txt v="small" c="sub">Locked-screen calling and background ringing are coming to the mobile app.</Txt>}
        <View>{p && kinds.map((k) => <Toggle key={k.key} label={k.label} sub={k.sub} value={p[k.key]} onChange={(v) => change(k.key, v)} />)}</View>
      </Section>
      <Section title="Appearance">
        <Choice label="Appearance" value={appearance} onChange={setAppearance} options={[{ value: 'auto', label: 'Match device' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      </Section>
      <Section title="Account">
        <Txt v="small" c="sub">Signing out removes your trips and messages from this device. They stay in your account.</Txt>
        <Button kind="tonal" label="Sign out" onPress={leave} />
        <Row title="Privacy" icon="info" onPress={() => Linking.openURL(config.privacyUrl)} />
        <Row title="Delete account" icon="trash" tone="alert" onPress={() => confirm({ title: 'Delete your account?', body: 'Your profile, messages, connections and photos are deleted now. Trips you organize go to another member, or are deleted if you are alone on them. This cannot be undone.', yes: 'Delete my account', run: () => attempt(deleteAccount) })} />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({ head: { flexDirection: 'row', alignItems: 'center', gap: 16 }, grow: { flex: 1 } });
