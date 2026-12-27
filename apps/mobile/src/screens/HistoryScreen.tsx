import { router } from 'expo-router';
import { View } from 'react-native';
import { dayOf } from '@/lib/format';
import { useTrips } from '@/lib/queries';
import { Empty, Header, Saved, Screen, Section, Status } from '@/parts/Screen';
import { TripRow } from '@/parts/TripBits';

export function HistoryScreen() {
  const q = useTrips();
  const list = (s: string) => q.data?.filter((t) => t.status === s).sort((a, b) => (b.ended_at ?? b.updated_at).localeCompare(a.ended_at ?? a.updated_at)) ?? [];
  const done = list('completed'), off = list('canceled');
  return (
    <Screen header={<Header back title="Past trips" />} onRefresh={q.refresh}>
      <Saved of={q} />
      <Status of={q} />
      {q.data && !done.length && !off.length && <Empty title="No past trips" body="Trips move here when they end. You can copy any of them to plan it again." />}
      {!!done.length && <View>{done.map((t) => <TripRow key={t.id} trip={t} note={t.ended_at ? `Finished ${dayOf(t.ended_at)}` : undefined} onPress={() => router.push(`/trip/${t.id}`)} />)}</View>}
      {!!off.length && <Section title="Canceled">{off.map((t) => <TripRow key={t.id} trip={t} onPress={() => router.push(`/trip/${t.id}`)} />)}</Section>}
    </Screen>
  );
}
