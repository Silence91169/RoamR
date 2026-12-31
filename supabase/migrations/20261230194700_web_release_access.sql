-- An open trip always needs organizer approval, including when someone opens a shared link.
create function private.submit_trip_request(t public.trips, uid uuid, message text, invited boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare standing text;
begin
  if t.id is null or t.visibility <> 'discoverable' or t.organizer is null or private.is_blocked(uid, t.organizer) then
    raise exception 'not_found';
  end if;
  select state into standing from public.trip_members where trip_id = t.id and user_id = uid for update;
  if standing in ('approved', 'requested') then return standing; end if;
  if standing in ('declined', 'removed') then raise exception 'request_closed'; end if;
  if t.status <> 'upcoming' and not (invited and t.status = 'active') then raise exception 'not_upcoming'; end if;
  perform private.limit_rate('join', 30, '1 day');
  insert into public.trip_members (trip_id, user_id, state, note) values (t.id, uid, 'requested', left(message, 200))
  on conflict (trip_id, user_id) do update set state = 'requested', note = excluded.note, updated_at = now();
  perform private.notify(t.organizer, 'invite', private.name_of(uid) || ' wants to join ' || t.title,
    'Approve or decline the request.', '/trip/' || t.id, 'join:' || t.id || ':' || uid, uid);
  perform private.hint(t.organizer, 'trip', t.id);
  return 'requested';
end $$;

create or replace function public.request_to_join(trip uuid, message text default '') returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); t public.trips;
begin
  select * into t from public.trips where id = trip for update;
  return private.submit_trip_request(t, uid, message, false);
end $$;

create or replace function public.peek_invite(token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare i public.trip_invites; t public.trips; standing text; mine text;
begin
  select * into i from public.trip_invites where token_hash = extensions.digest(token, 'sha256');
  select * into t from public.trips where id = i.trip_id;
  standing := private.invite_state(i, t);
  select state into mine from public.trip_members where trip_id = t.id and user_id = (select auth.uid());
  if standing <> 'open' and not (standing = 'full' and coalesce(mine, '') in ('requested', 'approved')) then
    return jsonb_build_object('state', standing);
  end if;
  return jsonb_build_object('state', 'open', 'title', t.title, 'from', t.origin ->> 'area', 'to', t.destination ->> 'area',
    'date', t.departs_local::date, 'mode', t.mode, 'status', t.status, 'organizer', private.name_of(t.organizer),
    'going', (select count(*) from public.trip_members where trip_id = t.id and state = 'approved' and rsvp = 'going'),
    'approval_required', t.visibility = 'discoverable', 'my_state', mine,
    'trip_id', case when mine = 'approved' then t.id end);
end $$;

create or replace function public.accept_invite(token text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); i public.trip_invites; t public.trips; was text; standing text;
begin
  perform private.limit_rate('accept', 30, '1 hour');
  select * into i from public.trip_invites where token_hash = extensions.digest(token, 'sha256') for update;
  select * into t from public.trips where id = i.trip_id for update;
  select m.state into was from public.trip_members m where trip_id = t.id and user_id = uid;
  if was = 'approved' then return t.id; end if;
  standing := private.invite_state(i, t);
  if t.visibility = 'discoverable' and was = 'requested' and standing in ('open', 'full') then return null; end if;
  if standing <> 'open' then raise exception 'invite_%', standing; end if;
  if was = 'removed' or private.is_blocked(uid, t.organizer) then raise exception 'invite_invalid'; end if;
  if t.visibility = 'discoverable' then
    perform private.submit_trip_request(t, uid, '', true);
  else
    insert into public.trip_members (trip_id, user_id, state, joined_at) values (t.id, uid, 'approved', now())
    on conflict (trip_id, user_id) do update set state = 'approved', joined_at = now(), updated_at = now();
    perform private.notify(t.organizer, 'invite', private.name_of(uid) || ' joined ' || t.title,
      'They used your invite link.', '/trip/' || t.id, 'join:' || t.id || ':' || uid, uid);
    perform private.hint_trip(t.id);
  end if;
  update public.trip_invites set uses = uses + 1 where id = i.id;
  return case when t.visibility = 'invite_only' then t.id end;
end $$;

-- Keep moderator enrollment on the server. Supabase Auth must verify the mailbox first.
create table private.moderators (
  email text primary key check (email = lower(btrim(email))),
  added_at timestamptz not null default now()
);
alter table private.moderators enable row level security;
revoke all on private.moderators from public, anon, authenticated;

alter table private.reports add column reviewed_at timestamptz;
alter table private.reports add column reviewed_by uuid references public.profiles(id) on delete set null;
create index reports_open on private.reports (created_at, id) where reviewed_at is null;

create function private.is_moderator(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.moderators m on m.email = lower(u.email)
    where u.id = uid and u.email_confirmed_at is not null and not u.is_anonymous
  );
$$;

create function public.can_moderate() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_moderator(private.me());
$$;

create function public.open_reports()
returns table (id uuid, subject uuid, subject_name text, trip_id uuid, message_id uuid, reason text, detail text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_moderate() then raise exception 'not_found'; end if;
  return query select r.id, r.subject, p.display_name, r.trip_id, r.message_id, r.reason, r.detail, r.created_at
  from private.reports r left join public.profiles p on p.id = r.subject
  where r.reviewed_at is null order by r.created_at, r.id limit 50;
end $$;

create function public.review_report(report uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if not private.is_moderator(uid) then raise exception 'not_found'; end if;
  update private.reports set reviewed_at = now(), reviewed_by = uid
  where id = report and reviewed_at is null;
  if not found and not exists (select 1 from private.reports where id = report) then raise exception 'not_found'; end if;
end $$;

revoke all on function private.is_moderator(uuid), private.submit_trip_request(public.trips, uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.can_moderate(), public.open_reports(), public.review_report(uuid) from public, anon, authenticated;
grant execute on function public.can_moderate(), public.open_reports(), public.review_report(uuid) to authenticated;
