import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Overlay } from '@/parts/Overlay';
import { Txt } from '@/components/Txt';
import { rpc } from '@/lib/api';
import { modes } from '@/lib/format';
import { useBlocks, useMembers, usePeople, usePerson, useTrip } from '@/lib/queries';
import { change } from '@/lib/trips';
import { useMe } from '@/store/session';
import { Avatar } from '@/parts/Avatar';
import { confirm } from '@/parts/Confirm';
import { Choice, Row } from '@/parts/Controls';
import { useCallPerson } from '@/parts/CrewCall';
import { Empty, goBack, Header, Note, Saved, Screen, Section, Status } from '@/parts/Screen';
import { attempt } from '@/parts/Toast';
import { people } from './PeopleScreen';

type Why = 'harassment' | 'unsafe' | 'spam' | 'impersonation' | 'other';

export function PersonScreen() {
  const { id, trip, name: seen } = useLocalSearchParams<{ id: string; trip?: string; name?: string }>();
  const me = useMe();
  const q = usePerson(id);
  const link = usePeople(me).data?.find((p) => p.id === id)?.state;
  const blocked = useBlocks().data?.some((b) => b.id === id);
  const shared = useTrip(trip ?? '', !!trip);
  const member = useMembers(trip ?? '', !!trip).data?.find((m) => m.user_id === id);
  const phone = useCallPerson();
  const [reporting, setReporting] = useState(false);
  // Someone met through Around Me: their profile opens only after they accept, but you can ask, block or report.
  const p = q.data ?? (seen && q.error?.code === 'not_found' ? { id, display_name: seen, bio: '', home_area: '', modes: [] } : undefined);
  if (!p) {
    return <Screen header={<Header back title="Profile" />}>{q.error?.code === 'not_found' ? <Empty title="This profile is not available" body="You can see people you share a trip with or are connected to." action="Go back" onPress={() => goBack()} /> : <Status of={q} rows={1} />}</Screen>;
  }
  const name = p.display_name ?? 'Traveler';
  const organizing = shared.data?.organizer === me && member?.state === 'approved' && ['upcoming', 'active'].includes(shared.data.status);
  const message = () => attempt(async () => router.push(`/chat/${await rpc<string>('open_direct_chat', { other: id })}`));
  return (
    <View style={styles.page}>
      <Screen header={<Header back title="" />}>
        <Saved of={q} />
        <View style={styles.head}>
          <Avatar name={name} size={84} role={member ? 'crew' : 'traveler'} />
          <View style={styles.page}>
            <Txt v="title" role="heading">{name}</Txt>
            {!!p.home_area && <Txt c="sub">From {p.home_area}</Txt>}
            {!!p.modes.length && <Txt v="small" c="sub">Travels by {p.modes.map((m) => modes[m].label.toLowerCase()).join(', ')}</Txt>}
          </View>
        </View>
        {!!p.bio && <Txt>{p.bio}</Txt>}
        {blocked ? <Note icon="hidden" action="Unblock" onPress={() => people('unblock_person', { other: id }, `${name} is unblocked.`)}>You blocked {name}. You do not see each other’s messages or location, and neither of you can call.</Note>
          : link === 'accepted' ? (
            <View style={styles.pair}>
              <Button icon="chat" label="Message" onPress={message} style={styles.page} />
              <Button kind="tonal" icon="phone" label="Call" disabled={phone.busy} onPress={() => phone.call(id)} style={styles.page} />
            </View>
          ) : link === 'asking' ? (
            <View style={styles.pair}>
              <Button label={`Accept ${name}`} short="Accept" onPress={() => people('respond_to_connection', { other: id, accept: true }, `You and ${name} are connected.`)} style={styles.page} />
              <Button kind="quiet" label="Decline" onPress={() => people('respond_to_connection', { other: id, accept: false })} />
            </View>
          ) : link === 'asked' ? <Button kind="tonal" label="Cancel connection request" onPress={() => people('end_connection', { other: id }, 'Request canceled.')} />
            : (
              <View style={styles.stack}>
                <Button label="Connect" icon="plus" onPress={() => people('request_connection', { other: id }, `${name} will see your request.`)} />
                <Txt v="small" c="sub">You can message and call each other after {name} accepts.</Txt>
              </View>
            )}
        <Section>
          <View>
            {organizing && <Row icon="flag" title="Make organizer" sub="They take over this trip, and you stay on it" onPress={() => confirm({ title: `Hand the trip to ${name}?`, body: 'They can edit, start and end it, and remove people. You can no longer do that.', yes: 'Hand over', run: () => attempt(() => change('make_organizer', { trip: trip!, who: id }, trip!), `${name} is the organizer now.`) })} />}
            {organizing && <Row icon="close" tone="alert" title="Remove from trip" onPress={() => confirm({ title: `Remove ${name}?`, body: 'They lose the trip, its chat, the live map and the crew call right away, and old invite links will not let them back in.', yes: 'Remove', run: () => attempt(async () => { await change('remove_member', { trip: trip!, who: id }, trip!); goBack(); }, `${name} was removed.`) })} />}
            {link === 'accepted' && <Row icon="user" title="Remove connection" onPress={() => confirm({ title: `Remove ${name} from your connections?`, body: 'You can no longer message or call each other. They are not told.', yes: 'Remove', run: () => people('end_connection', { other: id }, 'Connection removed.') })} />}
            {!blocked && <Row icon="hidden" tone="alert" title="Block" onPress={() => confirm({ title: `Block ${name}?`, body: 'Neither of you can find, message or call the other. If you share a trip you both stay on it, but you do not see each other’s messages or location. They are not told.', yes: 'Block', run: () => people('block_person', { other: id }, `${name} is blocked.`) })} />}
            <Row icon="shield" tone="alert" title="Report" onPress={() => setReporting(true)} />
          </View>
        </Section>
      </Screen>
      {phone.sheet}
      <Report open={reporting} who={id} name={name} trip={trip} onClose={() => setReporting(false)} />
    </View>
  );
}

export function Report({ open, who, name, trip, message, onClose }: { open: boolean; who: string; name: string; trip?: string | null; message?: string; onClose: () => void }) {
  const [why, setWhy] = useState<Why>('harassment');
  const [text, setText] = useState('');
  const go = () => attempt(async () => { await rpc('report_person', { other: who, why, details: text, about_trip: trip ?? null, about_message: message ?? null }); setText(''); onClose(); }, 'Report sent. You can also block this person.');
  return (
    <Overlay open={open} title={`Report ${name}`} onClose={onClose}>
      <Txt c="sub">The RoamR team sees this report. {name} does not.</Txt>
      <Choice label="Reason" value={why} onChange={setWhy} options={[{ value: 'harassment', label: 'Harassment' }, { value: 'unsafe', label: 'Unsafe behaviour' }, { value: 'spam', label: 'Spam' }, { value: 'impersonation', label: 'Pretending to be someone' }, { value: 'other', label: 'Something else' }]} />
      <Field label="What happened" value={text} onChangeText={setText} multiline maxLength={1000} />
      <Button label="Send report" onPress={go} />
      <Txt v="small" c="sub">If someone is in danger now, call 112 in India or your local emergency number.</Txt>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  pair: { flexDirection: 'row', gap: 10 },
  stack: { gap: 8 },
});
