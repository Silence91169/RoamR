import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar } from '@/demo/components/Avatar';
import { Button } from '@/components/Button';
import { useDistance } from '@/demo/components/Cards';
import { DemoTag } from '@/demo/components/Demo';
import { PersonDot } from '@/demo/components/Dots';
import { Header } from '@/demo/components/Header';
import { Icon } from '@/components/Icon';
import { MiniMap } from '@/demo/components/MiniMap';
import { Press } from '@/components/Press';
import { Roamy } from '@/components/Roamy';
import { Sheet } from '@/components/Sheet';
import { Txt } from '@/components/Txt';
import { brand, fill } from '@/constants/colors';
import { person, positionOf } from '@/demo/data/people';
import { useTheme } from '@/hooks/useTheme';
import { formatDuration, getRoute, type RouteKey } from '@/demo/lib/geo';
import { useApp, type Message } from '@/demo/store/useApp';

export function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const group = useApp((s) => s.groups.find((g) => g.id === id));
  const messages = useApp((s) => s.messages[id]) ?? [];
  const typing = useApp((s) => s.typing[id]);
  const send = useApp((s) => s.send);
  const routes = useApp((s) => s.routes);
  const [text, setText] = useState('');
  const [sharing, setSharing] = useState(false);
  const { width } = useWindowDimensions();
  // As many faces as fit beside the label.
  const fits = Math.floor((Math.min(width, 400) - 142) / 46) - 1;
  const online = group?.live ? group.members.filter((m) => !person(m).offline).length : 0;
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const opened = useRef(messages.length);

  useEffect(() => {
    const timer = setTimeout(() => list.current?.scrollToEnd({ animated: messages.length > opened.current }), 50);
    return () => clearTimeout(timer);
  }, [messages.length, typing]);

  if (!group) {
    return (
      <View style={[styles.page, styles.missing, { backgroundColor: theme.bg }]}>
        <Roamy mood="sad" />
        <Txt v="heading">This group is not here</Txt>
        <Txt c="sub" style={styles.centered}>Groups you create in the demo are cleared when the page reloads.</Txt>
        <Button label="See your groups" onPress={() => router.replace('/groups')} />
      </View>
    );
  }

  const submit = () => {
    if (!text.trim()) return;
    send(id, { kind: 'text', from: 'me', text: text.trim() });
    setText('');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.page, { backgroundColor: theme.bg }]}>
      <Header
        back
        title={group.name}
        sub={online ? `${group.members.length + 1} members, ${online + 1} moving` : `${group.members.length + 1} ${group.members.length ? 'members' : 'member'}`}
        right={<Button small kind="tonal" icon="map" label="Map" onPress={() => router.push(`/map?group=${id}`)} />}
      />
      <View style={[styles.members, { borderColor: theme.border }]}>
        <Avatar name="Raj" size={40} status="online" />
        {group.members.slice(0, fits).map((m) => <Avatar key={m} name={person(m).name} size={40} status={person(m).offline ? 'offline' : 'online'} />)}
        {group.members.length > fits && <Txt v="small" c="sub" style={styles.bold}>+{group.members.length - fits}</Txt>}
        <View style={styles.grow} />
        <DemoTag label="Scripted" />
      </View>

      <ScrollView ref={list} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {messages.map((m, i) => (
          <Bubble key={m.id} m={m} prev={messages[i - 1]} fresh={i >= opened.current} />
        ))}
        {typing && <Txt v="caption" c="sub" style={styles.typing}>{person(typing).name} is typing...</Txt>}
      </ScrollView>

      <View style={[styles.inputBar, { backgroundColor: theme.surface, borderColor: theme.border, paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Press onPress={() => send(id, { kind: 'location', from: 'me', until: 900 })} accessibilityLabel="Share live location" style={styles.tool}>
          <Icon name="pin" color={theme.link} />
        </Press>
        <Press onPress={() => setSharing(true)} accessibilityLabel="Share a route" style={styles.tool}>
          <Icon name="route" color={theme.link} />
        </Press>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          submitBehavior="submit"
          returnKeyType="send"
          placeholder="Message"
          accessibilityLabel="Message"
          placeholderTextColor={theme.sub}
          style={[styles.input, { backgroundColor: theme.raised, color: theme.text }]}
        />
        <Press onPress={submit} accessibilityLabel="Send" style={[styles.send, { backgroundColor: text.trim() ? brand.roamrBlue : theme.raised }]}>
          <Icon name="send" color={text.trim() ? brand.deepNight : theme.sub} size={20} weight={2.2} />
        </Press>
      </View>

      <Sheet open={sharing} title="Share a route" onClose={() => setSharing(false)}>
        {routes.filter((r) => r.tab === 'mine').map((r) => (
          <View key={r.id} style={styles.share}>
            <View style={styles.grow}>
              <Txt v="strong">{r.name}</Txt>
              <Txt v="caption" c="sub">{getRoute(r.route).km} km, about {formatDuration(getRoute(r.route).min)}</Txt>
            </View>
            <Button small kind="tonal" label="Share" onPress={() => { send(id, { kind: 'route', from: 'me', route: r.route }); setSharing(false); }} />
          </View>
        ))}
      </Sheet>
    </KeyboardAvoidingView>
  );
}

function Bubble({ m, prev, fresh }: { m: Message; prev?: Message; fresh: boolean }) {
  const theme = useTheme();
  const mine = m.from === 'me';
  const cluster = prev && prev.from === m.from && prev.kind !== 'system' && prev.kind !== 'sos';
  if (m.kind === 'system') return <Txt v="caption" c="sub" style={styles.system}>{m.text}</Txt>;
  return (
    <Animated.View entering={fresh ? FadeInDown.duration(180).reduceMotion(ReduceMotion.System) : undefined} style={[styles.message, { marginTop: cluster ? 4 : 18 }]}>
      {!mine && m.kind !== 'sos' && <View style={styles.face}>{!cluster && <Avatar name={person(m.from).name} size={34} />}</View>}
      <View style={styles.grow}>
      {!cluster && m.kind !== 'sos' && (
        <Txt v="caption" c="sub" style={[styles.who, mine && styles.right]}>{mine ? m.at : `${person(m.from).name}, ${m.at}`}</Txt>
      )}
      {m.kind === 'text' && (
        <View style={[styles.bubble, mine ? styles.mine : { backgroundColor: theme.dark ? theme.raised : theme.surface, borderTopLeftRadius: 6 }]}>
          <Txt c={mine ? brand.deepNight : 'text'} style={[styles.text, mine && styles.mineText]}>{m.text}</Txt>
        </View>
      )}
      {m.kind === 'location' && <LocationCard m={m} />}
      {m.kind === 'route' && <RouteShare route={m.route} mine={mine} />}
      {m.kind === 'sos' && <SosCard m={m} />}
      </View>
    </Animated.View>
  );
}

function LocationCard({ m }: { m: Message & { kind: 'location' } }) {
  const theme = useTheme();
  const who = person(m.from);
  const left = useApp((s) => Math.max(0, Math.ceil((m.until - s.t) / 60)));
  const t = useApp((s) => Math.floor(s.t / 3) * 3);
  const p = positionOf(who, Math.min(t, m.until));
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, boxShadow: theme.shadow }, m.from === 'me' && styles.right]}>
      <MiniMap camera={{ cx: p.x, cy: p.y, k: 0.12 }} route={who.route} style={styles.cardMap} dots={[{ key: 'd', point: p, node: <PersonDot who={who} crew={m.from !== 'me'} /> }]} />
      <View style={styles.cardBody}>
        <Txt v="small" c={left ? 'link' : 'sub'} style={styles.bold}>{left ? `Live location, ${left} min left` : 'Last shared location'}</Txt>
        <Button small kind="tonal" icon="pin" label="View on map" onPress={() => router.push(m.from === 'me' ? '/map' : `/map?who=${m.from}`)} />
      </View>
    </View>
  );
}

function RouteShare({ route, mine }: { route: RouteKey; mine: boolean }) {
  const theme = useTheme();
  const { km, min } = getRoute(route);
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, boxShadow: theme.shadow }, mine && styles.right]}>
      <MiniMap route={route} style={styles.cardMap} />
      <View style={styles.cardBody}>
        <View>
          <Txt v="strong">{route.replace('-', ' to ')}</Txt>
          <Txt v="caption" c="sub">{km} km, about {formatDuration(min)}</Txt>
        </View>
        <Button small kind="tonal" icon="pin" label="View on map" onPress={() => router.push(`/map?route=${route}`)} />
      </View>
    </View>
  );
}

function SosCard({ m }: { m: Message & { kind: 'sos' } }) {
  const who = person(m.from);
  const away = useDistance(who);
  return (
    <View style={[styles.sos, m.resolved && { backgroundColor: '#15795A' }]}>
      <View style={styles.sosRow}>
        <Icon name={m.resolved ? 'check' : 'shield'} color="#fff" size={28} />
        <View style={styles.grow}>
          <Txt v="strong" c="#fff">{m.resolved ? `${who.name} is safe` : `${who.name} sent an SOS alert`}</Txt>
          <Txt v="small" c="#fff">{away} away, {m.at}. Simulated alert.</Txt>
        </View>
      </View>
      {!m.resolved && (
        <Press onPress={() => router.push(`/map?who=${m.from}&sos=1`)} style={styles.sosButton}>
          <Txt v="strong" c={brand.deepNight}>View location</Txt>
        </Press>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  grow: { flex: 1 },
  bold: { fontWeight: '700' },
  message: { flexDirection: 'row' },
  face: { width: 42 },
  missing: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  centered: { textAlign: 'center' },
  members: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1 },
  list: { paddingHorizontal: 14, paddingTop: 4, paddingBottom: 20 },
  system: { textAlign: 'center', marginTop: 16 },
  who: { marginBottom: 4, marginHorizontal: 6 },
  right: { alignSelf: 'flex-end' },
  bubble: { alignSelf: 'flex-start', maxWidth: '88%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: brand.roamrBlue, borderTopRightRadius: 6 },
  text: { lineHeight: 22 },
  mineText: { fontWeight: '500' },
  card: { width: '100%', maxWidth: 290, borderRadius: 18, overflow: 'hidden', alignSelf: 'flex-start' },
  cardMap: { height: 140 },
  cardBody: { padding: 14, gap: 12 },
  sosButton: { height: 46, borderRadius: 100, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  sos: { backgroundColor: fill.sos, borderRadius: 18, padding: 16, gap: 14 },
  sosRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  typing: { marginTop: 14, marginLeft: 48 },
  inputBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingTop: 10, borderTopWidth: 1 },
  tool: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, height: 48, borderRadius: 24, paddingHorizontal: 18, fontSize: 16 },
  send: { width: 48, height: 48, borderRadius: 24, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  share: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
});
