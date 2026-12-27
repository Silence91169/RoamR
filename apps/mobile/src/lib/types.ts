export type Mode = 'moto' | 'car' | 'cycle' | 'foot' | 'transit';
export type Point = { lat: number; lng: number };
export type Place = Point & { label: string; area: string };
export type Stop = Place & { id: string };
export type Route = { line: [number, number][]; distance_m: number; duration_s: number; legs?: { distance_m: number; duration_s: number }[]; provider: string; computed_at: string };
export type TripStatus = 'draft' | 'upcoming' | 'active' | 'completed' | 'canceled';
export type Rsvp = 'going' | 'maybe' | 'no';

export type Trip = {
  id: string; organizer: string | null; title: string; status: TripStatus; visibility: 'invite_only' | 'discoverable'; mode: Mode;
  origin: Place | null; destination: Place | null; meetup: Place | null; meetup_note: string; stops: Stop[];
  /** Wall-clock time where the trip starts, with no zone in it. */
  departs_local: string | null; timezone: string | null; departs_at: string | null;
  plan_note: string; route: Route | null; cover_path: string | null; version: number;
  started_at: string | null; ended_at: string | null; updated_at: string;
};
export type Member = { trip_id: string; user_id: string; state: 'requested' | 'approved'; rsvp: Rsvp | null; note: string; joined_at: string | null; arrived_at: string | null; name: string };
export type TripCard = {
  id: string; title: string; from: string; to: string; date: string; mode: Mode; status: TripStatus; distance_km: number | null; stops: number;
  organizer: string; organizer_name: string; cover_path: string | null; going: number;
  my_state: 'requested' | 'approved' | 'declined' | 'withdrawn' | 'removed' | 'left' | null;
};
export type Chat = {
  id: string; kind: 'direct' | 'trip'; trip_id: string | null; trip_status: TripStatus | null; person: string | null; title: string; muted: boolean; can_send: boolean;
  last_read: number; unread: number; last: { kind: string; body: string; sender: string | null; name: string; at: string; deleted: boolean } | null;
};
export type Message = {
  id: string; conversation_id: string; sender: string | null; kind: 'text' | 'trip' | 'location' | 'system'; body: string; trip_id: string | null;
  seq: number; created_at: string; deleted_at: string | null; name?: string; place?: (Point & { expires_at: string }) | null;
};
export type Live = {
  user_id: string; name: string; state: 'live' | 'stale' | 'offline' | 'hidden'; lat: number | null; lng: number | null; accuracy: number | null;
  recorded_at: string | null; expires_at: string | null; arrived_at: string | null;
};
export type Nearby = {
  user_id: string; name: string; mode: Mode; area: Point & { radius_m: number }; about_km: number; same_way: boolean; overlap: number | null; toward: string | null; minutes_ago: number;
};
export type CallInfo = {
  id: string; kind: 'direct' | 'crew'; state: 'ringing' | 'active' | 'ended'; end_reason: string | null; trip_id: string | null; conversation_id: string;
  started_by: string; title: string; created_at: string; answered_at: string | null;
  people: { user_id: string; name: string; state: 'invited' | 'joined' | 'reconnecting' | 'left' | 'declined' | 'missed' | 'removed' }[];
};
export type Profile = { id: string; display_name: string | null; bio: string; home_area: string; modes: Mode[] };
export type Connection = { id: string; requester: string; addressee: string; state: 'pending' | 'accepted' | 'canceled' | 'ended' };
export type Notice = { id: string; kind: 'trip' | 'invite' | 'message' | 'call'; title: string; body: string; link: string; created_at: string; read_at: string | null };
