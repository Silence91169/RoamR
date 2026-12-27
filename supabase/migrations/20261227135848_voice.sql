-- One-to-one and crew voice calls.
--
-- Postgres decides who may be in a call and what state it is in. LiveKit only carries the
-- audio. Two signals say whether someone is really there: a heartbeat from their app and
-- LiveKit's webhooks. Either may be late or missing, so both move people through the same
-- few states, and sweep_calls settles anything left over.

create table public.calls (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct', 'crew')),
  trip_id uuid references public.trips (id) on delete cascade,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  room text not null unique default 'r_' || replace(gen_random_uuid()::text, '-', ''),
  started_by uuid references public.profiles (id) on delete set null,
  state text not null check (state in ('ringing', 'active', 'ended')),
  /* completed, canceled, declined, missed, busy, revoked */
  end_reason text,
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz,
  check ((state = 'ended') = (ended_at is not null))
);
-- One live call per chat. This is what makes two people starting at once land in the same room.
create unique index calls_one_live on public.calls (conversation_id) where state <> 'ended';
create index on public.calls (conversation_id, created_at desc);
create index on public.calls (trip_id);
create index on public.calls (started_by);

create table public.call_participants (
  call_id uuid not null references public.calls (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  state text not null check (state in ('invited', 'joined', 'reconnecting', 'left', 'declined', 'missed', 'removed')),
  joined_at timestamptz,
  /* Last sign of life from the app or from LiveKit. */
  seen_at timestamptz,
  /* Time of the newest LiveKit event applied, so older ones that arrive late are ignored. */
  event_at timestamptz,
  primary key (call_id, user_id)
);
create index on public.call_participants (user_id, state);

create table private.voice_events (id text primary key, at timestamptz not null default now());

create function private.can_join_call(call uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.calls c join public.conversations v on v.id = c.conversation_id left join public.trips t on t.id = c.trip_id
    where c.id = call and c.state <> 'ended' and case c.kind
      when 'direct' then who in (v.person_a, v.person_b) and private.is_connected(v.person_a, v.person_b)
      else private.is_member(c.trip_id, who) and t.status in ('upcoming', 'active') end
  );
$$;

create function private.hint_call(call uuid) returns void
language sql security definer set search_path = '' as $$
  select private.hint(p, 'call', call) from public.calls c, private.chat_people(c.conversation_id) p where c.id = call;
$$;

create function private.finish_call(call uuid, why text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.calls;
begin
  update public.calls set state = 'ended', end_reason = why, ended_at = now() where id = call and state <> 'ended' returning * into c;
  if c.id is null then return; end if;
  update public.call_participants set state = case when state = 'invited' then 'missed' else 'left' end where call_id = call and state in ('invited', 'joined', 'reconnecting');
  delete from public.notifications where key = 'call:' || call and read_at is null;
  if c.kind = 'direct' and why in ('missed', 'canceled', 'busy') then
    perform private.notify(user_id, 'call', 'Missed call from ' || private.name_of(c.started_by), 'Tap to open the chat.', '/chat/' || c.conversation_id, 'missed:' || c.conversation_id, c.started_by)
    from public.call_participants where call_id = call and user_id <> c.started_by;
  end if;
  insert into private.jobs (kind, payload) values ('end_room', jsonb_build_object('room', c.room));
  perform private.hint_call(call);
end $$;

/*
 * Rings that nobody answered end after 45 seconds. People silent for 30 seconds count as
 * reconnecting, and after 60 seconds as gone. A call with nobody left ends.
 */
create function private.sweep_calls(only_call uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare c record; changed boolean;
begin
  for c in select * from public.calls where state <> 'ended' and (only_call is null or id = only_call) for update skip locked loop
    if c.state = 'ringing' then
      if c.created_at < now() - interval '45 seconds' then perform private.finish_call(c.id, 'missed'); end if;
      continue;
    end if;
    update public.call_participants set state = case when seen_at < now() - interval '60 seconds' then 'left' else 'reconnecting' end
    where call_id = c.id and ((state = 'joined' and seen_at < now() - interval '30 seconds') or (state = 'reconnecting' and seen_at < now() - interval '60 seconds'));
    changed := found;
    if not exists (select 1 from public.call_participants where call_id = c.id and state in ('joined', 'reconnecting'))
      or (c.kind = 'direct' and (select count(*) from public.call_participants where call_id = c.id and state in ('joined', 'reconnecting')) < 2) then
      perform private.finish_call(c.id, 'completed');
    elsif changed then perform private.hint_call(c.id);
    end if;
  end loop;
end $$;

create function private.in_a_call(who uuid, except_call uuid default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.call_participants p join public.calls c on c.id = p.call_id
    where p.user_id = who and c.state <> 'ended' and c.id is distinct from except_call
      and (p.state in ('joined', 'reconnecting') or (p.state = 'invited' and c.kind = 'direct' and c.state = 'ringing')));
$$;

create function private.enter_call(call uuid, who uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.call_participants (call_id, user_id, state, joined_at, seen_at) values (call, who, 'joined', now(), now())
  on conflict (call_id, user_id) do update set state = 'joined', joined_at = coalesce(call_participants.joined_at, now()), seen_at = now();
$$;

/* Returns the call as it is now. `state` is `ended` with reason `busy` when the other person is in another call. */
create function public.start_direct_call(other uuid) returns public.calls
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); chat uuid; c public.calls;
begin
  if not private.is_connected(uid, other) then raise exception 'cannot_call'; end if;
  chat := public.open_direct_chat(other);
  -- One at a time per pair, and per person, so nobody ends up in two calls. Always taken in the same order.
  perform pg_advisory_xact_lock(hashtextextended('call:' || p, 0)) from (select unnest(array[least(uid, other), greatest(uid, other)]) p order by 1) x;
  perform private.sweep_calls();
  select * into c from public.calls where conversation_id = chat and state <> 'ended';
  if c.id is not null then
    -- They are already calling you, so calling back answers it.
    if c.state = 'ringing' and c.started_by <> uid then return public.answer_call(c.id); end if;
    return c;
  end if;
  if private.in_a_call(uid) then raise exception 'already_in_call'; end if;
  perform private.limit_rate('ring', 20, '10 minutes');
  insert into public.calls (kind, conversation_id, started_by, state) values ('direct', chat, uid, 'ringing') returning * into c;
  perform private.enter_call(c.id, uid);
  insert into public.call_participants (call_id, user_id, state) values (c.id, other, 'invited');
  if private.in_a_call(other, c.id) then
    perform private.finish_call(c.id, 'busy');
    select * into c from public.calls where id = c.id;
    return c;
  end if;
  perform private.notify(other, 'call', private.name_of(uid) || ' is calling', 'Tap to answer.', '/call/' || c.id, 'call:' || c.id, uid);
  perform private.hint_call(c.id);
  return c;
end $$;

create function public.answer_call(call uuid) returns public.calls
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); c public.calls;
begin
  perform private.sweep_calls(call);
  select * into c from public.calls where id = call for update;
  if c.id is null or not private.can_read_chat(c.conversation_id, uid) then raise exception 'not_found'; end if;
  if c.state = 'ended' then return c; end if;
  if not private.can_join_call(call, uid) then raise exception 'cannot_call'; end if;
  if private.in_a_call(uid, call) then raise exception 'already_in_call'; end if;
  if c.kind = 'direct' and c.state = 'ringing' and c.started_by <> uid then
    update public.calls set state = 'active', answered_at = now() where id = call returning * into c;
  end if;
  perform private.enter_call(call, uid);
  delete from public.notifications where user_id = uid and key = 'call:' || call and read_at is null;
  perform private.hint_call(call);
  return c;
end $$;

create function public.start_crew_call(trip uuid) returns public.calls
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); chat uuid; c public.calls; t public.trips;
begin
  select * into t from public.trips where id = trip;
  if t.id is null or not private.is_member(trip, uid) then raise exception 'not_found'; end if;
  if t.status not in ('upcoming', 'active') then raise exception 'trip_closed'; end if;
  select id into chat from public.conversations where trip_id = trip;
  perform pg_advisory_xact_lock(hashtextextended('call:' || chat, 0));
  perform private.sweep_calls();
  if private.in_a_call(uid, (select id from public.calls where conversation_id = chat and state <> 'ended')) then raise exception 'already_in_call'; end if;
  select * into c from public.calls where conversation_id = chat and state <> 'ended';
  if c.id is null then
    perform private.limit_rate('ring', 20, '10 minutes');
    insert into public.calls (kind, trip_id, conversation_id, started_by, state, answered_at) values ('crew', trip, chat, uid, 'active', now()) returning * into c;
    insert into public.call_participants (call_id, user_id, state) select c.id, user_id, 'invited' from public.trip_members where trip_id = trip and state = 'approved' and user_id <> uid;
    perform private.notify_trip(trip, 'call', t.title || ': crew call', private.name_of(uid) || ' started a voice call.', '/call/' || c.id, 'call:' || c.id, uid);
  end if;
  perform private.enter_call(c.id, uid);
  perform private.hint_call(c.id);
  return c;
end $$;

/* Rings one crew member again. */
create function public.invite_to_call(call uuid, who uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); c public.calls;
begin
  select * into c from public.calls where id = call and kind = 'crew' and state = 'active';
  if c.id is null or not private.can_join_call(call, uid) or not private.can_join_call(call, who) then raise exception 'not_found'; end if;
  perform private.limit_rate('ring', 20, '10 minutes');
  insert into public.call_participants (call_id, user_id, state) values (call, who, 'invited')
  on conflict (call_id, user_id) do update set state = 'invited' where call_participants.state in ('left', 'declined', 'missed');
  perform private.notify(who, 'call', private.name_of(uid) || ' invited you to a crew call', 'Tap to join.', '/call/' || call, 'call:' || call, uid);
  perform private.hint_call(call);
end $$;

/* Decline, cancel or hang up, depending on where the caller is. Only affects the caller in a crew call. */
create function public.leave_call(call uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); c public.calls; was text;
begin
  select * into c from public.calls where id = call for update;
  select state into was from public.call_participants where call_id = call and user_id = uid;
  if c.id is null or was is null then raise exception 'not_found'; end if;
  if c.state = 'ended' then return; end if;
  update public.call_participants set state = case when was = 'invited' then 'declined' else 'left' end where call_id = call and user_id = uid;
  if c.kind = 'direct' then
    perform private.finish_call(call, case when c.state = 'active' then 'completed' when uid = c.started_by then 'canceled' else 'declined' end);
  elsif not exists (select 1 from public.call_participants where call_id = call and state in ('joined', 'reconnecting')) then
    perform private.finish_call(call, 'completed');
  else
    perform private.hint_call(call);
  end if;
end $$;

/* Sent every 10 seconds by someone in a call. Returns where they stand, so a removed person's app hangs up. */
create function public.call_heartbeat(call uuid, connected boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); p public.call_participants; before text;
begin
  if not private.can_join_call(call, uid) then return 'ended'; end if;
  select state into before from public.call_participants where call_id = call and user_id = uid;
  -- `seen_at` keeps moving only while audio is connected, so a stuck app times out.
  update public.call_participants set seen_at = case when connected then now() else seen_at end, state = case when connected then 'joined' else 'reconnecting' end
  where call_id = call and user_id = uid and state in ('joined', 'reconnecting') returning * into p;
  if before is distinct from p.state then perform private.hint_call(call); end if;
  perform private.sweep_calls(call);
  return coalesce((select x.state from public.call_participants x join public.calls c on c.id = x.call_id where x.call_id = call and x.user_id = uid and c.state <> 'ended'), 'ended');
end $$;

/* Called by the `voice` function with the caller's own token, right before it signs room access. */
create function public.voice_access(call uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); c public.calls;
begin
  perform private.limit_rate('voice', 30, '1 minute');
  select * into c from public.calls where id = call;
  if c.id is null or not private.can_join_call(call, uid)
    or not exists (select 1 from public.call_participants where call_id = call and user_id = uid and state in ('joined', 'reconnecting')) then
    raise exception 'cannot_call';
  end if;
  return jsonb_build_object('room', c.room, 'identity', uid, 'name', private.name_of(uid));
end $$;

create function public.live_call(call uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); c public.calls; chat public.conversations;
begin
  perform private.sweep_calls(call);
  select * into c from public.calls where id = call;
  if c.id is null or not private.can_read_chat(c.conversation_id, uid) then raise exception 'not_found'; end if;
  select * into chat from public.conversations where id = c.conversation_id;
  return jsonb_build_object('id', c.id, 'kind', c.kind, 'state', c.state, 'end_reason', c.end_reason, 'trip_id', c.trip_id, 'conversation_id', c.conversation_id,
    'started_by', c.started_by, 'created_at', c.created_at, 'answered_at', c.answered_at,
    'title', case when c.kind = 'crew' then (select title from public.trips where id = c.trip_id) else private.name_of(case when chat.person_a = uid then chat.person_b else chat.person_a end) end,
    'people', (select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'name', private.name_of(p.user_id), 'state', p.state) order by p.joined_at nulls last)
      from public.call_participants p where p.call_id = call));
end $$;

/* Calls that matter to the caller right now: ringing for them, or running in one of their crews. */
create function public.my_calls() returns setof jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  perform private.sweep_calls(c.id) from public.calls c join public.call_participants p on p.call_id = c.id and p.user_id = uid where c.state <> 'ended';
  return query select public.live_call(c.id) from public.calls c where c.state <> 'ended' and private.can_join_call(c.id, uid) order by c.created_at desc;
end $$;

/* LiveKit webhooks, after the edge function has checked their signature. Safe to repeat and to reorder. */
create function public.apply_voice_event(event_id text, what text, room_name text, who uuid, happened_at timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.calls;
begin
  insert into private.voice_events (id) values (event_id) on conflict do nothing;
  if not found then return; end if;
  select * into c from public.calls where room = room_name for update;
  if c.id is null then return; end if;
  if what = 'participant_joined' then
    -- Someone who lost access came back with an old token, or the call is over.
    if not private.can_join_call(c.id, who) or not exists (select 1 from public.call_participants where call_id = c.id and user_id = who and state in ('joined', 'reconnecting')) then
      insert into private.jobs (kind, payload) values ('kick', jsonb_build_object('room', c.room, 'identity', who));
      return;
    end if;
    update public.call_participants set state = 'joined', seen_at = greatest(seen_at, now()), event_at = happened_at
    where call_id = c.id and user_id = who and state in ('joined', 'reconnecting') and coalesce(event_at, 'epoch') <= happened_at;
  elsif what = 'participant_left' then
    -- They may be switching networks. sweep_calls turns this into `left` if they do not come back.
    update public.call_participants set state = 'reconnecting', event_at = happened_at
    where call_id = c.id and user_id = who and state = 'joined' and coalesce(event_at, 'epoch') <= happened_at;
  end if;
  if found then perform private.hint_call(c.id); end if;
end $$;

-- Losing access to a trip or a person also ends their part in its calls --------------------------

create or replace function private.close_trip(trip uuid) returns void
language sql security definer set search_path = '' as $$
  select private.stop_shares(trip, null);
  select private.finish_call(id, 'completed') from public.calls where trip_id = trip and state <> 'ended';
$$;
create or replace function private.revoke_member(trip uuid, who uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.calls;
begin
  perform private.stop_shares(trip, who);
  select * into c from public.calls where trip_id = trip and state <> 'ended' for update;
  if c.id is null then return; end if;
  update public.call_participants set state = 'removed' where call_id = c.id and user_id = who;
  insert into private.jobs (kind, payload) values ('kick', jsonb_build_object('room', c.room, 'identity', who));
  perform private.hint(who, 'call', c.id);
  perform private.sweep_calls(c.id);
end $$;

create function private.end_calls_between() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.state <> 'accepted' and old.state = 'accepted' then
    perform private.finish_call(c.id, 'revoked') from public.calls c join public.conversations v on v.id = c.conversation_id
    where c.state <> 'ended' and v.person_a = least(new.requester, new.addressee) and v.person_b = greatest(new.requester, new.addressee);
  end if;
  return new;
end $$;
create trigger end_calls_between after update of state on public.connections for each row execute function private.end_calls_between();

alter table public.calls enable row level security;
alter table public.call_participants enable row level security;
alter table private.voice_events enable row level security;
revoke all on public.calls, public.call_participants from anon, authenticated;
grant select on public.calls, public.call_participants to authenticated;
create policy "Calls in your chats" on public.calls for select to authenticated using (private.can_read_chat(conversation_id, (select auth.uid())));
create policy "People in calls in your chats" on public.call_participants for select to authenticated
  using (exists (select 1 from public.calls c where c.id = call_id));
