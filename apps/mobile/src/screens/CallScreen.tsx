import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Overlay } from '@/parts/Overlay';
import { Txt } from '@/components/Txt';
import { brand, fill } from '@/constants/colors';
import { ForceDark, useTheme } from '@/hooks/useTheme';
import { rpc } from '@/lib/api';
import { useMembers } from '@/lib/queries';
import type { CallInfo } from '@/lib/types';
import { systemPicker } from '@/lib/voice/audio';
import { choose, dismiss, hangUp, setMuted, turnMicOn, useCall } from '@/lib/voice/engine';
import { useMe } from '@/store/session';
import { Avatar } from '@/parts/Avatar';
import { Choice, Row } from '@/parts/Controls';
import { MicSheet } from '@/parts/CrewCall';
import { goBack, IconButton, Note, TextAction } from '@/parts/Screen';
import { attempt, say } from '@/parts/Toast';

export const CallScreen = () => <ForceDark><Call /></ForceDark>;

export function useClock(since: number | null) {
  const [, tick] = useState(0);
  useEffect(() => { if (!since) return; const id = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(id); }, [since]);
  if (!since) return '';
  const s = Math.floor((Date.now() - since) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export const phaseLine = (phase: string, call: CallInfo | null, time: string) =>
  phase === 'calling' ? 'Ringing' : phase === 'connecting' ? 'Connecting' : phase === 'reconnecting' ? 'Connection lost. Trying to get back in' : phase === 'connected' ? `${call?.kind === 'crew' ? 'Crew call' : 'In call'}, ${time}` : 'Call ended';

function Call() {
  const me = useMe();
  const { top, bottom } = useSafeAreaInsets();
  const s = useCall();
  const time = useClock(s.since);
  const [sheet, setSheet] = useState<'sound' | 'invite' | 'mic' | null>(null);
  const { call, phase } = s;
  const over = phase === 'ended';
  useEffect(() => {
    if (!over) return;
    const id = setTimeout(() => { dismiss(); goBack(); }, s.note ? 3500 : 0);
    return () => clearTimeout(id);
  }, [over, s.note]);

  const here = call?.people.filter((p) => p.state === 'joined' || p.state === 'reconnecting') ?? [];
  const away = call?.people.filter((p) => p.state === 'invited' || p.state === 'declined' || p.state === 'missed') ?? [];
  const big = call?.kind === 'direct';
  const shown = big ? call.people.filter((p) => p.user_id !== me) : here;
  return (
    <View style={[styles.page, { backgroundColor: brand.deepNight, paddingTop: top + 8, paddingBottom: bottom + 16 }]}>
      <View style={styles.bar}>
        <IconButton icon="down" label="Keep talking and go back" onPress={() => goBack()} />
        <View style={styles.grow} />
        {call?.kind === 'crew' && !over && <IconButton icon="plus" label="Invite to the call" onPress={() => setSheet('invite')} />}
      </View>
      <View style={styles.title}>
        <Txt v="title" role="heading" style={styles.center}>{call?.title ?? 'Call'}</Txt>
        <Txt c={phase === 'reconnecting' ? 'alert' : 'sub'} aria-live="polite" style={styles.center}>{over && s.note ? s.note : phaseLine(phase, call, time)}</Txt>
      </View>
      <ScrollView contentContainerStyle={styles.people}>
        {shown.map((p) => {
          const talks = s.speaking.includes(p.user_id);
          const mute = p.user_id === me ? s.muted || s.mic !== 'on' : s.quiet.includes(p.user_id);
          const size = big ? 132 : 84;
          return (
            <View key={p.user_id} accessible accessibilityLabel={`${p.name}${p.user_id === me ? ', you' : ''}${talks ? ', speaking' : ''}${mute && !over ? ', muted' : ''}${p.state === 'reconnecting' ? ', reconnecting' : ''}`} style={styles.person}>
              <View style={[styles.ring, { borderColor: talks ? '#35C795' : 'transparent' }]}>
                <Avatar name={p.name} role={p.user_id === me ? 'me' : 'crew'} size={size} faded={p.state === 'reconnecting'} />
                {mute && !over && phase !== 'calling' && <View style={styles.mute}><Icon name="muted" size={18} color="#fff" /></View>}
              </View>
              <Txt v="strong" numberOfLines={1}>{p.user_id === me ? 'You' : p.name}</Txt>
              <Txt v="caption" c={talks ? 'live' : 'sub'}>{p.state === 'reconnecting' ? 'Reconnecting' : talks ? 'Speaking' : ' '}</Txt>
            </View>
          );
        })}
        {!big && !!away.length && <Txt v="small" c="sub" style={styles.away}>Not in the call: {away.map((p) => `${p.name} (${p.state === 'invited' ? 'invited' : p.state === 'declined' ? 'declined' : 'no answer'})`).join(', ')}</Txt>}
      </ScrollView>
      {!over && s.mic !== 'on' && phase !== 'calling' && (
        <View style={styles.pad}><Note tone="alert" icon="muted" action="Turn microphone on" onPress={async () => { if (!(await turnMicOn())) setSheet('mic'); }}>You are listening only. The others cannot hear you.</Note></View>
      )}
      <View style={styles.controls}>
        <Control icon={s.muted ? 'muted' : 'mic'} label={s.muted ? 'Unmute' : 'Mute'} on={s.muted} disabled={over || s.mic !== 'on'} onPress={() => setMuted(!s.muted)} />
        <Control icon="phone" label={phase === 'calling' ? 'Cancel' : call?.kind === 'crew' ? 'Leave' : 'Hang up'} end disabled={over} onPress={hangUp} />
        <Control icon="speaker" label="Sound" disabled={over} onPress={() => (systemPicker ? systemPicker() : setSheet('sound'))} />
      </View>
      <Overlay open={sheet === 'sound'} title="Play sound through" onClose={() => setSheet(null)}>
        {s.outputs.length > 1
          ? <Choice label="Play sound through" value={s.output || s.outputs[0].id} onChange={(id) => attempt(() => choose(id))} options={s.outputs.map((o) => ({ value: o.id, label: o.label }))} />
          : <Txt c="sub">This device decides where the sound goes. Connect earphones, or change the output in its sound settings.</Txt>}
      </Overlay>
      {call && <Invite open={sheet === 'invite'} call={call} onClose={() => setSheet(null)} />}
      <MicSheet open={sheet === 'mic'} onClose={() => setSheet(null)} retry={async () => { if (await turnMicOn()) setSheet(null); }} />
    </View>
  );
}

function Control({ icon, label, onPress, on, end, disabled }: { icon: IconName; label: string; onPress: () => void; on?: boolean; end?: boolean; disabled?: boolean }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={label} aria-pressed={on} style={[styles.control, disabled && styles.faint]}>
      <View style={[styles.circle, { backgroundColor: end ? fill.sos : on ? '#fff' : theme.raised }, end && styles.turn]}><Icon name={icon} size={28} color={on ? brand.deepNight : '#fff'} /></View>
      <Txt v="small">{label}</Txt>
    </Press>
  );
}

function Invite({ open, call, onClose }: { open: boolean; call: CallInfo; onClose: () => void }) {
  const crew = useMembers(call.trip_id ?? '', open && !!call.trip_id).data ?? [];
  const out = crew.filter((m) => m.state === 'approved' && !call.people.some((p) => p.user_id === m.user_id && ['joined', 'reconnecting'].includes(p.state)));
  return (
    <Overlay open={open} title="Invite to the call" onClose={onClose}>
      {out.length ? <View>{out.map((m) => <Row key={m.user_id} left={<Avatar name={m.name} role="crew" />} title={m.name} right={<TextAction label="Invite" onPress={() => attempt(async () => { await rpc('invite_to_call', { call: call.id, who: m.user_id }); say(`${m.name} was invited.`); })} />} />)}</View>
        : <Txt c="sub">Everyone on this trip is in the call.</Txt>}
    </Overlay>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  grow: { flex: 1 },
  pad: { paddingHorizontal: 20 },
  bar: { flexDirection: 'row', paddingHorizontal: 10 },
  title: { paddingHorizontal: 24, gap: 4 },
  center: { textAlign: 'center' },
  people: { flexGrow: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignContent: 'center', justifyContent: 'center', padding: 20 },
  person: { width: 116, alignItems: 'center' },
  ring: { borderWidth: 4, borderRadius: 100, padding: 4, marginBottom: 6 },
  mute: { position: 'absolute', right: 0, bottom: 0, width: 32, height: 32, borderRadius: 16, backgroundColor: '#3B4C5E', borderWidth: 3, borderColor: brand.deepNight, alignItems: 'center', justifyContent: 'center' },
  away: { width: '100%', textAlign: 'center' },
  controls: { flexDirection: 'row', justifyContent: 'space-evenly', paddingTop: 16 },
  control: { alignItems: 'center', gap: 8, width: 92 },
  circle: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  turn: { transform: [{ rotate: '135deg' }] },
  faint: { opacity: 0.4 },
});
