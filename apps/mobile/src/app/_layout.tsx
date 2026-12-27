import { useFonts } from 'expo-font';
import { router, Stack, usePathname, useSegments } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import '@/lib/network';
import { followTaps, pushState } from '@/lib/push';
import { readShares } from '@/lib/location';
import { CallBar, Incoming } from '@/parts/CallLayer';
import { Confirm } from '@/parts/Confirm';
import { Toast } from '@/parts/Toast';
import { ProfileEditScreen } from '@/screens/ProfileEditScreen';
import { setNext, startSession, takeNext, useSession } from '@/store/session';

/** Pages that work without an account. */
const open = ['welcome', 'sign-in', 'join', 'index', '+not-found'];
startSession();

export default function RootLayout() {
  const theme = useTheme();
  const { state, profile } = useSession();
  const first = (useSegments()[0] ?? 'index') as string;
  const path = usePathname();
  useFonts({
    'Overpass-Bold': require('../../assets/fonts/Overpass-Bold.ttf'),
    'Overpass-ExtraBold': require('../../assets/fonts/Overpass-ExtraBold.ttf'),
  });
  const nav = useMemo(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: theme.bg, card: theme.surface, text: theme.text, border: theme.border, primary: theme.link } };
  }, [theme]);
  useEffect(() => { if (Platform.OS === 'web') document.documentElement.style.colorScheme = theme.dark ? 'dark' : 'light'; }, [theme]);

  const named = !!profile?.display_name;
  const isOpen = open.includes(first);
  useEffect(() => {
    // A link opened while signed out waits until there is an account to open it with.
    if (state === 'out' && !isOpen) { setNext(path === '/home' ? null : path).then(() => router.replace('/welcome')); }
    if (state === 'in' && named && (first === 'welcome' || first === 'sign-in' || first === 'index')) router.replace((takeNext() ?? '/home') as '/');
  }, [state, named, isOpen, first, path]);
  useEffect(() => {
    if (state !== 'in' || !named) return;
    readShares();
    // Refreshes this phone's address if notifications are already allowed. Never asks.
    pushState();
    return followTaps();
  }, [state, named]);

  const waiting = state === 'loading' || (state === 'in' && !profile) || (state === 'out' && !isOpen);
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider value={nav}>
          <StatusBar style={theme.dark ? 'light' : 'dark'} />
          <View style={[styles.stage, { backgroundColor: theme.dark ? '#0A121A' : '#DCE8F1' }]}>
            <View style={[styles.app, { backgroundColor: waiting ? brand.deepNight : theme.bg }]}>
              {state === 'in' && profile && !named && first !== 'join' ? <ProfileEditScreen first /> : !waiting && (
                <>
                  <CallBar />
                  <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
                    <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                    <Stack.Screen name="call/index" options={{ animation: 'slide_from_bottom' }} />
                    <Stack.Screen name="practice-sos" options={{ animation: 'fade' }} />
                  </Stack>
                  {state === 'in' && <Incoming />}
                </>
              )}
              <Confirm />
              <Toast />
            </View>
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stage: { flex: 1, alignItems: 'center' },
  // Lines stay short enough to read on a wide window.
  app: { flex: 1, width: '100%', maxWidth: 640, overflow: 'hidden' },
});
