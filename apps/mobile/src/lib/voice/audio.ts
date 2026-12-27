import { AudioSession, registerGlobals } from '@livekit/react-native';
import { Platform } from 'react-native';
import type { RemoteTrack } from 'livekit-client';
import { CallService } from '../../../modules/call-service';

registerGlobals();

export type Output = { id: string; label: string };
const names: Record<string, string> = { speaker: 'Speaker', earpiece: 'Phone', headset: 'Headset', bluetooth: 'Bluetooth', default: 'Phone or headset', force_speaker: 'Speaker' };

export { askForMic, openMicSettings, type MicAnswer } from './permission';

/** Takes over the phone's audio for a call. Called while the app is on screen, which Android requires. */
export async function openAudio() {
  await AudioSession.startAudioSession();
  try { CallService?.start(); } catch { /* The call still works with the app open. */ }
}
export async function closeAudio() {
  CallService?.stop();
  await AudioSession.stopAudioSession();
}
/** The phone plays call audio by itself. */
export const play = (_: RemoteTrack) => {};
export const unplay = (_: RemoteTrack) => {};

export const outputs = async (): Promise<Output[]> => (await AudioSession.getAudioOutputs()).map((id) => ({ id, label: names[id] ?? id }));
export const pickOutput = (id: string) => AudioSession.selectAudioOutput(id);
/** iPhones have their own list of speakers and headsets, which includes AirPlay. */
export const systemPicker = Platform.OS === 'ios' ? () => AudioSession.showAudioRoutePicker() : null;
