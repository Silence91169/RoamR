import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Overlay } from '@/parts/Overlay';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { ApiError, explain, rpc } from '@/lib/api';
import { drop, put, recall } from '@/lib/data';
import { localZone, zoneName } from '@/lib/format';
import { planRoute } from '@/lib/geo';
import { newId } from '@/lib/id';
import { announce } from '@/lib/live';
import { useOnline } from '@/lib/network';
import { useTrip } from '@/lib/queries';
import { formOf, removeDraft, saveTrip, versionOf, type TripForm } from '@/lib/trips';
import type { Place } from '@/lib/types';
import { confirm } from '@/parts/Confirm';
import { Choice, ModeChoice, Row } from '@/parts/Controls';
import { PlacePicker } from '@/parts/PlacePicker';
import { goBack, Header, IconButton, Note, Screen, Section, Status, TextAction } from '@/parts/Screen';
import { attempt, say } from '@/parts/Toast';
import { routeLine } from '@/parts/TripBits';
import { WhenField } from '@/parts/WhenField';

const start = (id: string): TripForm => ({
  id, title: '', visibility: 'invite_only', mode: 'moto', origin: null, destination: null, meetup: null, meetup_note: '', stops: [], departs_local: null, timezone: localZone(), plan_note: '', route: null,
});
type Working = { form: TripForm; version: number };

export function EditTripScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const key = `edit:${id ?? 'new'}`;
  const [fresh] = useState(newId);
  const trip = useTrip(id ?? fresh);
  // Edits that were never saved come back, even after the app was closed.
  const [left, setLeft] = useState<Working | null>();
  useEffect(() => { recall<Working>(key).then(setLeft); }, [key]);
  if (left === undefined || (id && !trip.data)) return <Screen header={<Header back title={id ? 'Edit trip' : 'Plan a trip'} />}>{id && <Status of={trip} />}</Screen>;
  if (!id) return <Editor keep={key} first={left ?? { form: start(fresh), version: 0 }} status="draft" isNew restored={!!left} />;
  return <Editor keep={key} first={left ?? { form: formOf(trip.data!), version: trip.data!.version }} status={trip.data!.status} restored={!!left} />;
}

type Picking = 'origin' | 'destination' | 'meetup' | 'stop' | null;

function Editor({ keep: key, first, status, isNew, restored }: { keep: string; first: Working; status: string; isNew?: boolean; restored?: boolean }) {
  const theme = useTheme();
  const online = useOnline((s) => s.online);
  const [form, setForm] = useState(first.form);
  const latest = useRef(form);
  latest.current = form;
  const [version, setVersion] = useState(first.version);
  const [picking, setPicking] = useState<Picking>(null);
  const [routing, setRouting] = useState<{ busy: boolean; problem?: string }>({ busy: false });
  const waiting = useRef(false);
  waiting.current = routing.busy;
  const [problem, setProblem] = useState<string>();
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const touched = useRef(!!restored);
  const edit = (more: Partial<TripForm>) => { touched.current = true; setProblem(undefined); setForm((f) => ({ ...f, ...more })); };
  useEffect(() => {
    if (!touched.current) return;
    const t = setTimeout(() => put(key, { form, version }), 400);
    return () => clearTimeout(t);
  }, [form, version, key]);

  // The route follows the places. Its time and distance only ever come from the routing service.
  const places = [form.origin, ...form.stops, form.destination];
  const wanted = form.origin && form.destination && form.mode !== 'transit' ? JSON.stringify([form.mode, places.map((p) => [p!.lat, p!.lng])]) : '';
  const planned = useRef(form.route ? wanted : '');
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (wanted === planned.current) return;
    planned.current = '';
    setForm((f) => ({ ...f, route: null }));
    if (!wanted) { setRouting({ busy: false }); return; }
    let live = true;
    setRouting({ busy: true });
    const t = setTimeout(async () => {
      try {
        const [mode, points] = JSON.parse(wanted) as [TripForm['mode'], [number, number][]];
        const route = await planRoute(points.map(([lat, lng]) => ({ lat, lng })), mode);
        if (!live) return;
        planned.current = wanted;
        setForm((f) => ({ ...f, route }));
        setRouting({ busy: false });
      } catch (e) {
        if (live) setRouting({ busy: false, problem: e instanceof ApiError && e.code === 'maps_not_configured' ? 'Distance and time are not available on this server yet. You can still save the trip.' : `${explain(e)} You can still save the trip without a distance or time.` });
      }
    }, 500);
    return () => { live = false; clearTimeout(t); };
  }, [wanted, again, online]);

  const move = (i: number, by: number) => { const stops = [...form.stops]; [stops[i], stops[i + by]] = [stops[i + by], stops[i]]; edit({ stops }); };
  const picked = (p: Place) => {
    if (picking === 'stop') edit({ stops: [...form.stops, { ...p, id: newId() }] });
    else if (picking) edit({ [picking]: p });
    setPicking(null);
  };

  const missing = !form.title.trim() ? 'title_required' : !form.origin ? 'origin_required' : !form.destination ? 'destination_required'
    : !form.origin.area || !form.destination.area ? 'area_required' : !form.departs_local ? 'time_required' : null;
  const draft = status === 'draft';

  const save = async (publish: boolean, at = version) => {
    if ((publish || !draft) && missing) { setProblem(explain(new ApiError(missing))); return; }
    setBusy(true);
    setProblem(undefined);
    try {
      // Someone can save faster than a changed route comes back. Give it a moment, so the trip keeps its distance.
      for (let i = 0; waiting.current && i < 80; i++) await new Promise((done) => setTimeout(done, 100));
      const how = await saveTrip(latest.current, at);
      if (how === 'saved' && publish) {
        // The save went through, so a second try must start from the new version.
        setVersion(await versionOf(form.id));
        await rpc('publish_trip', { trip: form.id });
        announce('trip', form.id);
      }
      touched.current = false;
      drop(key);
      say(how === 'waiting' ? (publish ? 'Saved on this device. Publish it when you are online.' : 'Saved on this device. It will sync when you are online.') : publish ? 'Trip published.' : draft ? 'Draft saved.' : 'Changes saved.');
      if (isNew || publish) router.replace(`/trip/${form.id}`); else goBack(`/trip/${form.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'conflict') setConflict(true);
      else setProblem(explain(e));
      put(key, { form: latest.current, version: at });
    } finally { setBusy(false); }
  };

  const leave = () => {
    if (!touched.current) return goBack();
    confirm({
      title: 'Leave without saving?', body: 'Your edits stay on this device only if you save them.', yes: 'Discard edits',
      run: () => { drop(key); goBack(); },
    });
  };
  const slot = (what: 'origin' | 'destination' | 'meetup', empty: string) => (
    <Row
      icon={what === 'destination' ? 'flag' : 'pin'}
      title={form[what]?.label ?? empty}
      sub={form[what]?.area || undefined}
      onPress={() => setPicking(what)}
      right={form[what] && what === 'meetup' ? <IconButton icon="close" label="Remove meeting point" onPress={() => edit({ meetup: null })} /> : undefined}
    />
  );

  if (picking) {
    const titles = { origin: 'Where does it start?', destination: 'Where are you going?', meetup: 'Where do you meet?', stop: 'Add a stop' };
    return <PlacePicker title={titles[picking]} byPin={picking === 'meetup'} near={form.origin ?? form.destination} value={picking === 'stop' ? null : form[picking]} onClose={() => setPicking(null)} onDone={picked} />;
  }
  return (
    <View style={styles.page}>
      <Screen
        header={<Header title={isNew ? 'Plan a trip' : 'Edit trip'} right={<TextAction label="Close" onPress={leave} />} />}
        footer={
          <>
            {problem && <Note tone="alert">{problem}</Note>}
            <View style={styles.actions}>
              {draft && <Button kind="tonal" label="Save draft" short="Save" disabled={busy} onPress={() => save(false)} style={styles.page} />}
              <Button label={draft ? 'Publish trip' : 'Save changes'} short={draft ? 'Publish' : undefined} disabled={busy} onPress={() => save(draft)} style={styles.page} />
            </View>
          </>
        }
      >
        {restored && <Note action={isNew ? 'Start a new trip instead' : 'Go back to the saved trip'} onPress={() => { touched.current = false; drop(key); router.replace(isNew ? '/home' : `/trip/${form.id}`); }}>{isNew ? 'This is a trip you had not saved.' : 'These are edits you had not saved.'}</Note>}
        <Field label="Trip name" value={form.title} onChangeText={(title) => edit({ title })} maxLength={60} placeholder="Lonavala before breakfast" />

        <Section title="Route">
          <ModeChoice value={form.mode} onChange={(mode) => edit({ mode })} />
          <View>
            {slot('origin', 'Choose the start')}
            {form.stops.map((s, i) => (
              <Row
                key={s.id}
                left={<View style={[styles.number, { borderColor: theme.sub }]}><Txt v="caption" style={styles.bold}>{i + 1}</Txt></View>}
                title={s.label}
                right={
                  <View style={styles.tools}>
                    <IconButton icon="up" label={`Move ${s.label} earlier`} disabled={i === 0} onPress={() => move(i, -1)} />
                    <IconButton icon="down" label={`Move ${s.label} later`} disabled={i === form.stops.length - 1} onPress={() => move(i, 1)} />
                    <IconButton icon="close" label={`Remove ${s.label}`} onPress={() => edit({ stops: form.stops.filter((x) => x.id !== s.id) })} />
                  </View>
                }
              />
            ))}
            {slot('destination', 'Choose the destination')}
          </View>
          {form.stops.length < 20 && <Button small kind="tonal" icon="plus" label="Add a stop" onPress={() => setPicking('stop')} style={styles.left} />}
          <View aria-live="polite">
            {routing.busy ? <Txt v="small" c="sub">Working out the route</Txt>
              : routing.problem ? <Note action="Try again" onPress={() => setAgain((n) => n + 1)}>{routing.problem}</Note>
                : <Txt v="strong">{routeLine(form)}</Txt>}
            {form.route && <Txt v="caption" c="sub">Estimated by openrouteservice, without live traffic.</Txt>}
          </View>
        </Section>

        <Section title="When you leave">
          <WhenField value={form.departs_local} onChange={(departs_local) => edit({ departs_local })} />
          <Txt v="small" c="sub">{zoneName(form.timezone ?? localZone())} time. Everyone sees this time as written.</Txt>
        </Section>

        <Section title="Meeting point">
          {slot('meetup', 'Choose the exact spot (optional)')}
          <Field label="Note for your crew" value={form.meetup_note} onChangeText={(meetup_note) => edit({ meetup_note })} maxLength={200} placeholder="By the petrol pump, full tank please" />
          <Txt v="small" c="sub">Only people on the trip can see the meeting point.</Txt>
        </Section>

        <Section title="Who can join">
          <Choice
            label="Who can join"
            value={form.visibility}
            onChange={(visibility) => edit({ visibility })}
            options={[
              { value: 'invite_only', label: 'Invite only', sub: 'People join with a link you send. The trip never shows up in Find.' },
              { value: 'discoverable', label: 'Anyone can ask', sub: 'Travelers can find it and ask to join. They see the towns and the date, and you approve each person.' },
            ]}
          />
        </Section>

        <Field label="Plan, pinned in the crew chat" value={form.plan_note} onChangeText={(plan_note) => edit({ plan_note })} maxLength={500} multiline placeholder="Tea at Khopoli, then straight up the ghat" />
        {draft && !isNew && (
          <Button kind="quiet" label="Delete draft" onPress={() => confirm({ title: 'Delete this draft?', body: 'It will be removed from all your devices.', yes: 'Delete draft', run: () => attempt(async () => { await removeDraft(form.id); drop(key); router.replace('/home'); }, 'Draft deleted.') })} />
        )}
      </Screen>
      <Overlay open={conflict} title="This trip changed on another device" onClose={() => setConflict(false)}>
        <Txt c="sub">Your edits are still here. Choose which version to keep.</Txt>
        <Button label="Keep my edits" onPress={() => { setConflict(false); attempt(async () => { const v = await versionOf(form.id); setVersion(v); await save(false, v); }); }} />
        <Button kind="tonal" label="Use the newer version" onPress={() => { drop(key); announce('trip', form.id); router.replace(`/trip/${form.id}`); }} />
      </Overlay>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  actions: { flexDirection: 'row', gap: 10 },
  tools: { flexDirection: 'row', marginRight: -10 },
  number: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  left: { alignSelf: 'flex-start' },
  bold: { fontWeight: '700' },
});
