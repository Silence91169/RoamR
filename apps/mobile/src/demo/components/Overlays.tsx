import { router, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { brand, fill } from '@/constants/colors';
import { person } from '@/demo/data/people';
import { useApp } from '@/demo/store/useApp';
import { useDistance } from './Cards';
import { DemoSheet } from './Demo';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';

/** Messages that can appear over any screen: an incoming SOS, your own active SOS, and toasts. */
export function Overlays() {
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const { incoming, sos, toast, dismissIncoming, clearToast } = useApp();
  const away = useDistance(person('aman'));
  const mine = sos && path !== '/sos';
  const theirs = incoming === 'showing' && path !== '/sos';

  return (
    <View pointerEvents="box-none" style={styles.host}>
      <View pointerEvents="box-none" style={[styles.top, { paddingTop: insets.top + 8 }]}>
        {mine && (
          <Press onPress={() => router.push('/sos')} style={styles.banner}>
            <Icon name="shield" color="#fff" />
            <Txt v="strong" c="#fff" style={styles.grow}>Your demo SOS is active</Txt>
            <Txt v="strong" c="#fff" style={styles.view}>Open</Txt>
          </Press>
        )}
        {theirs && (
          <Animated.View entering={FadeInUp.duration(250)} exiting={FadeOut.duration(150)} style={styles.banner} role="alert">
            <Icon name="shield" color="#fff" size={26} />
            <Press
              style={styles.bannerMain}
              onPress={() => {
                dismissIncoming();
                router.push('/map?who=aman&sos=1');
              }}
            >
              <View style={styles.grow}>
                <Txt v="strong" c="#fff">SOS from Aman</Txt>
                <Txt v="small" c="#fff">{away} away. Simulated alert.</Txt>
              </View>
              <Txt v="strong" c="#fff" style={styles.view}>View</Txt>
            </Press>
            <Press onPress={dismissIncoming} accessibilityLabel="Dismiss" style={styles.dismiss}>
              <Icon name="close" color="#fff" size={18} />
            </Press>
          </Animated.View>
        )}
      {toast && (
        <Animated.View key={toast.id} entering={FadeInUp.duration(200)} exiting={FadeOut.duration(150)} style={styles.toast} role="status">
          <Txt v="small" c="#fff" style={styles.grow}>{toast.text}</Txt>
          {toast.action && (
            <Press
              hitSlop={14}
              onPress={() => {
                clearToast(toast.id);
                router.push(toast.action!.href as '/home');
              }}
            >
              <Txt v="small" c={brand.roamrBlue} style={styles.bold}>{toast.action.label}</Txt>
            </Press>
          )}
        </Animated.View>
      )}
      </View>
      <DemoSheet />
    </View>
  );
}

const styles = StyleSheet.create({
  host: { ...StyleSheet.absoluteFill, zIndex: 100 },
  top: { paddingHorizontal: 12, gap: 8 },
  grow: { flex: 1 },
  bold: { fontWeight: '600' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: fill.sos, borderRadius: 16, boxShadow: '0 6px 18px rgba(0,0,0,0.3)', paddingLeft: 16, paddingRight: 12, minHeight: 64 },
  bannerMain: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  view: { textDecorationLine: 'underline' },
  dismiss: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  toast: { flexDirection: 'row', gap: 12, backgroundColor: '#2C3F54', borderRadius: 14, boxShadow: '0 6px 18px rgba(0,0,0,0.3)', paddingHorizontal: 16, paddingVertical: 14 },
});
