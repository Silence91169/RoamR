import { router } from 'expo-router';
import { View } from 'react-native';
import { Txt } from '@/components/Txt';
import { usePeople, useTrusted } from '@/lib/queries';
import { useMe } from '@/store/session';
import { Avatar } from '@/parts/Avatar';
import { Row } from '@/parts/Controls';
import { Empty, Header, Saved, Screen, Section, Status, TextAction } from '@/parts/Screen';
import { people } from './PeopleScreen';

export function TrustedScreen() {
  const me = useMe();
  const q = useTrusted(me);
  const link = usePeople(me);
  const mine = q.data?.mine ?? [];
  const others = link.data?.filter((p) => p.state === 'accepted' && !mine.some((m) => m.id === p.id)) ?? [];
  return (
    <Screen header={<Header back="/you" title="Trusted contacts" />}>
      <Txt c="sub">When you check in on arrival you can choose to tell these people, even if they are not on the trip. They get a RoamR notification. They cannot see your location or your trips.</Txt>
      <Saved of={q} />
      <Status of={q} rows={2} />
      {!!mine.length && <Section title="Your contacts">{mine.map((p) => <Row key={p.id} left={<Avatar name={p.name} />} title={p.name} right={<TextAction label="Remove" tone="alert" onPress={() => people('remove_trusted_contact', { other: p.id }, `${p.name} was removed.`)} />} />)}</Section>}
      <Section title="Add someone">
        {others.length ? <View>{others.map((p) => <Row key={p.id} left={<Avatar name={p.name} />} title={p.name} right={<TextAction label="Add" onPress={() => people('add_trusted_contact', { other: p.id }, `${p.name} is a trusted contact. They have been told.`)} />} />)}</View>
          : <Empty title="Nobody left to add" body="Trusted contacts need a RoamR account and must be connected to you first." action="See your connections" onPress={() => router.push('/people')} />}
      </Section>
      {!!q.data?.theirs.length && (
        <Section title="People who chose you">
          {q.data.theirs.map((p) => <Row key={p.id} left={<Avatar name={p.name} />} title={p.name} sub="May tell you when they arrive" right={<TextAction label="Opt out" onPress={() => people('remove_trusted_contact', { other: p.id, theirs: true }, `${p.name} can no longer send you check-ins.`)} />} />)}
        </Section>
      )}
    </Screen>
  );
}
