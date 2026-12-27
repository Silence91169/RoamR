import { router } from 'expo-router';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Overlay } from './Overlay';
import { Txt } from '@/components/Txt';
import { count } from '@/lib/format';
import { useCalls } from '@/lib/queries';
import { callCrew, callPerson, useCall } from '@/lib/voice/engine';
import { openMicSettings } from '@/lib/voice/audio';
import type { CallInfo } from '@/lib/types';
import { attempt } from './Toast';

export const talking = (c?: CallInfo) => c?.people.filter((p) => p.state === 'joined' || p.state === 'reconnecting') ?? [];
export const useCrewCall = (trip: string) => useCalls().data?.find((c) => c.trip_id === trip && c.state === 'active');

/** Starts the crew call, or joins the one that is running. There is only ever one per trip. */
export function CrewCallButton({ trip, small, style }: { trip: string; small?: boolean; style?: object }) {
  const running = useCrewCall(trip);
  const here = useCall((s) => s.phase !== 'ended' && s.call?.trip_id === trip);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const join = async (listen: boolean) => {
    setBlocked(false);
    setBusy(true);
    await attempt(async () => { if (await callCrew(trip, listen)) router.push('/call'); else setBlocked(true); });
    setBusy(false);
  };
  const n = talking(running).length;
  return (
    <>
      <Button
        small={small} kind={running && !here ? 'primary' : 'tonal'} icon="phone" disabled={busy} style={style}
        label={here ? 'Open crew call' : running ? `Join call, ${count(n, 'person', 'people')}` : 'Crew call'}
        short={here ? 'Open call' : running ? `Join (${n})` : 'Call'}
        onPress={() => (here ? router.push('/call') : join(false))}
      />
      <MicSheet open={blocked} onClose={() => setBlocked(false)} listen={() => join(true)} retry={() => join(false)} />
    </>
  );
}

export function useCallPerson() {
  const [blocked, setBlocked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const call = async (id: string) => {
    setBlocked(null);
    setBusy(true);
    await attempt(async () => { if (await callPerson(id)) router.push('/call'); else setBlocked(id); });
    setBusy(false);
  };
  return { call, busy, sheet: <MicSheet open={!!blocked} onClose={() => setBlocked(null)} retry={() => blocked && call(blocked)} /> };
}

export function MicSheet({ open, onClose, listen, retry }: { open: boolean; onClose: () => void; listen?: () => void; retry: () => void }) {
  const mic = useCall((s) => s.mic);
  return (
    <Overlay nested open={open} title={mic === 'none' ? 'No microphone found' : 'RoamR cannot use your microphone'} onClose={onClose}>
      <Txt c="sub">
        {mic === 'none' ? 'Connect a headset or microphone, then try again.' : openMicSettings ? 'Allow the microphone for RoamR in your phone’s settings, then try again.' : 'Allow the microphone for this site in your browser’s address bar, then try again.'}
      </Txt>
      {mic !== 'none' && openMicSettings && <Button label="Open settings" onPress={openMicSettings} />}
      <Button kind={openMicSettings && mic !== 'none' ? 'tonal' : 'primary'} label="Try again" onPress={retry} />
      {listen && <Button kind="quiet" label="Join and only listen" onPress={listen} />}
    </Overlay>
  );
}
