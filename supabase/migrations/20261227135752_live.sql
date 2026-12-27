-- Location sharing during an active trip, Around Me, and arrival check-in.
--
-- Positions live in the private schema, so no request can read the tables. Two functions
-- return them: crew_live (precise, approved crew only) and around_me (coarse squares only).
-- Only the latest position is kept. There is no location history.

create table public.location_shares (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('crew', 'nearby')),
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  stopped_at timestamptz,
  primary key (trip_id, user_id, kind)
);
create index on public.location_shares (user_id);

create table private.crew_positions (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  accuracy real,
  heading real,
  speed real,
  recorded_at timestamptz not null,
  primary key (trip_id, user_id)
);

/* A 0.02 degree square, about 2 km, never the point itself. */
create table private.nearby_cells (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  cell_lat int not null,
  cell_lng int not null,
  updated_at timestamptz not null default now()
);
create index on private.nearby_cells (cell_lat, cell_lng);

/* Who was recently shown to whom, so a traveler found in Around Me can be asked to connect. */
create table private.sightings (
  viewer uuid not null references public.profiles (id) on delete cascade,
  seen uuid not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (viewer, seen)
);

create function private.share_is_on(trip uuid, who uuid, what text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.location_shares s join public.trips t on t.id = s.trip_id
    where s.trip_id = trip and s.user_id = who and s.kind = what and s.stopped_at is null and s.expires_at > now()
      and t.status = 'active' and private.is_member(trip, who)
  );
$$;

create function public.start_sharing(trip uuid, what text, hours int default 12) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); until timestamptz := now() + make_interval(hours => least(greatest(hours, 1), 24));
begin
  if not private.is_member(trip, uid) then raise exception 'not_found'; end if;
  if not exists (select 1 from public.trips where id = trip and status = 'active') then raise exception 'not_active'; end if;
  insert into public.location_shares (trip_id, user_id, kind, expires_at) values (trip, uid, what, until)
  on conflict (trip_id, user_id, kind) do update set started_at = now(), expires_at = excluded.expires_at, stopped_at = null;
  if what = 'crew' then perform private.hint_trip(trip, 'live'); end if;
  return until;
end $$;

create function private.stop_shares(trip uuid, who uuid, what text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.location_shares set stopped_at = now() where trip_id = trip and stopped_at is null and (who is null or user_id = who) and (what is null or kind = what);
  if what is distinct from 'nearby' then delete from private.crew_positions where trip_id = trip and (who is null or user_id = who); end if;
  if what is distinct from 'crew' then delete from private.nearby_cells where trip_id = trip and (who is null or user_id = who); end if;
end $$;

/* Stops at once and deletes the stored position. */
create function public.stop_sharing(trip uuid, what text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  perform private.stop_shares(trip, uid, what);
  perform private.hint_trip(trip, 'live');
end $$;

/* Tells the caller which kinds are still allowed, so the phone can stop using GPS when none are. */
create function public.report_position(trip uuid, lat double precision, lng double precision, accuracy real, heading real, speed real, recorded_at timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); crew boolean; near boolean; at timestamptz := least(recorded_at, now()); la int := floor(lat / 0.02); ln int := floor(lng / 0.02);
begin
  if lat not between -90 and 90 or lng not between -180 and 180 then raise exception 'bad_place'; end if;
  crew := private.share_is_on(trip, uid, 'crew'); near := private.share_is_on(trip, uid, 'nearby');
  if at < now() - interval '1 hour' then return jsonb_build_object('crew', crew, 'nearby', near); end if;
  if crew then
    insert into private.crew_positions as p values (trip, uid, lat, lng, accuracy, heading, speed, at)
    on conflict (trip_id, user_id) do update set lat = excluded.lat, lng = excluded.lng, accuracy = excluded.accuracy, heading = excluded.heading, speed = excluded.speed, recorded_at = excluded.recorded_at
    where p.recorded_at < excluded.recorded_at;
    if found then perform private.hint_trip(trip, 'live'); end if;
  end if;
  if near then
    -- At most one change every three minutes, so the moment of crossing a line gives little away.
    insert into private.nearby_cells as c values (uid, trip, la, ln, now())
    on conflict (user_id) do update set trip_id = excluded.trip_id, cell_lat = excluded.cell_lat, cell_lng = excluded.cell_lng, updated_at = now()
    where c.updated_at < now() - interval '3 minutes';
  end if;
  return jsonb_build_object('crew', crew, 'nearby', near);
end $$;

/* Everyone in the crew with one clear state each: live, stale, offline, or hidden by choice. */
create function public.crew_live(trip uuid) returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if not private.is_member(trip, uid) then raise exception 'not_found'; end if;
  return query
  select jsonb_build_object('user_id', m.user_id, 'name', private.name_of(m.user_id), 'arrived_at', m.arrived_at, 'expires_at', case when s.on then s.expires_at end,
    'state', case when not s.on or s.on is null then 'hidden' when p.recorded_at is null or p.recorded_at < now() - interval '15 minutes' then 'offline'
      when p.recorded_at < now() - interval '2 minutes' then 'stale' else 'live' end,
    'lat', case when s.on then p.lat end, 'lng', case when s.on then p.lng end, 'accuracy', case when s.on then p.accuracy end,
    'heading', case when s.on then p.heading end, 'recorded_at', case when s.on then p.recorded_at end)
  from public.trip_members m
  left join lateral (select private.share_is_on(trip, m.user_id, 'crew') and not private.is_blocked(uid, m.user_id) as on, x.expires_at
    from public.location_shares x where x.trip_id = trip and x.user_id = m.user_id and x.kind = 'crew') s on true
  -- A last known place is shown for two hours, then forgotten.
  left join private.crew_positions p on p.trip_id = trip and p.user_id = m.user_id and p.recorded_at > now() - interval '2 hours'
  where m.trip_id = trip and m.state = 'approved' and m.rsvp is distinct from 'no'
  order by m.joined_at;
end $$;

create function private.bearing(t public.trips) returns float
language sql immutable set search_path = '' as $$
  select degrees(atan2(((t.destination ->> 'lng')::float - (t.origin ->> 'lng')::float) * cosd((t.origin ->> 'lat')::float), (t.destination ->> 'lat')::float - (t.origin ->> 'lat')::float));
$$;

/*
 * Travelers near the caller's own stored square. The caller cannot pass a point, and both
 * sides are squares, so asking repeatedly from different places cannot narrow anyone down.
 */
create function public.around_me(trip uuid) returns setof jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); mine private.nearby_cells; t public.trips; my_cells int;
begin
  if not private.share_is_on(trip, uid, 'nearby') then raise exception 'not_sharing'; end if;
  perform private.limit_rate('around', 4, '1 minute');
  select * into mine from private.nearby_cells where user_id = uid and trip_id = trip and updated_at > now() - interval '30 minutes';
  if mine.user_id is null then return; end if;
  select * into t from public.trips where id = trip;
  select count(*) into my_cells from private.trip_cells where trip_id = trip;
  return query
  with near as (
    select c.user_id, c.cell_lat, c.cell_lng, c.updated_at, o as other,
      sqrt(power((c.cell_lat - mine.cell_lat) * 2.22, 2) + power((c.cell_lng - mine.cell_lng) * 2.22 * cosd(mine.cell_lat * 0.02), 2)) as km,
      abs(mod((private.bearing(o) - private.bearing(t) + 540)::numeric, 360) - 180) as turn,
      case when my_cells > 0 then (select count(*) from private.trip_cells a join private.trip_cells b using (cell) where a.trip_id = trip and b.trip_id = o.id)::float / my_cells end as overlap
    from private.nearby_cells c join public.trips o on o.id = c.trip_id
    where c.user_id <> uid and c.trip_id <> trip and c.updated_at > now() - interval '30 minutes'
      and c.cell_lat between mine.cell_lat - 7 and mine.cell_lat + 7 and c.cell_lng between mine.cell_lng - 8 and mine.cell_lng + 8
      and private.share_is_on(c.trip_id, c.user_id, 'nearby') and not private.is_blocked(uid, c.user_id) and not private.is_member(trip, c.user_id)
  ), noted as (
    insert into private.sightings select uid, user_id, now() from near on conflict (viewer, seen) do update set at = now() returning seen
  )
  select jsonb_build_object('user_id', n.user_id, 'name', private.name_of(n.user_id), 'mode', (n.other).mode,
    -- The middle of the square, and how far off the person can be from it.
    'area', jsonb_build_object('lat', (n.cell_lat + 0.5) * 0.02, 'lng', (n.cell_lng + 0.5) * 0.02, 'radius_m', 1600),
    'about_km', greatest(2, round(n.km / 2) * 2), 'same_way', n.turn < 45, 'overlap', case when n.overlap >= 0.1 then round(n.overlap * 10) * 10 end,
    -- Named only when that trip is public anyway.
    'toward', case when (n.other).visibility = 'discoverable' then (n.other).destination ->> 'area' end,
    'minutes_ago', ceil(extract(epoch from now() - n.updated_at) / 300) * 5)
  from near n
  order by (n.turn < 45) desc, coalesce(n.overlap, 0) desc, n.km, n.updated_at desc limit 30;
end $$;

create function public.request_connection(other uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); c public.connections;
begin
  if uid = other or private.is_blocked(uid, other) then raise exception 'not_found'; end if;
  -- You can ask people you have met through RoamR, not arbitrary accounts.
  if not (private.can_see(uid, other) or exists (select 1 from private.sightings where viewer = uid and seen = other and at > now() - interval '1 day')) then
    raise exception 'not_found';
  end if;
  perform private.limit_rate('connect', 40, '1 day');
  insert into public.connections (requester, addressee) values (uid, other) on conflict do nothing returning * into c;
  if c.id is null then
    select * into c from public.connections where least(requester, addressee) = least(uid, other) and greatest(requester, addressee) = greatest(uid, other) for update;
    if c.state = 'accepted' then return 'accepted'; end if;
    -- Both asked: that is a yes.
    if c.state = 'pending' and c.addressee = uid then return public.respond_to_connection(other, true); end if;
    -- Already waiting, or declined before. The answer is the same either way, and nobody is notified again.
    if c.state = 'pending' or (c.state = 'declined' and c.requester = uid) then return 'pending'; end if;
    update public.connections set requester = uid, addressee = other, state = 'pending', updated_at = now() where id = c.id;
  end if;
  perform private.notify(other, 'invite', private.name_of(uid) || ' wants to connect', 'Accept to message and call each other.', '/people', 'connect:' || uid, uid);
  perform private.hint(other, 'connections');
  return 'pending';
end $$;

-- Arrival check-in ----------------------------------------------------------------------

create table public.checkins (
  id uuid primary key,
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  place text not null,
  created_at timestamptz not null default now()
);
create index on public.checkins (trip_id);
create index on public.checkins (user_id);
create table public.checkin_recipients (
  checkin_id uuid not null references public.checkins (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  seen_at timestamptz,
  primary key (checkin_id, user_id)
);
create index on public.checkin_recipients (user_id);

create function private.can_see_checkin(checkin uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.checkins where id = checkin and user_id = who)
    or exists (select 1 from public.checkin_recipients where checkin_id = checkin and user_id = who);
$$;

/* `contacts` are trusted contacts picked for this check-in. Nobody is told unless they were chosen. */
create function public.check_in(checkin uuid, trip uuid, tell_crew boolean, contacts uuid[] default '{}') returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); t public.trips; p uuid;
begin
  if exists (select 1 from public.checkins where id = checkin and user_id = uid) then return checkin; end if;
  select * into t from public.trips where id = trip;
  if t.id is null or not private.is_member(trip, uid) then raise exception 'not_found'; end if;
  if t.status <> 'active' then raise exception 'not_active'; end if;
  insert into public.checkins values (checkin, trip, uid, t.destination ->> 'area', now());
  insert into public.checkin_recipients (checkin_id, user_id)
  select checkin, m.user_id from public.trip_members m where tell_crew and m.trip_id = trip and m.state = 'approved' and m.user_id <> uid and not private.is_blocked(uid, m.user_id)
  union
  select checkin, c.contact from public.trusted_contacts c where c.owner = uid and c.contact = any (contacts) and private.is_connected(uid, c.contact);
  update public.trip_members set arrived_at = coalesce(arrived_at, now()) where trip_id = trip and user_id = uid;
  for p in select user_id from public.checkin_recipients where checkin_id = checkin loop
    perform private.notify(p, 'trip', private.name_of(uid) || ' arrived', 'Checked in at ' || (t.destination ->> 'area') || '.', '/arrival/' || checkin, 'arrived:' || checkin, uid);
  end loop;
  perform private.hint_trip(trip);
  return checkin;
end $$;

create function public.see_checkin(checkin uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); c public.checkins;
begin
  if not private.can_see_checkin(checkin, uid) then raise exception 'not_found'; end if;
  update public.checkin_recipients set seen_at = now() where checkin_id = checkin and user_id = uid and seen_at is null;
  select * into c from public.checkins where id = checkin;
  if found then perform private.hint(c.user_id, 'trip', c.trip_id); end if;
  return jsonb_build_object('user_id', c.user_id, 'name', private.name_of(c.user_id), 'place', c.place, 'at', c.created_at,
    'trip_id', case when private.is_member(c.trip_id, uid) then c.trip_id end);
end $$;

-- Blocking reaches everything above -------------------------------------------------------------

create function public.block_person(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if uid = other then raise exception 'not_found'; end if;
  insert into public.blocks (blocker, blocked) values (uid, other) on conflict do nothing;
  update public.connections set state = 'ended', updated_at = now()
  where least(requester, addressee) = least(uid, other) and greatest(requester, addressee) = greatest(uid, other) and state in ('pending', 'accepted');
  delete from public.trusted_contacts where (owner = uid and contact = other) or (owner = other and contact = uid);
  delete from public.notifications where (user_id = uid and actor = other) or (user_id = other and actor = uid);
  delete from private.sightings where (viewer = uid and seen = other) or (viewer = other and seen = uid);
  update public.trip_members m set state = 'withdrawn', updated_at = now() from public.trips t
  where t.id = m.trip_id and m.state = 'requested' and ((t.organizer = uid and m.user_id = other) or (t.organizer = other and m.user_id = uid));
  perform private.hint(other, 'connections'), private.hint(uid, 'connections');
end $$;

create or replace function private.close_trip(trip uuid) returns void
language sql security definer set search_path = '' as $$ select private.stop_shares(trip, null); $$;
create or replace function private.revoke_member(trip uuid, who uuid) returns void
language sql security definer set search_path = '' as $$ select private.stop_shares(trip, who); $$;

alter table public.location_shares enable row level security;
alter table public.checkins enable row level security;
alter table public.checkin_recipients enable row level security;
alter table private.crew_positions enable row level security;
alter table private.nearby_cells enable row level security;
alter table private.sightings enable row level security;
revoke all on public.location_shares, public.checkins, public.checkin_recipients from anon, authenticated;
grant select on public.location_shares, public.checkins, public.checkin_recipients to authenticated;
create policy "Own sharing" on public.location_shares for select to authenticated using (user_id = (select auth.uid()));
create policy "Check-ins sent by or to you" on public.checkins for select to authenticated using (private.can_see_checkin(id, (select auth.uid())));
create policy "Your check-in's recipients" on public.checkin_recipients for select to authenticated using (
  user_id = (select auth.uid()) or exists (select 1 from public.checkins c where c.id = checkin_id and c.user_id = (select auth.uid())));
