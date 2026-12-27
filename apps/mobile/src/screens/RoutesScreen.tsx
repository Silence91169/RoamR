import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { RouteRow } from '@/components/Cards';
import { Header } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { MiniMap } from '@/components/MiniMap';
import { Press } from '@/components/Press';
import { Roamy } from '@/components/Roamy';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { formatDuration, getRoute, type RouteKey } from '@/lib/geo';
import { useApp, type SavedRoute } from '@/store/useApp';

const tabs: { key: SavedRoute['tab']; label: string }[] = [
  { key: 'mine', label: 'My routes' },
  { key: 'shared', label: 'Shared with me' },
  { key: 'group', label: 'Group' },
];
const destinations: RouteKey[] = ['Mumbai-Lonavala', 'Mumbai-Pune', 'Mumbai-Karjat', 'Mumbai-Alibag', 'Mumbai-Matheran', 'Mumbai-Khandala', 'Mumbai-Pen'];

export function RoutesScreen() {
  const theme = useTheme();
  const routes = useApp((s) => s.routes);
  const [tab, setTab] = useState<SavedRoute['tab']>('mine');
  const [planning, setPlanning] = useState(false);
  const shown = routes.filter((r) => r.tab === tab);

  return (
    <View style={[styles.page, { backgroundColor: theme.bg }]}>
      <Header back title="Routes" />
      <View style={styles.cta}><Button label="Plan a route" onPress={() => setPlanning(true)} /></View>
      <View role="tablist" style={[styles.tabs, { borderColor: theme.border }]}>
        {tabs.map((t) => (
          <Press key={t.key} role="tab" aria-selected={tab === t.key} scale={1} onPress={() => setTab(t.key)} style={[styles.tab, tab === t.key && { borderBottomColor: theme.link }]}>
            <Txt v="small" c={tab === t.key ? 'text' : 'sub'} style={styles.bold}>{t.label}</Txt>
          </Press>
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {shown.map((r) => <RouteRow key={r.id} item={r} />)}
        {!shown.length && (
          <View style={styles.empty}>
            <Roamy size={130} />
            <Txt c="sub">No routes yet. Plan your first adventure.</Txt>
          </View>
        )}
      </ScrollView>
      <PlanSheet open={planning} onClose={() => setPlanning(false)} onSaved={() => setTab('mine')} />
    </View>
  );
}

function PlanSheet({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const theme = useTheme();
  const { groups, saveRoute } = useApp();
  const [route, setRoute] = useState<RouteKey>('Mumbai-Karjat');
  const [group, setGroup] = useState<string>();
  const { km, min } = getRoute(route);
  return (
    <Sheet
      open={open}
      title="Plan a route"
      onClose={onClose}
      footer={
        <Button
          label={group ? 'Save and share' : 'Save route'}
          onPress={() => {
            saveRoute(route, group);
            onClose();
            onSaved();
          }}
        />
      }
    >
      <View style={[styles.stops, { backgroundColor: theme.raised }]}>
        <View style={styles.stop}><View style={[styles.from, { borderColor: theme.live }]} /><Txt c="sub" style={styles.label}>From</Txt><Txt v="strong">Mumbai</Txt></View>
        <View style={styles.stop}><Icon name="pin" size={18} color={theme.live} /><Txt c="sub" style={styles.label}>To</Txt><Txt v="strong">{route.split('-')[1]}</Txt></View>
      </View>
      <View style={styles.chips}>
        {destinations.map((d) => <Chip key={d} label={d.split('-')[1]} on={d === route} onPress={() => setRoute(d)} />)}
      </View>
      <View>
        <MiniMap route={route} dark pad={26} style={styles.preview} />
        <Txt v="strong" style={styles.total}>{km} km, about {formatDuration(min)}</Txt>
        <Txt v="caption" c="sub">Real road distance. Time is without traffic.</Txt>
      </View>
      <View style={styles.shareBox}>
        <Txt v="small" c="sub">Share with a group (optional)</Txt>
        <View style={styles.chips}>
          {groups.filter((g) => !g.past).map((g) => <Chip key={g.id} label={g.name} on={g.id === group} onPress={() => setGroup(g.id === group ? undefined : g.id)} />)}
        </View>
      </View>
    </Sheet>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Press onPress={onPress} aria-pressed={on} style={[styles.chip, { borderColor: on ? theme.link : theme.border, backgroundColor: on ? 'rgba(29,190,252,0.14)' : 'transparent' }]}>
      <Txt v="small" c={on ? 'link' : 'text'} style={styles.bold}>{label}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  bold: { fontWeight: '600' },
  cta: { paddingHorizontal: 20, paddingTop: 4 },
  tabs: { flexDirection: 'row', paddingHorizontal: 20, gap: 22, borderBottomWidth: 1, marginTop: 10 },
  tab: { height: 46, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 48 },
  stops: { borderRadius: 12, padding: 14, gap: 12 },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  from: { width: 12, height: 12, borderRadius: 6, borderWidth: 3, marginHorizontal: 3 },
  label: { width: 44 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: 100, borderWidth: 1.5, paddingHorizontal: 16 },
  preview: { height: 170, borderRadius: 6, backgroundColor: brand.deepNight },
  total: { marginTop: 10 },
  shareBox: { gap: 8 },
});
