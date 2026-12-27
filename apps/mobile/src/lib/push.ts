import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import { rpc } from './api';
import { beforeSignOut } from '@/store/session';

let token: string | null = null;
export const pushSupported = true;
export type PushState = 'on' | 'off' | 'denied' | 'unavailable';

// The app shows its own incoming call and badges while it is open.
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

async function register(): Promise<PushState> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!Device.isDevice || !projectId) return 'unavailable';
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: 'RoamR', importance: Notifications.AndroidImportance.HIGH });
  token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await rpc('save_push_token', { device_token: token, device_platform: Platform.OS });
  return 'on';
}
export async function pushState(): Promise<PushState> {
  const p = await Notifications.getPermissionsAsync();
  if (!p.granted) return p.canAskAgain ? 'off' : 'denied';
  return register().catch(() => 'unavailable' as const);
}
/** Only called from a button. */
export async function turnPushOn(): Promise<PushState> {
  const p = await Notifications.requestPermissionsAsync();
  return p.granted ? register().catch(() => 'unavailable' as const) : 'denied';
}

/** Opens what a tapped notification is about. The screen checks access again. */
export function followTaps() {
  const open = (r: Notifications.NotificationResponse | null) => {
    const link = r?.notification.request.content.data?.link;
    if (typeof link === 'string' && link.startsWith('/')) router.push(link as '/');
  };
  open(Notifications.getLastNotificationResponse());
  const sub = Notifications.addNotificationResponseReceivedListener(open);
  return () => sub.remove();
}
beforeSignOut(async () => { if (token) await rpc('remove_push_token', { device_token: token }).catch(() => {}); token = null; });
