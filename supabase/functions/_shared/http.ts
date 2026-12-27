export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

/** Runs a JSON POST handler. Errors are logged by name only: requests can hold places and tokens. */
export function serve(name: string, handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return json({ error: 'method' }, 405);
    try {
      return await handler(req);
    } catch (e) {
      console.error(name, e instanceof Error ? e.name : 'error');
      return json({ error: 'unavailable' }, 503);
    }
  });
}
