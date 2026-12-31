import { supabase } from './supabase';

/** `code` is a short word from the server, or `offline` when it could not be reached. */
export class ApiError extends Error {
  constructor(public code: string) { super(code); }
}
export const isOffline = (e: unknown) => e instanceof ApiError && e.code === 'offline';

const unreachable = /fetch|network|timeout|aborted|load failed/i;
function toError(e: { message?: string; code?: string; name?: string }) {
  if (e.name === 'FunctionsFetchError' || (!e.code && unreachable.test(e.message ?? '')) || (e.message ?? '').startsWith('TypeError')) return new ApiError('offline');
  if (e.code === 'PGRST301' || e.code === '28000') return new ApiError('signed_out');
  return new ApiError(/^[a-z_]+$/.test(e.message ?? '') ? e.message! : 'unknown');
}

export async function rpc<T = unknown>(fn: string, args?: object): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw toError(error);
  return data as T;
}

/** Unwraps a table read. */
export async function rows<T>(query: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw toError(error);
  return data as T;
}

export async function edge<T>(name: string, body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return data as T;
  const reply = (error as { context?: Response }).context;
  if (error.name === 'FunctionsHttpError' && reply) throw new ApiError((await reply.json().catch(() => ({})))?.error ?? 'unavailable');
  throw toError(error);
}

const copy: Record<string, string> = {
  offline: 'You are offline. Check your connection and try again.',
  signed_out: 'Your session ended. Sign in again.',
  slow_down: 'That was a lot at once. Wait a minute, then try again.',
  not_found: 'This is not available to you any more.',
  conflict: 'This trip was changed on another device.',
  trip_closed: 'This trip has ended or was canceled, so it cannot be changed.',
  title_required: 'Give the trip a name.',
  origin_required: 'Choose where the trip starts.',
  destination_required: 'Choose where you are going.',
  area_required: 'Add a town or area to the start and the destination.',
  time_required: 'Choose when you leave.',
  time_in_past: 'The departure time has passed. Choose a later one.',
  time_does_not_exist: 'Clocks change on that day and skip this time. Choose another.',
  bad_timezone: 'That time zone was not recognised.',
  bad_place: 'One of the places could not be read. Choose it again.',
  route_too_long: 'This route is too detailed to save. Remove a stop and try again.',
  publish_first: 'Publish the trip before inviting people.',
  not_upcoming: 'This trip has already started or ended.',
  not_active: 'This works while the trip is running.',
  request_closed: 'The organizer has closed this request.',
  organizer_cannot_leave: 'Hand the trip to someone else before you leave it.',
  not_connected: 'You need to be connected first.',
  cannot_send: 'You can no longer send messages here.',
  cannot_call: 'You can only call people you are connected to.',
  already_in_call: 'You are already in a call. Leave it first.',
  voice_not_configured: 'Calls are not set up on this server yet.',
  maps_not_configured: 'Place search is not set up on this server yet. You can still place a pin.',
  no_route: 'No route could be worked out for these places.',
  not_sharing: 'Turn on Around Me first.',
  invite_revoked: 'The organizer turned this invite off. Ask them for a new link.',
  invite_expired: 'This invite has expired. Ask the organizer for a new link.',
  invite_full: 'This invite has been used up. Ask the organizer for a new link.',
  invite_closed: 'This trip has ended or was canceled.',
  invite_invalid: 'This invite link does not work. Check that you copied all of it.',
  name_required: 'Add the name people will see.',
  bad_amount: 'Enter a description and an amount between ₹0.01 and ₹10,00,000.',
  expense_limit: 'This trip has reached its expense limit.',
};
export const explain = (e: unknown) => (e instanceof ApiError && copy[e.code]) || 'Something went wrong on our side. Try again in a moment.';
