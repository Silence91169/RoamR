import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Button } from '@/components/Button';
import { Txt } from '@/components/Txt';
import { rpc } from '@/lib/api';
import { useData } from '@/lib/data';
import { ago } from '@/lib/format';
import type { CallInfo } from '@/lib/types';
import { useCall } from '@/lib/voice/engine';
import { CrewCallButton } from '@/parts/CrewCall';
import { Empty, Header, Screen, Status } from '@/parts/Screen';
import { useMe } from '@/store/session';

/** Where a call notification leads. The ringing card appears over it by itself. */
export function CallLinkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useMe();
  const q = useData<CallInfo>(`call:${id}`, () => rpc('live_call', { call: id }), { topics: ['call'], id, volatile: true });
  const inside = useCall((s) => s.call?.id === id && s.phase !== 'ended');
  useEffect(() => { if (inside) router.replace('/call'); }, [inside]);
  const c = q.data;
  const other = c?.people.find((p) => p.user_id !== me)?.user_id;
  return (
    <Screen header={<Header back title={c?.title ?? 'Call'} />}>
      {q.error && !c ? <Empty title="This call is not available" body="It may have ended, or you no longer have access to it." action="Back to your trips" onPress={() => router.replace('/home')} /> : <Status of={q} rows={1} />}
      {c?.state === 'active' && c.trip_id && <><Txt c="sub">The crew is talking now.</Txt><CrewCallButton trip={c.trip_id} /></>}
      {c?.state === 'ringing' && <Txt c="sub">{c.title} is calling you.</Txt>}
      {c?.state === 'ended' && <><Txt c="sub">{c.end_reason === 'missed' ? 'Missed call' : 'This call has ended'}, {ago(c.created_at)}.</Txt>{c.kind === 'direct' && other && <Button label="Open profile to call back" onPress={() => router.replace(`/person/${other}`)} />}</>}
    </Screen>
  );
}
