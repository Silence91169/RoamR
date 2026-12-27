import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Txt } from '@/components/Txt';
import { ApiError, explain, rpc } from '@/lib/api';
import { announce } from '@/lib/live';
import { dateOnly, modes } from '@/lib/format';
import type { Mode } from '@/lib/types';
import { Empty, Header, Note, Screen, Status } from '@/parts/Screen';
import { TripSign } from '@/parts/TripBits';
import { setNext, useSession } from '@/store/session';

type Peek = { state: 'open' | 'invalid' | 'revoked' | 'expired' | 'full' | 'closed'; title: string; from: string; to: string; date: string; mode: Mode; organizer: string; going: number; trip_id: string | null };

/** Works signed out too, so people see what they are joining before they make an account. */
export function JoinScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const signedIn = useSession((s) => s.state === 'in');
  const [peek, setPeek] = useState<Peek>();
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  // The token is never kept with the saved data.
  const read = () => { setError(null); rpc<Peek>('peek_invite', { token }).then(setPeek).catch(setError); };
  useEffect(read, [token, signedIn]);

  const join = async () => {
    if (!signedIn) { await setNext(`/join/${token}`); router.push('/sign-in'); return; }
    setBusy(true);
    setProblem(undefined);
    try {
      const id = await rpc<string>('accept_invite', { token });
      announce('trip', id);
      router.replace(`/trip/${id}`);
    } catch (e) { setProblem(explain(e)); setBusy(false); }
  };
  const home = () => router.replace(signedIn ? '/home' : '/welcome');
  if (!peek) return <Screen header={<Header title="Trip invite" back />}><Status of={{ data: undefined, loading: !error, error, refresh: read }} /></Screen>;
  if (peek.state !== 'open') {
    return <Screen header={<Header title="Trip invite" back />}><Empty title="This invite does not work" body={explain(new ApiError(`invite_${peek.state}`))} action={signedIn ? 'Go to your trips' : 'Go to RoamR'} onPress={home} /></Screen>;
  }
  return (
    <Screen
      header={<Header title="Trip invite" back />}
      footer={peek.trip_id ? <Button label="Open the trip" onPress={() => router.replace(`/trip/${peek.trip_id}`)} /> : <Button label={signedIn ? 'Join this trip' : 'Sign in to join'} disabled={busy} onPress={join} />}
    >
      <Txt v="title" role="heading" aria-level={2}>{peek.organizer} invited you to {peek.title}</Txt>
      <TripSign to={peek.to} line={`From ${peek.from}, ${dateOnly(peek.date)}`} />
      <Txt v="strong">{peek.going} going. {modes[peek.mode].label}.</Txt>
      <Txt c="sub">{peek.trip_id ? 'You are already on this trip.' : 'After you join you can see the time, the meeting point, the route and the crew chat. The crew can see your name and profile. Your location stays off.'}</Txt>
      {problem && <Note tone="alert">{problem}</Note>}
    </Screen>
  );
}
