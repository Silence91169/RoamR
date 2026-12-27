import { useState } from 'react';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Txt } from '@/components/Txt';
import { rpc } from '@/lib/api';
import type { Mode } from '@/lib/types';
import { ModeChecks } from '@/parts/Controls';
import { goBack, Header, Screen, Section } from '@/parts/Screen';
import { attempt } from '@/parts/Toast';
import { loadProfile, useSession } from '@/store/session';

/** Also the first screen of a new account, when `first` is set. */
export function ProfileEditScreen({ first }: { first?: boolean }) {
  const profile = useSession((s) => s.profile);
  const [name, setName] = useState(profile?.display_name ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [area, setArea] = useState(profile?.home_area ?? '');
  const [modes, setModes] = useState<Mode[]>(profile?.modes ?? []);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const ok = await attempt(async () => { await rpc('save_profile', { name, about: bio, area, travel_modes: modes }); await loadProfile(); }, first ? undefined : 'Profile saved.');
    setBusy(false);
    if (ok && !first) goBack('/you');
  };
  return (
    <Screen header={<Header back={!first} title={first ? 'Your profile' : 'Edit profile'} />} footer={<Button label={first ? 'Continue' : 'Save profile'} disabled={busy || !name.trim()} onPress={save} />}>
      <Field label={first ? 'What should people call you?' : 'Name'} value={name} onChangeText={setName} maxLength={40} autoComplete="given-name" autoFocus={first} />
      {!first && <Field label="About you" value={bio} onChangeText={setBio} maxLength={200} multiline />}
      {!first && <Field label="Home area" value={area} onChangeText={setArea} maxLength={60} placeholder="Mumbai" />}
      <Section title="How you travel"><ModeChecks value={modes} onChange={setModes} /></Section>
      <Txt v="small" c="sub">{first ? 'You can change this later, and add more about yourself.' : 'People on your trips, people you connect with, and people who ask to join you can see your profile.'}</Txt>
    </Screen>
  );
}
