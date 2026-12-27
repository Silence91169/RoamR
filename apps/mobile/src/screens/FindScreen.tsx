import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Field } from '@/components/Field';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { rpc } from '@/lib/api';
import { useData } from '@/lib/data';
import { dateOnly, modes } from '@/lib/format';
import type { Mode, TripCard } from '@/lib/types';
import { Choice } from '@/parts/Controls';
import { Empty, Header, Saved, Screen, Status } from '@/parts/Screen';

const iso = (days: number) => { const d = new Date(Date.now() + days * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const spans = { any: null, week: 7, month: 30, quarter: 90 } as const;
type Span = keyof typeof spans;

export function FindScreen() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [span, setSpan] = useState<Span>('any');
  const [mode, setMode] = useState<Mode | 'all'>('all');
  const [ask, setAsk] = useState({ from: '', to: '' });
  useEffect(() => { const t = setTimeout(() => setAsk({ from: from.trim(), to: to.trim() }), 400); return () => clearTimeout(t); }, [from, to]);
  const days = spans[span];
  const key = JSON.stringify([ask, span, mode]);
  const plain = !ask.from && !ask.to && span === 'any' && mode === 'all';
  const found = useData<TripCard[]>(`find:${key}`, () => rpc('find_trips', {
    from_area: ask.from, to_area: ask.to, from_date: iso(0), to_date: days ? iso(days) : null, travel_mode: mode === 'all' ? null : mode,
  }), { volatile: !plain });
  return (
    <Screen header={<Header title="Find a trip" />} onRefresh={found.refresh}>
      <View style={styles.filters}>
        <View style={styles.pair}>
          <View style={styles.grow}><Field label="From" value={from} onChangeText={setFrom} placeholder="Any town" autoCorrect={false} /></View>
          <View style={styles.grow}><Field label="To" value={to} onChangeText={setTo} placeholder="Any town" autoCorrect={false} /></View>
        </View>
        <Choice label="When" value={span} onChange={setSpan} options={[{ value: 'any', label: 'Any date' }, { value: 'week', label: 'Next 7 days' }, { value: 'month', label: 'Next 30 days' }, { value: 'quarter', label: 'Next 3 months' }]} />
        <Choice label="How they travel" value={mode} onChange={setMode} options={[{ value: 'all', label: 'Any way' }, ...Object.entries(modes).map(([value, m]) => ({ value: value as Mode, label: m.label, icon: value as Mode }))]} />
      </View>
      <View aria-live="polite">
        <Saved of={found} />
        <Status of={found} empty={plain
          ? <Empty title="No open trips right now" body="Be the first: plan a trip and let travelers ask to join." action="Plan a trip" onPress={() => router.push('/trip/new')} />
          : <Empty title="No trips match" body="Try a bigger town, other dates or any way of traveling." action="Clear filters" onPress={() => { setFrom(''); setTo(''); setSpan('any'); setMode('all'); }} />} />
        {found.data?.map((c) => <FoundTrip key={c.id} card={c} onPress={() => router.push(`/found/${c.id}`)} />)}
      </View>
    </Screen>
  );
}

export function FoundTrip({ card: c, onPress }: { card: TripCard; onPress?: () => void }) {
  const theme = useTheme();
  const inside = (
    <>
      <View style={styles.grow}>
        <Txt v="heading" numberOfLines={2}>{c.from} to {c.to}</Txt>
        <Txt v="small">{dateOnly(c.date)}{c.distance_km ? `, ${c.distance_km} km` : ''}{c.stops ? `, ${c.stops} ${c.stops === 1 ? 'stop' : 'stops'}` : ''}</Txt>
        <Txt v="small" c="sub" numberOfLines={2}>{c.title}, with {c.organizer_name}. {c.going} going.</Txt>
        {c.my_state === 'requested' && <Txt v="small" c="link" style={styles.bold}>You asked to join</Txt>}
      </View>
      <Icon name={c.mode} size={26} color={theme.sub} />
    </>
  );
  const box = [styles.found, { borderColor: theme.border }];
  return onPress ? <Press onPress={onPress} scale={0.985} style={box}>{inside}</Press> : <View style={box}>{inside}</View>;
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  bold: { fontWeight: '600' },
  filters: { gap: 12 },
  pair: { flexDirection: 'row', gap: 10 },
  found: { flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: 1, paddingVertical: 14 },
});
