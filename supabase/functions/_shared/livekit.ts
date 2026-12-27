import { RoomServiceClient } from 'npm:livekit-server-sdk@2.21.0';

const env = (name: string) => Deno.env.get(name) ?? '';

/** Null until the three LIVEKIT_ secrets are set. */
export function livekit() {
  const [url, key, secret] = [env('LIVEKIT_URL'), env('LIVEKIT_API_KEY'), env('LIVEKIT_API_SECRET')];
  if (!url || !key || !secret) return null;
  // The address apps connect to can differ from the one this function uses, as it does on a local machine.
  const api = env('LIVEKIT_API_URL') || url.replace(/^ws/, 'http');
  return { url, key, secret, rooms: () => new RoomServiceClient(api, key, secret) };
}
