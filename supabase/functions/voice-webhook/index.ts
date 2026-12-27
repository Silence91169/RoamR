import { WebhookReceiver } from 'npm:livekit-server-sdk@2.21.0';
import { json, serve } from '../_shared/http.ts';
import { livekit } from '../_shared/livekit.ts';
import { asService } from '../_shared/supabase.ts';

/** LiveKit reports who joined and left. The signature covers the body, so it is read as text. */
serve('voice-webhook', async (req) => {
  const lk = livekit();
  if (!lk) return json({ error: 'voice_not_configured' }, 503);
  let event;
  try {
    event = await new WebhookReceiver(lk.key, lk.secret).receive(await req.text(), req.headers.get('Authorization') ?? undefined);
  } catch {
    return json({ error: 'signature' }, 401);
  }
  if ((event.event === 'participant_joined' || event.event === 'participant_left') && event.room && event.participant) {
    const { error } = await asService().rpc('apply_voice_event', {
      event_id: event.id,
      what: event.event,
      room_name: event.room.name,
      who: event.participant.identity,
      happened_at: new Date(Number(event.createdAt) * 1000).toISOString(),
    });
    // A failure makes LiveKit send the event again.
    if (error) return json({ error: 'retry' }, 500);
  }
  return json({ ok: true });
});
