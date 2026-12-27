import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Overlays } from '@/components/Overlays';
import { useTheme } from '@/hooks/useTheme';
import { useApp } from '@/store/useApp';

export default function RootLayout() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const tick = useApp((s) => s.tick);
  useEffect(() => {
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [tick]);

  // On a computer the app sits in a phone-sized frame.
  const framed = width > 600;
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <View style={[styles.stage, framed && styles.desk]}>
          <View style={[styles.app, { backgroundColor: theme.bg }, framed && [styles.phone, { height: Math.min(860, height - 32) }]]}>
            <StatusBar style={theme.dark ? 'light' : 'dark'} />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
              <Stack.Screen name="index" options={{ animation: 'none' }} />
              <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
              <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
              <Stack.Screen name="sos" options={{ animation: 'fade', gestureEnabled: false }} />
            </Stack>
            <Overlays />
          </View>
        </View>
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
