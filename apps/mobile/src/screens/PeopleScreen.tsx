import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { rpc } from '@/lib/api';
import { announce } from '@/lib/live';
import { useBlocks, usePeople, type Person } from '@/lib/queries';
import { useMe } from '@/store/session';
import { Avatar } from '@/parts/Avatar';
import { Row } from '@/parts/Controls';
import { Empty, Header, Saved, Screen, Section, Status, TextAction } from '@/parts/Screen';
import { attempt } from '@/parts/Toast';

export const people = (fn: string, args: object, done?: string) => attempt(async () => { await rpc(fn, args); announce('connections'); }, done);

export function PeopleScreen() {
  const q = usePeople(useMe());
  const blocks = useBlocks().data ?? [];
  const of = (s: Person['state']) => q.data?.filter((p) => p.state === s) ?? [];
  const row = (p: { id: string; name: string }, right?: ReactNode, sub?: string) => <Row key={p.id} left={<Avatar name={p.name} />} title={p.name} sub={sub} right={right} onPress={() => router.push(`/person/${p.id}`)} />;
  return (
    <Screen header={<Header back="/you" title="Connections" />} onRefresh={q.refresh}>
      <Saved of={q} />
      <Status of={q} empty={<Empty title="No connections yet" body="Open someone’s profile from a trip or from Around Me and choose Connect. Once they accept, you can message and call each other." />} />
      {!!of('asking').length && (
        <Section title="Want to connect">
          {of('asking').map((p) => (
            <View key={p.id}>
              {row(p)}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button small label="Accept" onPress={() => people('respond_to_connection', { other: p.id, accept: true }, `You and ${p.name} are connected.`)} />
                <Button small kind="quiet" label="Decline" onPress={() => people('respond_to_connection', { other: p.id, accept: false })} />
              </View>
            </View>
          ))}
        </Section>
      )}
      {!!of('accepted').length && <Section>{of('accepted').map((p) => row(p))}</Section>}
      {!!of('asked').length && <Section title="Waiting for an answer">{of('asked').map((p) => row(p, <TextAction label="Cancel" onPress={() => people('end_connection', { other: p.id }, 'Request canceled.')} />))}</Section>}
      {!!blocks.length && <Section title="Blocked">{blocks.map((p) => row(p, <TextAction label="Unblock" onPress={() => people('unblock_person', { other: p.id }, `${p.name} is unblocked. You are not connected any more.`)} />))}</Section>}
    </Screen>
  );
}
