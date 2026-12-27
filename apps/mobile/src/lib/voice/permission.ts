import { mediaDevices } from '@livekit/react-native-webrtc';
import { Linking } from 'react-native';

export type MicAnswer = 'granted' | 'denied' | 'none';

/** Opening the microphone is what makes the phone ask. It is closed again at once. */
export async function askForMic(): Promise<MicAnswer> {
  try {
    const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
    stream.getTracks().forEach((t) => t.stop());
    return 'granted';
  } catch {
    return 'denied';
  }
}
export const openMicSettings: (() => void) | null = () => Linking.openSettings();
