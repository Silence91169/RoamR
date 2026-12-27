import { createClient } from 'npm:@supabase/supabase-js@2.121.0';

const url = Deno.env.get('SUPABASE_URL')!;
const off = { auth: { persistSession: false, autoRefreshToken: false } };

/** Acts as the person who made the request, so every database check applies to them. */
export const asCaller = (req: Request) =>
  createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { ...off, global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });

export const asService = () => createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, off);
