-- Accounts, connections, blocks, reports, trusted contacts and notifications.
--
-- Access model for the whole app:
--   * Clients read tables through row level security and never write to them.
--   * Every write goes through a function that checks who is calling. Those functions
--     are SECURITY DEFINER, start with private.me(), and are granted to
--     `authenticated` one by one.
--   * Tables in `private` are not reachable from the API at all.
--   * Live updates carry only "something changed" hints, never content or coordinates,
--     and each goes to one person's own channel, chosen when it is sent. Losing access
--     therefore stops live updates at once, without waiting for a socket to reconnect.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
alter default privileges in schema private revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 40),
  bio text not null default '' check (char_length(bio) <= 200),
  home_area text not null default '' check (char_length(home_area) <= 60),
  modes text[] not null default '{}' check (modes <@ array['moto', 'car', 'cycle', 'foot', 'transit']),
  created_at timestamptz not null default now()
);

create function private.new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger new_profile after insert on auth.users for each row execute function private.new_profile();

/* The caller. Fails for signed-out callers and for tokens of deleted accounts. */
create function private.me() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null or not exists (select 1 from public.profiles where id = uid) then
    raise exception 'signed_out' using errcode = '28000';
  end if;
  return uid;
end $$;

create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index on public.blocks (blocked);

create table public.connections (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  state text not null default 'pending' check (state in ('pending', 'accepted', 'declined', 'canceled', 'ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester <> addressee)
);
-- One row per pair, whoever asked first.
create unique index connections_pair on public.connections (least(requester, addressee), greatest(requester, addressee));
create index on public.connections (addressee);
create index on public.connections (requester);

create function private.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;
create function private.is_connected(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.connections
    where least(requester, addressee) = least(a, b) and greatest(requester, addressee) = greatest(a, b) and state = 'accepted'
  ) and not private.is_blocked(a, b);
$$;

create table public.trusted_contacts (
  owner uuid not null references public.profiles (id) on delete cascade,
  contact uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner, contact),
  check (owner <> contact)
);
create index on public.trusted_contacts (contact);

create table private.reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid references public.profiles (id) on delete set null,
  subject uuid references public.profiles (id) on delete set null,
  trip_id uuid,
  message_id uuid,
  reason text not null check (reason in ('harassment', 'unsafe', 'spam', 'impersonation', 'other')),
  detail text not null default '' check (char_length(detail) <= 1000),
  created_at timestamptz not null default now()
);

-- Notifications ---------------------------------------------------------------

create table public.notification_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  trip boolean not null default true,
  invite boolean not null default true,
  message boolean not null default true,
  call boolean not null default true
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('trip', 'invite', 'message', 'call')),
  title text not null,
  body text not null default '',
  /* App path that a tap opens. The screen checks access again when it loads. */
  link text not null,
  /* Unread notifications with the same key are merged. */
  key text not null,
  actor uuid references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create unique index notifications_unread_key on public.notifications (user_id, key) where read_at is null;
create index on public.notifications (user_id, created_at desc);
create index on public.notifications (actor);

create table private.push_tokens (
  token text primary key check (char_length(token) <= 200),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);
create index on private.push_tokens (user_id);

/* Work for the `jobs` edge function: pushes, removals from a voice room, file deletion. */
create table private.jobs (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('push', 'kick', 'end_room', 'delete_files')),
  payload jsonb not null,
  attempts int not null default 0,
  run_after timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on private.jobs (run_after);

create table private.rate_limits (
  key text not null,
  bucket timestamptz not null,
  hits int not null default 1,
  primary key (key, bucket)
);

create function private.limit_rate(what text, max_hits int, every interval) returns void
language plpgsql security definer set search_path = '' as $$
declare n int; slot timestamptz := date_bin(every, now(), 'epoch');
begin
  insert into private.rate_limits as r (key, bucket) values (what || ':' || (select auth.uid()), slot)
  on conflict (key, bucket) do update set hits = r.hits + 1 returning hits into n;
  if n > max_hits then raise exception 'slow_down'; end if;
end $$;

/* Tells one person's devices that something changed. `ref` is an id, never content. */
create function private.hint(to_user uuid, topic text, ref uuid default null) returns void
language sql security definer set search_path = '' as $$
  select realtime.send(jsonb_build_object('t', topic, 'id', ref), 'hint', 'user:' || to_user, true);
$$;

create policy "People hear only their own channel" on realtime.messages
  for select to authenticated using ((select realtime.topic()) = 'user:' || (select auth.uid()));

create function private.notify(to_user uuid, about text, title text, body text, link text, dedupe text, by_user uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if to_user is null or to_user = by_user or (by_user is not null and private.is_blocked(to_user, by_user)) then return; end if;
  if exists (
    select 1 from public.notification_prefs p where p.user_id = to_user
    and not case about when 'trip' then p.trip when 'invite' then p.invite when 'message' then p.message else p.call end
  ) then return; end if;
  insert into public.notifications as n (user_id, kind, title, body, link, key, actor)
  values (to_user, about, title, body, link, dedupe, by_user)
  on conflict (user_id, key) where read_at is null
  do update set title = excluded.title, body = excluded.body, created_at = now(), actor = excluded.actor;
  perform private.hint(to_user, 'notifications');
  if exists (select 1 from private.push_tokens where user_id = to_user) then
    insert into private.jobs (kind, payload)
    values ('push', jsonb_build_object('user', to_user, 'kind', about, 'title', title, 'body', body, 'link', link, 'key', dedupe));
  end if;
end $$;

create function private.name_of(who uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select display_name from public.profiles where id = who), 'A traveler');
$$;

-- Account functions -------------------------------------------------------------

create function public.save_profile(name text, about text, area text, travel_modes text[]) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); row public.profiles;
begin
  if char_length(trim(name)) = 0 then raise exception 'name_required'; end if;
  update public.profiles set display_name = left(trim(name), 40), bio = left(trim(about), 200), home_area = left(trim(area), 60),
    modes = array(select distinct unnest(travel_modes)) where id = uid returning * into row;
  return row;
end $$;

create function public.save_notification_prefs(trips boolean, invites boolean, messages boolean, calls boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notification_prefs values (private.me(), trips, invites, messages, calls)
  on conflict (user_id) do update set trip = excluded.trip, invite = excluded.invite, message = excluded.message, call = excluded.call;
end $$;

create function public.read_notifications(ids uuid[] default null) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  update public.notifications set read_at = now() where user_id = uid and read_at is null and (ids is null or id = any (ids));
  perform private.hint(uid, 'notifications');
end $$;

create function public.save_push_token(device_token text, device_platform text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- A token belongs to whoever signed in on that phone last.
  insert into private.push_tokens values (device_token, private.me(), device_platform, now())
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end $$;
create function public.remove_push_token(device_token text) returns void
language sql security definer set search_path = '' as $$
  delete from private.push_tokens where token = device_token and user_id = (select auth.uid());
$$;

create function public.respond_to_connection(other uuid, accept boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); c public.connections;
begin
  select * into c from public.connections where requester = other and addressee = uid for update;
  if c.id is null or private.is_blocked(uid, other) then raise exception 'not_found'; end if;
  if c.state <> 'pending' then return c.state; end if;
  update public.connections set state = case when accept then 'accepted' else 'declined' end, updated_at = now() where id = c.id;
  -- A decline is not announced.
  if accept then
    perform private.notify(other, 'invite', private.name_of(uid) || ' accepted your request', 'You can now message and call each other.', '/person/' || uid, 'connected:' || uid, uid);
  end if;
  perform private.hint(other, 'connections'), private.hint(uid, 'connections');
  return case when accept then 'accepted' else 'declined' end;
end $$;

/* Cancels a request that is still waiting, or ends an accepted connection. */
create function public.end_connection(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  update public.connections set state = case state when 'pending' then 'canceled' else 'ended' end, updated_at = now()
  where least(requester, addressee) = least(uid, other) and greatest(requester, addressee) = greatest(uid, other)
    and (state = 'accepted' or (state = 'pending' and requester = uid));
  if not found then return; end if;
  delete from public.trusted_contacts where (owner = uid and contact = other) or (owner = other and contact = uid);
  delete from public.notifications where user_id = other and key = 'connect:' || uid and read_at is null;
  perform private.hint(other, 'connections'), private.hint(uid, 'connections');
end $$;

create function public.unblock_person(other uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.blocks where blocker = private.me() and blocked = other;
$$;

create function public.report_person(other uuid, why text, details text default '', about_trip uuid default null, about_message uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.me();
  perform private.limit_rate('report', 20, '1 day');
  insert into private.reports (reporter, subject, trip_id, message_id, reason, detail)
  values ((select auth.uid()), other, about_trip, about_message, why, left(details, 1000));
end $$;

create function public.add_trusted_contact(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if not private.is_connected(uid, other) then raise exception 'not_connected'; end if;
  insert into public.trusted_contacts values (uid, other) on conflict do nothing;
  if found then
    perform private.notify(other, 'invite', private.name_of(uid) || ' added you as a trusted contact', 'You may hear when they arrive. You can remove yourself any time.', '/trusted', 'trusted:' || uid, uid);
  end if;
end $$;
/* Either side can end it. */
create function public.remove_trusted_contact(other uuid, theirs boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if theirs then delete from public.trusted_contacts where owner = other and contact = uid;
  else delete from public.trusted_contacts where owner = uid and contact = other; end if;
end $$;

-- Row level security --------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.blocks enable row level security;
alter table public.connections enable row level security;
alter table public.trusted_contacts enable row level security;
alter table public.notification_prefs enable row level security;
alter table public.notifications enable row level security;
alter table private.reports enable row level security;
alter table private.push_tokens enable row level security;
alter table private.jobs enable row level security;
alter table private.rate_limits enable row level security;
revoke all on public.profiles, public.blocks, public.connections, public.trusted_contacts, public.notification_prefs, public.notifications from anon, authenticated;
grant select on public.profiles, public.blocks, public.connections, public.trusted_contacts, public.notification_prefs, public.notifications to authenticated;

create policy "Own blocks" on public.blocks for select to authenticated using (blocker = (select auth.uid()));
-- A decline is not shown to the person who asked. The request just stops being listed.
create policy "Own connections" on public.connections for select to authenticated
  using ((select auth.uid()) = addressee or ((select auth.uid()) = requester and state <> 'declined'));
create policy "Own trusted contacts" on public.trusted_contacts for select to authenticated using ((select auth.uid()) in (owner, contact));
create policy "Own preferences" on public.notification_prefs for select to authenticated using (user_id = (select auth.uid()));
create policy "Own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
