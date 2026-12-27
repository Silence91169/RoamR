import { Room, type RemoteTrack } from 'livekit-client';

export type Output = { id: string; label: string };
export type MicAnswer = 'granted' | 'denied' | 'none';

/** Opening the microphone is what makes the browser ask. It is closed again at once. */
export async function askForMic(): Promise<MicAnswer> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return 'granted';
  } catch (e) {
    return (e as Error).name === 'NotFoundError' ? 'none' : 'denied';
  }
}
/** A page cannot open the browser's settings. */
export const openMicSettings: (() => void) | null = null;

const playing = new Map<RemoteTrack, HTMLMediaElement>();
let sink = '';
export async function openAudio() {}
export async function closeAudio() {
  playing.forEach((el, track) => { track.detach(el); el.remove(); });
  playing.clear();
}
export function play(track: RemoteTrack) {
  const el = track.attach();
  el.style.display = 'none';
  document.body.appendChild(el);
  if (sink) (el as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }).setSinkId?.(sink).catch(() => {});
  playing.set(track, el);
}
export function unplay(track: RemoteTrack) {
  track.detach().forEach((el) => el.remove());
  playing.delete(track);
}
/** Safari and Firefox do not let a page choose; there the computer's own sound settings apply. */
export async function outputs(): Promise<Output[]> {
  if (!('setSinkId' in HTMLMediaElement.prototype)) return [];
  return (await Room.getLocalDevices('audiooutput', false)).filter((d) => d.label).map((d) => ({ id: d.deviceId, label: d.label }));
}
export async function pickOutput(id: string) {
  sink = id;
  await Promise.all([...playing.values()].map((el) => (el as HTMLAudioElement & { setSinkId: (id: string) => Promise<void> }).setSinkId(id)));
}
export const systemPicker: (() => void) | null = null;
