import { router, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/Button';
import { Txt } from '@/components/Txt';
import { rpc } from '@/lib/api';
import { useData } from '@/lib/data';
import { clock, dayOf } from '@/lib/format';
import { Empty, Header, Screen, Status } from '@/parts/Screen';
import { TripSign } from '@/parts/TripBits';

type Arrival = { user_id: string; name: string; place: string; at: string; trip_id: string | null };

export function ArrivalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Opening it is what tells the sender it was seen.
  const q = useData<Arrival>(`arrival:${id}`, () => rpc('see_checkin', { checkin: id }));
  const a = q.data;
  return (
    <Screen header={<Header back title="Arrival" />}>
      {q.error?.code === 'not_found' ? <Empty title="This check-in is not available" body="It was sent to other people, or it has been deleted." action="Back to your trips" onPress={() => router.replace('/home')} /> : <Status of={q} rows={1} />}
      {a && (
        <>
          <Txt v="title" role="heading" aria-level={2}>{a.name} has arrived</Txt>
          <TripSign to={a.place} line={`Checked in ${dayOf(a.at)} at ${clock(a.at)}`} />
          <Txt c="sub">{a.name} sent this themselves. RoamR did not check where they are.</Txt>
          {a.trip_id && <Button label="Open the trip" onPress={() => router.push(`/trip/${a.trip_id}`)} />}
          <Button kind="tonal" label={`Open ${a.name}’s profile`} onPress={() => router.push(`/person/${a.user_id}`)} />
        </>
      )}
    </Screen>
  );
}
