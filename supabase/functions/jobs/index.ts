import { json, serve } from '../_shared/http.ts';
import { livekit } from '../_shared/livekit.ts';
import { asService } from '../_shared/supabase.ts';

type Job = { id: number; kind: 'push' | 'kick' | 'end_room' | 'delete_files'; payload: Record<string, string> & { paths?: string[] }; tokens: string[] | null };
type Ticket = { status: 'ok' | 'error'; details?: { error?: string } };

const db = asService();
const dead: string[] = [];

/** The room or person is already gone, which is what the job wanted. */
const gone = (e: unknown) => (e as { status?: number }).status === 404;

async function push({ payload, tokens }: Job) {
  if (!tokens?.length) return;
  const token = Deno.env.get('EXPO_ACCESS_TOKEN');
  const res = await fetch(Deno.env.get('EXPO_PUSH_URL') ?? 'https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(tokens.map((to) => ({
      to, title: payload.title, body: payload.body, sound: 'default',
      channelId: payload.kind, priority: 'high', collapseId: payload.key.slice(0, 64),
      ttl: payload.kind === 'call' ? 45 : 86400,
      data: { link: payload.link },
    }))),
  });
  if (!res.ok) throw new Error('push');
  const { data } = await res.json() as { data: Ticket[] };
  data.forEach((t, i) => t.details?.error === 'DeviceNotRegistered' && dead.push(tokens[i]));
}

async function run(job: Job) {
  if (job.kind === 'push') return push(job);
  if (job.kind === 'delete_files') {
    const { error } = await db.storage.from('trip-covers').remove(job.payload.paths ?? []);
    if (error) throw error;
    return;
  }
  const rooms = livekit()?.rooms();
  if (!rooms) throw new Error('voice_not_configured');
  try {
    if (job.kind === 'kick') await rooms.removeParticipant(job.payload.room, job.payload.identity);
    else await rooms.deleteRoom(job.payload.room);
  } catch (e) {
    if (!gone(e)) throw e;
  }
}

/** Woken by the database when there is work. Unfinished jobs are handed out again later. */
serve('jobs', async (req) => {
  const secret = Deno.env.get('JOBS_SECRET');
  if (!secret || req.headers.get('x-jobs-secret') !== secret) return json({ error: 'forbidden' }, 403);
  dead.length = 0;
  const { data, error } = await db.rpc('take_jobs');
  if (error) throw error;
  const jobs = data as Job[];
  const results = await Promise.allSettled(jobs.map(run));
  const done = jobs.filter((_, i) => results[i].status === 'fulfilled').map((j) => j.id);
  await db.rpc('finish_jobs', { ids: done, dead_tokens: dead });
  return json({ done: done.length, waiting: jobs.length - done.length });
});
