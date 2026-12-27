import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Overlays } from '@/demo/components/Overlays';
import { brand } from '@/constants/colors';
import { useTheme } from '@/hooks/useTheme';
import { useApp } from '@/demo/store/useApp';

const night = { backgroundColor: brand.deepNight };

export default function RootLayout() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const tick = useApp((s) => s.tick);
  // Screens render straight away; the splash covers the moment before the fonts arrive.
  useFonts({
    'Overpass-Bold': require('../../../assets/fonts/Overpass-Bold.ttf'),
    'Overpass-ExtraBold': require('../../../assets/fonts/Overpass-ExtraBold.ttf'),
  });
  useEffect(() => {
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [tick]);

  // Navigators paint this behind every screen. Left at its default it flashes white between dark ones.
  const nav = useMemo(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: theme.bg, card: theme.surface, text: theme.text, border: theme.border, primary: theme.link } };
  }, [theme]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.colorScheme = theme.dark ? 'dark' : 'light';
  }, [theme]);

  // On a computer the app sits in a phone-sized frame.
  const framed = width > 600;
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider value={nav}>
          <View style={[styles.stage, framed && styles.desk]}>
            <View style={[styles.app, { backgroundColor: theme.bg }, framed && [styles.phone, { height: Math.min(860, height - 32) }]]}>
              <StatusBar style={theme.dark ? 'light' : 'dark'} />
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
                <Stack.Screen name="index" options={{ animation: 'none', contentStyle: night }} />
                <Stack.Screen name="onboarding" options={{ animation: 'fade', contentStyle: night }} />
                <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                <Stack.Screen name="map" options={{ contentStyle: night }} />
                <Stack.Screen name="sos" options={{ animation: 'fade', gestureEnabled: false, contentStyle: night }} />
              </Stack>
              <Overlays />
            </View>
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stage: { flex: 1 },
  desk: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#070D13' },
  app: { flex: 1, overflow: 'hidden' },
  phone: { flex: 0, flexGrow: 0, flexBasis: 'auto', width: 400, borderRadius: 40, borderWidth: 1, borderColor: '#2C3C50' },
});
