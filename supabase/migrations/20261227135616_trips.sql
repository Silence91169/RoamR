-- Trips, members, join requests, invites and discovery.

create table public.trips (
  /* Chosen by the client, so saving again after a lost reply never makes a second trip. */
  id uuid primary key,
  organizer uuid references public.profiles (id) on delete set null,
  title text not null default '' check (char_length(title) <= 60),
  status text not null default 'draft' check (status in ('draft', 'upcoming', 'active', 'completed', 'canceled')),
  visibility text not null default 'invite_only' check (visibility in ('invite_only', 'discoverable')),
  mode text not null default 'moto' check (mode in ('moto', 'car', 'cycle', 'foot', 'transit')),
  /* {label, area, lat, lng}. Only members can read these; others get the area names from functions. */
  origin jsonb,
  destination jsonb,
  meetup jsonb,
  meetup_note text not null default '' check (char_length(meetup_note) <= 200),
  /* Ordered [{id, label, area, lat, lng}]. */
  stops jsonb not null default '[]' check (jsonb_typeof(stops) = 'array' and jsonb_array_length(stops) <= 20),
  /* Local wall time where the trip starts, and the zone it is in. */
  departs_local timestamp,
  timezone text,
  departs_at timestamptz,
  plan_note text not null default '' check (char_length(plan_note) <= 500),
  /* {line: [[lng, lat]], distance_m, duration_s, profile, provider, computed_at}, straight from the routing service. */
  route jsonb,
  cover_path text,
  version int not null default 1,
  last_mutation uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz
);
create index on public.trips (organizer);
create index trips_discover on public.trips (departs_at) where status = 'upcoming' and visibility = 'discoverable';

create table public.trip_members (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  state text not null check (state in ('requested', 'approved', 'declined', 'withdrawn', 'removed', 'left')),
  rsvp text check (rsvp in ('going', 'maybe', 'no')),
  note text not null default '' check (char_length(note) <= 200),
  joined_at timestamptz,
  arrived_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);
create index on public.trip_members (user_id, state);

create table public.trip_invites (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  token_hash bytea not null unique,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  max_uses int not null default 20 check (max_uses between 1 and 100),
  uses int not null default 0
);
create index on public.trip_invites (trip_id);

/* 0.05 degree squares (about 5 km) that a route passes through, for comparing routes without exposing them. */
create table private.trip_cells (
  trip_id uuid not null references public.trips (id) on delete cascade,
  cell text not null,
  primary key (trip_id, cell)
);

create function private.is_member(trip uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trip_members where trip_id = trip and user_id = who and state = 'approved');
$$;
create function private.is_organizer(trip uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trips where id = trip and organizer = who);
$$;
create function private.shares_trip(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trip_members x join public.trip_members y using (trip_id)
    where x.user_id = a and y.user_id = b and x.state = 'approved' and y.state = 'approved'
  );
$$;
/* Whether `viewer` may see who `target` is. */
create function private.can_see(viewer uuid, target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select viewer = target
    -- Someone you blocked stays visible to you, so you can unblock them.
    or exists (select 1 from public.blocks where blocker = viewer and blocked = target)
    or (not private.is_blocked(viewer, target) and (
      exists (select 1 from public.connections where least(requester, addressee) = least(viewer, target)
        and greatest(requester, addressee) = greatest(viewer, target) and state in ('pending', 'accepted'))
      or private.shares_trip(viewer, target)
      -- A person asking to join, seen by the organizer.
      or exists (select 1 from public.trip_members m join public.trips t on t.id = m.trip_id
        where m.user_id = target and m.state = 'requested' and t.organizer = viewer)
      -- The organizer of a trip anyone can find.
      or exists (select 1 from public.trips t where t.organizer = target and t.visibility = 'discoverable' and t.status = 'upcoming')
    ));
$$;
create policy "People you have a reason to see" on public.profiles for select to authenticated
  using (private.can_see((select auth.uid()), id));

create function private.hint_trip(trip uuid, topic text default 'trip') returns void
language sql security definer set search_path = '' as $$
  select private.hint(user_id, topic, trip) from public.trip_members where trip_id = trip and state = 'approved';
$$;
create function private.notify_trip(trip uuid, about text, title text, body text, link text, dedupe text, by_user uuid) returns void
language sql security definer set search_path = '' as $$
  select private.notify(user_id, about, title, body, link, dedupe, by_user)
  from public.trip_members where trip_id = trip and state = 'approved' and rsvp is distinct from 'no';
$$;

create function private.valid_place(p jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select p is null or (jsonb_typeof(p) = 'object' and char_length(p ->> 'label') between 1 and 200 and char_length(coalesce(p ->> 'area', '')) <= 80
    and jsonb_typeof(p -> 'lat') = 'number' and jsonb_typeof(p -> 'lng') = 'number'
    and (p ->> 'lat')::float between -90 and 90 and (p ->> 'lng')::float between -180 and 180);
$$;
create function private.cell(lat float, lng float, size float default 0.05) returns text
language sql immutable set search_path = '' as $$ select floor(lat / size)::int || ':' || floor(lng / size)::int $$;

/* Why a trip cannot be published yet, or null when it can. */
create function private.missing_from(t public.trips) returns text
language sql stable set search_path = '' as $$
  select case
    when char_length(trim(t.title)) = 0 then 'title_required'
    when t.origin is null then 'origin_required'
    when t.destination is null then 'destination_required'
    when coalesce(t.origin ->> 'area', '') = '' or coalesce(t.destination ->> 'area', '') = '' then 'area_required'
    when t.departs_at is null then 'time_required'
    when t.departs_at < now() - interval '15 minutes' and t.status in ('draft', 'upcoming') then 'time_in_past'
  end;
$$;

create function public.save_trip(trip jsonb, mutation uuid, base_version int default null) returns public.trips
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); old public.trips; t public.trips; place jsonb; problem text; local_time timestamp; back timestamp;
begin
  select * into old from public.trips where id = (trip ->> 'id')::uuid for update;
  if old.id is not null then
    if old.organizer is distinct from uid then raise exception 'not_found'; end if;
    -- The same save, sent again.
    if old.last_mutation = mutation then return old; end if;
    if old.status in ('completed', 'canceled') then raise exception 'trip_closed'; end if;
    if base_version is distinct from old.version then raise exception 'conflict'; end if;
  end if;
  for place in select * from jsonb_array_elements(coalesce(trip -> 'stops', '[]')) loop
    if not private.valid_place(place) then raise exception 'bad_place'; end if;
  end loop;
  if not (private.valid_place(nullif(trip -> 'origin', 'null')) and private.valid_place(nullif(trip -> 'destination', 'null')) and private.valid_place(nullif(trip -> 'meetup', 'null'))) then
    raise exception 'bad_place';
  end if;
  if octet_length((trip -> 'route')::text) > 200000 then raise exception 'route_too_long'; end if;
  t.timezone := trip ->> 'timezone';
  if t.timezone is not null and not exists (select 1 from pg_catalog.pg_timezone_names where name = t.timezone) then raise exception 'bad_timezone'; end if;
  local_time := (trip ->> 'departs_local')::timestamp;
  if local_time is not null and t.timezone is not null then
    t.departs_at := local_time at time zone t.timezone;
    back := t.departs_at at time zone t.timezone;
    -- Clocks jumped over this time.
    if back <> local_time then raise exception 'time_does_not_exist'; end if;
  end if;
  insert into public.trips as x (id, organizer, title, visibility, mode, origin, destination, meetup, meetup_note, stops, departs_local, timezone, departs_at, plan_note, route, last_mutation)
  values ((trip ->> 'id')::uuid, uid, trim(coalesce(trip ->> 'title', '')), coalesce(trip ->> 'visibility', 'invite_only'), coalesce(trip ->> 'mode', 'moto'),
    nullif(trip -> 'origin', 'null'), nullif(trip -> 'destination', 'null'), nullif(trip -> 'meetup', 'null'), coalesce(trip ->> 'meetup_note', ''),
    coalesce(trip -> 'stops', '[]'), local_time, t.timezone, t.departs_at, coalesce(trip ->> 'plan_note', ''), nullif(trip -> 'route', 'null'), mutation)
  on conflict (id) do update set title = excluded.title, visibility = excluded.visibility, mode = excluded.mode, origin = excluded.origin, destination = excluded.destination,
    meetup = excluded.meetup, meetup_note = excluded.meetup_note, stops = excluded.stops, departs_local = excluded.departs_local, timezone = excluded.timezone,
    departs_at = excluded.departs_at, plan_note = excluded.plan_note, route = excluded.route, last_mutation = excluded.last_mutation,
    version = x.version + 1, updated_at = now()
  returning * into t;
  if t.status <> 'draft' then
    problem := private.missing_from(t);
    if problem is not null then raise exception '%', problem; end if;
  end if;
  insert into public.trip_members (trip_id, user_id, state, rsvp, joined_at) values (t.id, uid, 'approved', 'going', now()) on conflict do nothing;
  delete from private.trip_cells where trip_id = t.id;
  insert into private.trip_cells select distinct t.id, private.cell((p ->> 1)::float, (p ->> 0)::float) from jsonb_array_elements(t.route -> 'line') p;
  -- Going private: people who were waiting are let go, members stay.
  if old.visibility = 'discoverable' and t.visibility = 'invite_only' then
    update public.trip_members set state = 'withdrawn', updated_at = now() where trip_id = t.id and state = 'requested';
  end if;
  if old.status in ('upcoming', 'active') and (old.departs_at, old.meetup, old.stops, old.destination, old.origin, old.meetup_note) is distinct from (t.departs_at, t.meetup, t.stops, t.destination, t.origin, t.meetup_note) then
    perform private.notify_trip(t.id, 'trip', 'The plan for ' || t.title || ' changed', 'Open the trip to see the new plan.', '/trip/' || t.id, 'plan:' || t.id, uid);
  end if;
  perform private.hint_trip(t.id);
  return t;
end $$;

create function private.own_trip(trip uuid) returns public.trips
language plpgsql security definer set search_path = '' as $$
declare t public.trips; uid uuid := private.me();
begin
  select * into t from public.trips where id = trip and organizer = uid for update;
  if t.id is null then raise exception 'not_found'; end if;
  return t;
end $$;

create function public.publish_trip(trip uuid) returns public.trips
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip); problem text;
begin
  if t.status = 'upcoming' then return t; end if;
  if t.status <> 'draft' then raise exception 'trip_closed'; end if;
  problem := private.missing_from(t);
  if problem is not null then raise exception '%', problem; end if;
  update public.trips set status = 'upcoming', updated_at = now() where id = trip returning * into t;
  perform private.hint_trip(trip);
  return t;
end $$;

create function public.start_trip(trip uuid) returns public.trips
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip);
begin
  if t.status = 'active' then return t; end if;
  if t.status <> 'upcoming' then raise exception 'not_upcoming'; end if;
  update public.trips set status = 'active', started_at = now(), updated_at = now() where id = trip returning * into t;
  update public.trip_members set state = 'withdrawn', updated_at = now() where trip_id = trip and state = 'requested';
  perform private.notify_trip(trip, 'trip', t.title || ' has started', 'Open the live map to share where you are.', '/trip/' || trip, 'started:' || trip, t.organizer);
  perform private.hint_trip(trip);
  return t;
end $$;

/* Ends everything that was only allowed while the trip ran. Later migrations add to it. */
create function private.close_trip(trip uuid) returns void language sql set search_path = '' as $$ select $$;

create function public.end_trip(trip uuid) returns public.trips
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip);
begin
  if t.status = 'completed' then return t; end if;
  if t.status <> 'active' then raise exception 'not_active'; end if;
  update public.trips set status = 'completed', ended_at = now(), updated_at = now() where id = trip returning * into t;
  perform private.close_trip(trip);
  perform private.notify_trip(trip, 'trip', t.title || ' has ended', 'Location sharing is off. The trip is in your history.', '/trip/' || trip, 'ended:' || trip, t.organizer);
  perform private.hint_trip(trip);
  return t;
end $$;

create function public.cancel_trip(trip uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip);
begin
  if t.status = 'canceled' then return; end if;
  if t.status = 'draft' then delete from public.trips where id = trip; return; end if;
  if t.status = 'completed' then raise exception 'trip_closed'; end if;
  update public.trips set status = 'canceled', ended_at = now(), updated_at = now() where id = trip;
  perform private.close_trip(trip);
  perform private.notify_trip(trip, 'trip', t.title || ' was canceled', 'The organizer canceled this trip.', '/trip/' || trip, 'canceled:' || trip, t.organizer);
  perform private.hint_trip(trip);
end $$;

create function public.duplicate_trip(source uuid, new_id uuid) returns public.trips
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); t public.trips;
begin
  select * into t from public.trips where id = new_id and organizer = uid;
  if t.id is not null then return t; end if;
  if not private.is_member(source, uid) then raise exception 'not_found'; end if;
  insert into public.trips (id, organizer, title, mode, origin, destination, meetup, meetup_note, stops, timezone, plan_note, route)
  select new_id, uid, title, mode, origin, destination, meetup, meetup_note, stops, timezone, plan_note, route from public.trips where id = source returning * into t;
  insert into public.trip_members (trip_id, user_id, state, rsvp, joined_at) values (new_id, uid, 'approved', 'going', now());
  insert into private.trip_cells select new_id, cell from private.trip_cells where trip_id = source;
  return t;
end $$;

-- Joining ---------------------------------------------------------------------------

create function public.request_to_join(trip uuid, message text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); t public.trips; m public.trip_members;
begin
  select * into t from public.trips where id = trip for share;
  if t.id is null or t.visibility <> 'discoverable' or t.organizer is null or private.is_blocked(uid, t.organizer) then raise exception 'not_found'; end if;
  select * into m from public.trip_members where trip_id = trip and user_id = uid for update;
  if m.state in ('approved', 'requested') then return m.state; end if;
  if m.state in ('declined', 'removed') then raise exception 'request_closed'; end if;
  if t.status <> 'upcoming' then raise exception 'not_upcoming'; end if;
  perform private.limit_rate('join', 30, '1 day');
  insert into public.trip_members (trip_id, user_id, state, note) values (trip, uid, 'requested', left(message, 200))
  on conflict (trip_id, user_id) do update set state = 'requested', note = excluded.note, updated_at = now();
  perform private.notify(t.organizer, 'invite', private.name_of(uid) || ' wants to join ' || t.title, 'Approve or decline the request.', '/trip/' || trip, 'join:' || trip || ':' || uid, uid);
  perform private.hint(t.organizer, 'trip', trip);
  return 'requested';
end $$;

create function public.withdraw_request(trip uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); boss uuid;
begin
  update public.trip_members set state = 'withdrawn', updated_at = now() where trip_id = trip and user_id = uid and state = 'requested';
  if not found then return; end if;
  select organizer into boss from public.trips where id = trip;
  delete from public.notifications where user_id = boss and key = 'join:' || trip || ':' || uid and read_at is null;
  perform private.hint(boss, 'trip', trip);
end $$;

create function public.answer_request(trip uuid, who uuid, approve boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip); m public.trip_members;
begin
  select * into m from public.trip_members where trip_id = trip and user_id = who for update;
  if m.state is null then raise exception 'not_found'; end if;
  -- Withdrawn or already answered: report what is true now.
  if m.state <> 'requested' then return m.state; end if;
  if approve and private.is_blocked(t.organizer, who) then raise exception 'not_found'; end if;
  update public.trip_members set state = case when approve then 'approved' else 'declined' end, joined_at = case when approve then now() end, updated_at = now()
  where trip_id = trip and user_id = who;
  if approve then
    perform private.notify(who, 'invite', 'You are in: ' || t.title, 'See the meetup and say if you are going.', '/trip/' || trip, 'joined:' || trip, t.organizer);
    perform private.hint_trip(trip);
  else
    perform private.notify(who, 'invite', 'Your request to join ' || t.title || ' was declined', 'You can look for other trips.', '/find', 'joined:' || trip, t.organizer);
  end if;
  perform private.hint(who, 'trip', trip);
  return case when approve then 'approved' else 'declined' end;
end $$;

create function public.set_rsvp(trip uuid, answer text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if answer not in ('going', 'maybe', 'no') then raise exception 'bad_answer'; end if;
  if not exists (select 1 from public.trips where id = trip and status in ('draft', 'upcoming', 'active')) then raise exception 'trip_closed'; end if;
  update public.trip_members set rsvp = answer, updated_at = now() where trip_id = trip and user_id = uid and state = 'approved';
  if not found then raise exception 'not_found'; end if;
  perform private.hint_trip(trip);
end $$;

/* Takes away everything a person had through a trip. Later migrations add to it. */
create function private.revoke_member(trip uuid, who uuid) returns void language sql set search_path = '' as $$ select $$;

create function public.leave_trip(trip uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if private.is_organizer(trip, uid) then raise exception 'organizer_cannot_leave'; end if;
  update public.trip_members set state = 'left', rsvp = null, updated_at = now() where trip_id = trip and user_id = uid and state = 'approved';
  if not found then return; end if;
  perform private.revoke_member(trip, uid);
  perform private.hint_trip(trip);
end $$;

create function public.remove_member(trip uuid, who uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip);
begin
  if who = t.organizer then raise exception 'organizer_cannot_leave'; end if;
  update public.trip_members set state = 'removed', rsvp = null, updated_at = now() where trip_id = trip and user_id = who and state in ('approved', 'requested', 'left');
  if not found then return; end if;
  perform private.revoke_member(trip, who);
  perform private.hint(who, 'removed', trip);
  perform private.hint_trip(trip);
end $$;

create function public.make_organizer(trip uuid, who uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip);
begin
  if not private.is_member(trip, who) then raise exception 'not_found'; end if;
  update public.trips set organizer = who, updated_at = now() where id = trip;
  perform private.notify(who, 'trip', 'You now organize ' || t.title, 'You can edit, start and end the trip.', '/trip/' || trip, 'organizer:' || trip, t.organizer);
  perform private.hint_trip(trip);
end $$;

-- Invites ------------------------------------------------------------------------------

create function public.create_invite(trip uuid, hours int default 168, uses_allowed int default 20) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip); token text; i public.trip_invites;
begin
  if t.status not in ('upcoming', 'active') then raise exception 'publish_first'; end if;
  perform private.limit_rate('invite', 30, '1 hour');
  token := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
  insert into public.trip_invites (trip_id, token_hash, expires_at, max_uses)
  values (trip, extensions.digest(token, 'sha256'), now() + make_interval(hours => least(greatest(hours, 1), 720)), uses_allowed) returning * into i;
  -- Only a hash is stored, so this is the one time the link can be shown.
  return jsonb_build_object('id', i.id, 'token', token, 'expires_at', i.expires_at);
end $$;

create function public.revoke_invite(invite uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.trip_invites i set revoked_at = now() from public.trips t
  where i.id = invite and t.id = i.trip_id and t.organizer = private.me() and i.revoked_at is null;
end $$;

create function private.invite_state(i public.trip_invites, t public.trips) returns text
language sql stable set search_path = '' as $$
  select case when i.id is null then 'invalid' when i.revoked_at is not null then 'revoked' when i.expires_at <= now() then 'expired'
    when i.uses >= i.max_uses then 'full' when t.status not in ('upcoming', 'active') then 'closed' else 'open' end;
$$;

/* Works signed out: the holder of a link sees what the trip is, and nothing private about it. */
create function public.peek_invite(token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare i public.trip_invites; t public.trips; standing text;
begin
  select * into i from public.trip_invites where token_hash = extensions.digest(token, 'sha256');
  select * into t from public.trips where id = i.trip_id;
  standing := private.invite_state(i, t);
  if standing <> 'open' then return jsonb_build_object('state', standing); end if;
  return jsonb_build_object('state', standing, 'title', t.title, 'from', t.origin ->> 'area', 'to', t.destination ->> 'area', 'date', t.departs_local::date,
    'mode', t.mode, 'status', t.status, 'organizer', private.name_of(t.organizer),
    'going', (select count(*) from public.trip_members where trip_id = t.id and state = 'approved' and rsvp = 'going'),
    -- Only members learn the id.
    'trip_id', case when private.is_member(t.id, (select auth.uid())) then t.id end);
end $$;

create function public.accept_invite(token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); i public.trip_invites; t public.trips; was text; standing text;
begin
  perform private.limit_rate('accept', 30, '1 hour');
  select * into i from public.trip_invites where token_hash = extensions.digest(token, 'sha256') for update;
  select * into t from public.trips where id = i.trip_id;
  if private.is_member(t.id, uid) then return t.id; end if;
  standing := private.invite_state(i, t);
  if standing <> 'open' then raise exception 'invite_%', standing; end if;
  select m.state into was from public.trip_members m where trip_id = t.id and user_id = uid;
  -- A person the organizer removed or blocked cannot come back through an old link.
  if was = 'removed' or private.is_blocked(uid, t.organizer) then raise exception 'invite_invalid'; end if;
  insert into public.trip_members (trip_id, user_id, state, joined_at) values (t.id, uid, 'approved', now())
  on conflict (trip_id, user_id) do update set state = 'approved', joined_at = now(), updated_at = now();
  update public.trip_invites set uses = uses + 1 where id = i.id;
  perform private.notify(t.organizer, 'invite', private.name_of(uid) || ' joined ' || t.title, 'They used your invite link.', '/trip/' || t.id, 'join:' || t.id || ':' || uid, uid);
  perform private.hint_trip(t.id);
  return t.id;
end $$;

-- Discovery -------------------------------------------------------------------------------

/* What someone outside the trip may know about it. */
create function private.trip_card(t public.trips, viewer uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'title', t.title, 'from', t.origin ->> 'area', 'to', t.destination ->> 'area', 'date', t.departs_local::date,
    'mode', t.mode, 'status', t.status, 'distance_km', round((t.route ->> 'distance_m')::numeric / 1000), 'stops', jsonb_array_length(t.stops),
    'organizer', t.organizer, 'organizer_name', private.name_of(t.organizer), 'cover_path', t.cover_path,
    'going', (select count(*) from public.trip_members where trip_id = t.id and state = 'approved' and rsvp = 'going'),
    'my_state', (select state from public.trip_members where trip_id = t.id and user_id = viewer));
$$;
create function private.can_find(t public.trips, viewer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select t.visibility = 'discoverable' and t.status = 'upcoming' and t.organizer is not null and not private.is_blocked(viewer, t.organizer);
$$;

create function public.find_trips(from_area text default '', to_area text default '', from_date date default null, to_date date default null, travel_mode text default null)
returns setof jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  perform private.limit_rate('find', 60, '1 minute');
  return query select private.trip_card(t, uid) from public.trips t
  where private.can_find(t, uid) and t.departs_at > now() and t.organizer <> uid
    and (from_area = '' or strpos(lower(t.origin ->> 'area'), lower(trim(from_area))) > 0)
    and (to_area = '' or strpos(lower(t.destination ->> 'area'), lower(trim(to_area))) > 0)
    and (from_date is null or t.departs_local::date >= from_date) and (to_date is null or t.departs_local::date <= to_date)
    and (travel_mode is null or t.mode = travel_mode)
    and not exists (select 1 from public.trip_members m where m.trip_id = t.id and m.user_id = uid and m.state in ('approved', 'removed', 'declined'))
  order by t.departs_at limit 50;
end $$;

/* The public card for one trip, for links and for cards shared in a chat. Null when the caller may not see it. */
create function public.trip_card(trip uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.me(); t public.trips;
begin
  select * into t from public.trips where id = trip;
  if t.id is null or not (private.is_member(trip, uid) or private.can_find(t, uid)
    or exists (select 1 from public.trip_members where trip_id = trip and user_id = uid and state = 'requested')) then return null; end if;
  return private.trip_card(t, uid);
end $$;

-- Cover photos ---------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-covers', 'trip-covers', false, 3145728, array['image/jpeg', 'image/webp', 'image/png']) on conflict (id) do nothing;

create function private.cover_trip(path text) returns uuid
language sql immutable set search_path = '' as $$
  select case when path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|webp|png)$' then split_part(path, '/', 1)::uuid end;
$$;
create function private.can_see_cover(path text, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trips t where t.id = private.cover_trip(path) and (private.is_member(t.id, who) or (t.cover_path = path and private.can_find(t, who))));
$$;
create policy "Trip covers for people who can see the trip" on storage.objects for select to authenticated
  using (bucket_id = 'trip-covers' and private.can_see_cover(name, (select auth.uid())));
create policy "Organizers add trip covers" on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-covers' and private.is_organizer(private.cover_trip(name), (select auth.uid())));

create function public.set_cover(trip uuid, path text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip);
begin
  if path is not null and private.cover_trip(path) is distinct from trip then raise exception 'not_found'; end if;
  if t.cover_path is not null and t.cover_path is distinct from path then
    insert into private.jobs (kind, payload) values ('delete_files', jsonb_build_object('paths', jsonb_build_array(t.cover_path)));
  end if;
  update public.trips set cover_path = path where id = trip;
  perform private.hint_trip(trip);
end $$;

-- Row level security ------------------------------------------------------------------------------

alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.trip_invites enable row level security;
alter table private.trip_cells enable row level security;
revoke all on public.trips, public.trip_members, public.trip_invites from anon, authenticated;
grant select on public.trips, public.trip_members to authenticated;
grant select (id, trip_id, created_at, expires_at, revoked_at, max_uses, uses) on public.trip_invites to authenticated;

create policy "Members read their trips" on public.trips for select to authenticated using (private.is_member(id, (select auth.uid())));
create policy "Members see each other, organizers see requests" on public.trip_members for select to authenticated using (
  user_id = (select auth.uid())
  or (state = 'approved' and private.is_member(trip_id, (select auth.uid())))
  or (state = 'requested' and private.is_organizer(trip_id, (select auth.uid())))
);
create policy "Organizers see invites" on public.trip_invites for select to authenticated using (private.is_organizer(trip_id, (select auth.uid())));
