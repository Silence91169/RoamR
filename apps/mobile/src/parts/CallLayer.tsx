import * as Haptics from 'expo-haptics';
import { router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { ForceDark } from '@/hooks/useTheme';
import { answer, decline, dismiss, setMuted, useCall } from '@/lib/voice/engine';
import { phaseLine, useClock } from '@/screens/CallScreen';
import { Avatar } from './Avatar';
import { MicSheet } from './CrewCall';
import { attempt } from './Toast';

/** The call someone is in, reachable from every screen. */
export function CallBar() {
  const s = useCall();
  const path = usePathname();
  const time = useClock(s.since);
  const { top } = useSafeAreaInsets();
  const over = s.phase === 'ended';
  const elsewhere = path !== '/call';
  useEffect(() => { if (!over || !s.note || !elsewhere) return; const id = setTimeout(dismiss, 4000); return () => clearTimeout(id); }, [over, s.note, elsewhere]);
  if (!s.call || !elsewhere) return null;
  return (
    <View style={[styles.bar, { paddingTop: top + 4 }]}>
      <Press onPress={() => router.push('/call')} disabled={over} scale={0.99} accessibilityLabel={`Return to call with ${s.call.title}`} style={styles.open}>
        <Icon name="phone" size={20} color="#fff" />
        <View style={styles.grow}>
          <Txt v="small" c="#fff" numberOfLines={1} style={styles.bold}>{s.call.title}</Txt>
          <Txt v="caption" c="#E4F6EE" numberOfLines={1} aria-live="polite">{over ? s.note : phaseLine(s.phase, s.call, time)}</Txt>
        </View>
      </Press>
      {!over && s.mic === 'on' && <Press onPress={() => setMuted(!s.muted)} aria-pressed={s.muted} accessibilityLabel={s.muted ? 'Unmute' : 'Mute'} style={styles.mute}><Icon name={s.muted ? 'muted' : 'mic'} color="#fff" /></Press>}
    </View>
  );
}

/** A direct call ringing here. Shown over whatever is open. */
export function Incoming() {
  const ring = useCall((s) => s.incoming);
  const inCall = useCall((s) => !!s.call && s.phase !== 'ended');
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const { top } = useSafeAreaInsets();
  const id = ring?.id;
  useEffect(() => {
    setBlocked(false);
    if (!id || Platform.OS === 'web') return;
    const buzz = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    buzz();
    const t = setInterval(buzz, 2000);
    return () => clearInterval(t);
  }, [id]);
  if (!ring || inCall) return null;
  const caller = ring.people.find((p) => p.user_id === ring.started_by)?.name ?? ring.title;
  const pick = async () => {
    setBusy(true);
    await attempt(async () => { if (await answer(ring.id)) router.push('/call'); else setBlocked(true); });
    setBusy(false);
  };
  return (
    <ForceDark>
      <View style={[styles.host, { paddingTop: top + 10 }]} pointerEvents="box-none">
        <View role="alertdialog" aria-label={`${caller} is calling`} aria-live="assertive" style={styles.card}>
          <View style={styles.who}><Avatar name={caller} size={52} /><View style={styles.grow}><Txt v="heading" c="#fff">{caller}</Txt><Txt v="small" c="sub">is calling you</Txt></View></View>
          <View style={styles.row}>
            <Button kind="quiet" label="Decline" onPress={() => attempt(() => decline(ring.id))} style={styles.grow} />
            <Button icon="phone" label="Answer" disabled={busy} onPress={pick} style={styles.grow} />
          </View>
        </View>
      </View>
      <MicSheet open={blocked} onClose={() => setBlocked(false)} retry={pick} />
    </ForceDark>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  bold: { fontWeight: '700' },
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0B6E4F', paddingBottom: 4, paddingLeft: 20, paddingRight: 8 },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  mute: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  host: { ...StyleSheet.absoluteFill, zIndex: 80, paddingHorizontal: 12 },
  card: { backgroundColor: '#1A2838', borderRadius: 22, padding: 18, gap: 16, boxShadow: '0 12px 40px rgba(0,0,0,0.5)', borderWidth: 1, borderColor: brand.roamrBlue },
  who: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  row: { flexDirection: 'row', gap: 10 },
});
