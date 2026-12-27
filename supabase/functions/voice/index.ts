import { AccessToken, TrackSource } from 'npm:livekit-server-sdk@2.21.0';
import { json, serve } from '../_shared/http.ts';
import { livekit } from '../_shared/livekit.ts';
import { asCaller } from '../_shared/supabase.ts';

/** Gives someone a short-lived pass to the audio room of a call they are in. */
serve('voice', async (req) => {
  const { call } = await req.json();
  const { data, error } = await asCaller(req).rpc('voice_access', { call });
  if (error) return json({ error: error.message === 'slow_down' ? 'slow_down' : 'cannot_call' }, 403);
  const lk = livekit();
  if (!lk) return json({ error: 'voice_not_configured' }, 503);

  const token = new AccessToken(lk.key, lk.secret, { identity: data.identity, name: data.name, ttl: '5m' });
  token.addGrant({
    roomJoin: true,
    room: data.room,
    canSubscribe: true,
    canPublish: true,
    // Voice only.
    canPublishSources: [TrackSource.MICROPHONE],
    canPublishData: false,
  });
  return json({ url: lk.url, token: await token.toJwt() });
});
