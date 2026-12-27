import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { clock } from '@/lib/format';
import { locationSettings, startSharing, stopSharing, useLocation, type Share } from '@/lib/location';
import { Choice } from './Controls';
import { attempt } from './Toast';
import { useTheme } from '@/hooks/useTheme';

const copy: Record<Share, { title: string; body: string; yes: string }> = {
  crew: { title: 'Share your location with your crew', yes: 'Share with crew', body: 'Everyone on this trip sees exactly where you are on the live map. Only your latest place is kept, never a trail.' },
  nearby: { title: 'Turn on Around Me', yes: 'Turn on Around Me', body: 'Travelers on other active trips can see your name, how you travel and a square about 2 km wide that you are somewhere inside. You see the same about them. Your crew sharing is separate.' },
};

/** Asks before anything is shared, and says who sees it and until when. */
export function ShareSheet({ what, trip, onClose }: { what: Share | null; trip: string; onClose: () => void }) {
  const [hours, setHours] = useState('4');
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setDenied(false); }, [what]);
  const c = copy[what ?? 'crew'];
  const go = async () => {
    setBusy(true);
    await attempt(async () => { if (await startSharing(trip, what!, Number(hours))) onClose(); else setDenied(true); });
    setBusy(false);
  };
  return (
    <Sheet open={!!what} title={c.title} onClose={onClose}>
      <Txt c="sub">{c.body}</Txt>
      <Choice label="Stop after" value={hours} onChange={setHours} options={[{ value: '1', label: '1 hour' }, { value: '4', label: '4 hours' }, { value: '12', label: '12 hours' }]} />
      <Txt v="small" c="sub">It always stops when the trip ends or you leave it. RoamR reads your location only while the app is open, so your place goes out of date when you lock the phone or switch apps.</Txt>
      {denied && <Txt v="small" c="alert" role="alert">Location is turned off for RoamR. {locationSettings ? 'Allow it in settings, then try again.' : 'Allow it in your browser’s site settings, then try again.'}</Txt>}
      {denied && locationSettings && <Button kind="tonal" label="Open settings" onPress={locationSettings} />}
      <Button label={c.yes} disabled={busy} onPress={go} />
      <Button kind="quiet" label="Not now" onPress={onClose} />
    </Sheet>
  );
}

/** Says what is being shared right now, with a way to stop it. */
export function SharingNow({ trip }: { trip: string }) {
  const theme = useTheme();
  const s = useLocation();
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 15000); return () => clearInterval(id); }, []);
  if (s.trip !== trip || !(s.crew || s.nearby)) return null;
  const one = (what: Share, until: string, who: string) => (
    <View key={what} style={styles.row}>
      <View style={styles.grow}>
        <Txt v="small" style={styles.bold}>{who}</Txt>
        <Txt v="caption" c="sub">Until {clock(until)}. {s.denied ? 'Location is off, so nothing is being sent.' : s.sentAt ? `Last sent ${clock(s.sentAt)}.` : 'Nothing sent yet.'}</Txt>
      </View>
      <Button small kind="tonal" label="Stop sharing" onPress={() => attempt(() => stopSharing(what))} />
    </View>
  );
  return (
    <View aria-live="polite" style={[styles.box, { borderColor: theme.border }]}>
      {s.crew && one('crew', s.crew, 'Your crew sees where you are')}
      {s.nearby && one('nearby', s.nearby, 'Around Me shows your area')}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  bold: { fontWeight: '700' },
  box: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
