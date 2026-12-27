import type { Mode, Trip } from './types';

export const modes: Record<Mode, { label: string; verb: string }> = {
  moto: { label: 'Motorbike', verb: 'riding' }, car: { label: 'Car', verb: 'driving' }, cycle: { label: 'Bicycle', verb: 'cycling' },
  foot: { label: 'On foot', verb: 'walking' }, transit: { label: 'Bus or train', verb: 'by bus or train' },
};

/** Trip times are wall-clock times at the start of the trip, so they are shown as written, never shifted. */
const wall = (local: string) => new Date(`${local.slice(0, 16)}Z`);
const day = (d: Date, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', ...opts }).format(d);

export const tripDay = (local: string, short = false) => day(wall(local), short ? { weekday: 'short', day: 'numeric', month: 'short' } : { weekday: 'long', day: 'numeric', month: 'long' });
export const tripTime = (local: string) => day(wall(local), { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?([ap])m/i, (_, x) => ` ${x.toUpperCase()}M`);
export const dateOnly = (date: string) => tripDay(`${date}T00:00`, true);

/** "Saturday, 6:30 AM" this week, "Sat 24 Jan, 6:30 AM" later. */
export function tripWhen(t: Pick<Trip, 'departs_local' | 'departs_at'>) {
  if (!t.departs_local) return 'No date yet';
  const days = t.departs_at ? (Date.parse(t.departs_at) - Date.now()) / 864e5 : 99;
  return `${days > 0 && days < 6 ? day(wall(t.departs_local), { weekday: 'long' }) : tripDay(t.departs_local, true)}, ${tripTime(t.departs_local)}`;
}
export const zoneName = (zone: string) => zone.split('/').pop()!.replaceAll('_', ' ');
/** Browsers still report some old names. */
const renamed: Record<string, string> = { 'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Katmandu': 'Asia/Kathmandu', 'Asia/Rangoon': 'Asia/Yangon', 'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Europe/Kiev': 'Europe/Kyiv' };
export function localZone() {
  try { const zone = Intl.DateTimeFormat().resolvedOptions().timeZone; return renamed[zone] ?? (zone || 'Asia/Kolkata'); } catch { return 'Asia/Kolkata'; }
}

export const km = (m: number) => (m < 10000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 1000)} km`);
export function duration(s: number) {
  const min = Math.max(1, Math.round(s / 60));
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`;
}
export function ago(iso: string, now = Date.now()) {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
export const clock = (iso: string | number) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/([ap])m/i, (x) => x.toUpperCase());
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** The day something happened, on this device's calendar. */
export const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
