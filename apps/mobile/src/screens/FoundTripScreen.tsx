import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Txt } from '@/components/Txt';
import { dateOnly, modes } from '@/lib/format';
import { useTripCard } from '@/lib/queries';
import { change } from '@/lib/trips';
import { Row } from '@/parts/Controls';
import { Empty, Header, Note, Saved, Screen, Status } from '@/parts/Screen';
import { attempt } from '@/parts/Toast';
import { TripSign } from '@/parts/TripBits';

/** What a traveler sees before the organizer lets them in: towns and a date, never the meeting point or the exact route. */
export function FoundTripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useTripCard(id);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const c = q.data;
  useEffect(() => { if (c?.my_state === 'approved') router.replace(`/trip/${id}`); }, [c?.my_state, id]);
  const run = async (fn: string, args: object, done: string) => { setBusy(true); await attempt(() => change(fn, args, id), done); q.refresh(); setBusy(false); };
  if (!c) {
    return (
      <Screen header={<Header back="/find" title="Trip" />}>
        {q.error?.code === 'not_found' ? <Empty title="This trip is not open to you" body="It may have started, been canceled or been made invite only." action="Find another trip" onPress={() => router.replace('/find')} /> : <Status of={q} />}
      </Screen>
    );
  }
  const closed = c.my_state === 'declined' || c.my_state === 'removed';
  return (
    <Screen
      header={<Header back="/find" title={c.title} />}
      footer={c.my_state === 'requested'
        ? <Button kind="tonal" label="Withdraw request" disabled={busy} onPress={() => run('withdraw_request', { trip: id }, 'Request withdrawn.')} />
        : closed || c.status !== 'upcoming' ? undefined : <Button label="Ask to join" disabled={busy} onPress={() => run('request_to_join', { trip: id, message: note }, `${c.organizer_name} will see your request.`)} />}
    >
      <Saved of={q} />
      <TripSign to={c.to} line={`From ${c.from}, ${dateOnly(c.date)}`} value={c.distance_km ? String(c.distance_km) : undefined} unit="km" />
      <Txt v="strong">{c.going} going{c.stops ? `, ${c.stops} ${c.stops === 1 ? 'stop' : 'stops'} on the way` : ''}. {modes[c.mode].label}.</Txt>
      <Row icon="user" title={c.organizer_name} sub="Organizer" onPress={() => router.push(`/person/${c.organizer}`)} />
      {c.my_state === 'requested' ? <Note icon="info">Your request is waiting for {c.organizer_name}. You get a notification when they answer.</Note>
        : closed ? <Note>{c.organizer_name} has closed this request.</Note>
          : <Field label={`Message to ${c.organizer_name} (optional)`} value={note} onChangeText={setNote} maxLength={200} multiline placeholder="Say how you are traveling and where you would join" />}
      <Txt v="small" c="sub">The departure time, meeting point, stops and crew chat open once {c.organizer_name} approves you.</Txt>
    </Screen>
  );
}
