import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';
import { config } from './config';

const base = () => config.appUrl || (Platform.OS === 'web' ? location.origin : 'roamr://');
export const inviteLink = (token: string) => `${base().replace(/\/$/, '')}/join/${token}`.replace(/^roamr:\/join/, 'roamr://join');

/** Opens the phone's share sheet, or copies where there is none. Says which one happened. */
export async function shareInvite(token: string, title: string): Promise<'shared' | 'copied'> {
  const url = inviteLink(token);
  if (Platform.OS !== 'web') { await Share.share({ message: `Join “${title}” on RoamR: ${url}` }); return 'shared'; }
  await Clipboard.setStringAsync(url);
  return 'copied';
}
export const copyInvite = (token: string) => Clipboard.setStringAsync(inviteLink(token));
