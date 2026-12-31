import * as WebBrowser from 'expo-web-browser';
import * as ExpoLinking from 'expo-linking';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { GoogleMark } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { useTheme } from '@/hooks/useTheme';
import { config, configured } from '@/lib/config';
import { supabase } from '@/lib/supabase';
import { Header, Note, Screen, TextAction } from '@/parts/Screen';
import { useSession } from '@/store/session';

const words = (e: { message: string; code?: string; status?: number; name?: string }) =>
  e.name === 'AuthRetryableFetchError' ? 'RoamR could not be reached. Check your connection and try again.'
    : e.code === 'otp_expired' ? 'That code is wrong or has expired. Check the newest email, or send a new code.'
      : e.status === 429 ? 'Too many tries. Wait a minute, then try again.'
        : e.code === 'email_address_invalid' || e.code === 'validation_failed' ? 'That email address does not look right.'
          : 'Sign-in did not work. Try again in a moment.';

export function SignInScreen() {
  const theme = useTheme();
  const invited = useSession((s) => !!s.next?.startsWith('/join/'));
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const run = async (work: () => PromiseLike<{ error: Parameters<typeof words>[0] | null }>) => {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setProblem(undefined);
    try {
      const { error } = await work();
      if (error) setProblem(words(error));
      return !error;
    } catch {
      setProblem('Sign-in did not finish. Check your connection and try again.');
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  const address = email.trim();
  const sendCode = async () => {
    if (!/^\S+@\S+\.\S+$/.test(address)) { setProblem('Enter the email address you want to sign in with.'); return; }
    if (await run(() => supabase.auth.signInWithOtp({ email: address }))) { setSent(true); setCode(''); setWait(60); }
  };
  // The app moves on by itself once the account is ready.
  const check = (token: string) => run(() => supabase.auth.verifyOtp({ email: address, token, type: 'email' }));
  const type = (v: string) => { const digits = v.replace(/\D/g, '').slice(0, 6); setCode(digits); if (digits.length === 6 && !busy) check(digits); };
  const google = () => run(async () => {
    const web = Platform.OS === 'web';
    const redirectTo = web ? `${location.origin}/` : ExpoLinking.createURL('/');
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: !web } });
    if (error || web || !data.url) return { error };
    const back = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    const ticket = back.type === 'success' ? new URL(back.url).searchParams.get('code') : null;
    return ticket ? supabase.auth.exchangeCodeForSession(ticket) : { error: null };
  });

  return (
    <Screen header={<Header back="/welcome" title={sent ? 'Enter your code' : 'Sign in'} />}>
      {!configured && <Note tone="alert">This build has no server address, so nobody can sign in. See Docs/release/setup.md.</Note>}
      {invited && !sent && <Note icon="link">Sign in to open your invite. It will be waiting for you.</Note>}
      {sent ? (
        <View style={styles.stack}>
          <Txt c="sub">We sent six digits to {address}. The code works for 10 minutes.</Txt>
          <Field label="Code from the email" value={code} onChangeText={type} keyboardType="number-pad" inputMode="numeric" autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus />
          {problem && <Note tone="alert">{problem}</Note>}
          <Button label={busy ? 'Checking' : 'Sign in'} disabled={busy || code.length < 6} onPress={() => check(code)} />
          <View style={styles.row}>
            <TextAction label="Use another email" onPress={() => { setSent(false); setProblem(undefined); }} />
            <TextAction label={wait ? `Send again in ${wait} s` : 'Send a new code'} disabled={!!wait || busy} onPress={sendCode} />
          </View>
        </View>
      ) : (
        <View style={styles.stack}>
          <Txt c="sub">We email you a code, so there is no password to remember. If you are new, this creates your account.</Txt>
          <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" inputMode="email" autoComplete="email" textContentType="emailAddress" autoCapitalize="none" autoCorrect={false} onSubmitEditing={sendCode} returnKeyType="send" />
          {problem && <Note tone="alert">{problem}</Note>}
          <Button label={busy ? 'Sending' : 'Email me a code'} disabled={busy || !configured} onPress={sendCode} />
          {config.googleSignIn && (
            <Press onPress={google} disabled={busy} style={[styles.google, { borderColor: theme.border }]}><GoogleMark /><Txt v="strong" c="#0F1923">Continue with Google</Txt></Press>
          )}
          <View style={styles.row}>
            <TextAction label="Privacy" onPress={() => Linking.openURL(config.privacyUrl)} />
            <TextAction label="Try the demo" onPress={() => Linking.openURL(config.demoUrl)} />
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  google: { height: 54, borderRadius: 100, borderWidth: 1.5, backgroundColor: '#fff', flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
});
