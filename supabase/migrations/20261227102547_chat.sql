-- Direct and crew chat.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct', 'trip')),
  trip_id uuid unique references public.trips (id) on delete cascade,
  person_a uuid references public.profiles (id) on delete cascade,
  person_b uuid references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((kind = 'trip' and trip_id is not null and person_a is null and person_b is null) or (kind = 'direct' and trip_id is null and person_a < person_b)),
  unique (person_a, person_b)
);
create index on public.conversations (person_b);

create table public.messages (
  /* Chosen by the client, so a retry is recognised. */
  id uuid primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender uuid references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('text', 'trip', 'location', 'system')),
  body text not null default '' check (char_length(body) <= 2000),
  trip_id uuid references public.trips (id) on delete set null,
  /* Order within a conversation, given by the server. */
  seq bigint generated always as identity,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index on public.messages (conversation_id, seq desc);
create index on public.messages (sender);
create index on public.messages (trip_id);

/* A place someone chose to send. Kept apart so it can expire. */
create table public.message_locations (
  message_id uuid primary key references public.messages (id) on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  expires_at timestamptz not null
);

create table public.conversation_settings (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read bigint not null default 0,
  muted boolean not null default false,
  primary key (conversation_id, user_id)
);
create index on public.conversation_settings (user_id);

create function private.trip_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.conversations (kind, trip_id) values ('trip', new.id) on conflict do nothing;
  return new;
end $$;
create trigger trip_conversation after insert on public.trips for each row execute function private.trip_conversation();

create function private.can_read_chat(chat uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c where c.id = chat and (who in (c.person_a, c.person_b) or (c.kind = 'trip' and private.is_member(c.trip_id, who))));
$$;
create function private.can_write_chat(chat uuid, who uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.conversations c where c.id = chat
    and ((who in (c.person_a, c.person_b) and private.is_connected(c.person_a, c.person_b)) or (c.kind = 'trip' and private.is_member(c.trip_id, who))));
$$;
create function private.chat_people(chat uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select unnest(array[person_a, person_b]) from public.conversations where id = chat and kind = 'direct'
  union all
  select m.user_id from public.conversations c join public.trip_members m on m.trip_id = c.trip_id and m.state = 'approved' where c.id = chat;
$$;

create function public.open_direct_chat(other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); chat uuid;
begin
  if not private.is_connected(uid, other) then raise exception 'not_connected'; end if;
  insert into public.conversations (kind, person_a, person_b) values ('direct', least(uid, other), greatest(uid, other)) on conflict (person_a, person_b) do nothing;
  select id into chat from public.conversations where person_a = least(uid, other) and person_b = greatest(uid, other);
  return chat;
end $$;

create function public.send_message(message_id uuid, chat uuid, message_kind text, text_body text default '', about_trip uuid default null, lat double precision default null, lng double precision default null)
returns public.messages language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); m public.messages; c public.conversations; title text;
begin
  if not private.can_write_chat(chat, uid) then raise exception 'cannot_send'; end if;
  select * into m from public.messages where id = message_id;
  if m.id is not null then
    if m.sender = uid and m.conversation_id = chat then return m; end if;
    raise exception 'bad_message';
  end if;
  if message_kind not in ('text', 'trip', 'location') or (message_kind = 'text' and char_length(trim(text_body)) = 0) then raise exception 'bad_message'; end if;
  if message_kind = 'trip' and not exists (select 1 from public.trips t where t.id = about_trip and (private.is_member(t.id, uid) or private.can_find(t, uid))) then raise exception 'not_found'; end if;
  perform private.limit_rate('message', 60, '1 minute');
  insert into public.messages (id, conversation_id, sender, kind, body, trip_id)
  values (message_id, chat, uid, message_kind, trim(text_body), case when message_kind = 'trip' then about_trip end)
  on conflict (id) do nothing returning * into m;
  if m.id is null then
    -- Two copies of the same send arrived together.
    select * into m from public.messages where id = message_id and sender = uid and conversation_id = chat;
    return m;
  end if;
  if message_kind = 'location' then
    if lat is null or lng is null then raise exception 'bad_place'; end if;
    insert into public.message_locations values (m.id, lat, lng, now() + interval '1 hour');
  end if;
  insert into public.conversation_settings (conversation_id, user_id, last_read) values (chat, uid, m.seq)
  on conflict (conversation_id, user_id) do update set last_read = greatest(conversation_settings.last_read, excluded.last_read);
  select * into c from public.conversations where id = chat;
  title := coalesce((select t.title from public.trips t where t.id = c.trip_id), private.name_of(uid));
  -- The notification says who wrote, never what.
  perform private.notify(p, 'message', title, case when c.kind = 'trip' then private.name_of(uid) || ' sent a message' else 'New message' end, '/chat/' || chat, 'chat:' || chat, uid)
  from private.chat_people(chat) p
  where not exists (select 1 from public.conversation_settings s where s.conversation_id = chat and s.user_id = p and s.muted);
  perform private.hint(p, 'chat', chat) from private.chat_people(chat) p;
  return m;
end $$;

/* You can delete your own message; a trip's organizer can delete any message in its chat. */
create function public.delete_message(message uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); chat uuid;
begin
  update public.messages m set body = '', trip_id = null, deleted_at = now() from public.conversations c
  where m.id = message and c.id = m.conversation_id and m.deleted_at is null and m.kind <> 'system'
    and (m.sender = uid or (c.kind = 'trip' and private.is_organizer(c.trip_id, uid)))
  returning m.conversation_id into chat;
  if chat is null then return; end if;
  delete from public.message_locations where message_id = message;
  perform private.hint(p, 'chat', chat) from private.chat_people(chat) p;
end $$;

create function public.mark_read(chat uuid, up_to bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if not private.can_read_chat(chat, uid) then raise exception 'not_found'; end if;
  insert into public.conversation_settings (conversation_id, user_id, last_read) values (chat, uid, up_to)
  on conflict (conversation_id, user_id) do update set last_read = greatest(conversation_settings.last_read, excluded.last_read);
  update public.notifications set read_at = now() where user_id = uid and key = 'chat:' || chat and read_at is null;
  perform private.hint(uid, 'chats');
end $$;

create function public.mute_chat(chat uuid, mute boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if not private.can_read_chat(chat, uid) then raise exception 'not_found'; end if;
  insert into public.conversation_settings (conversation_id, user_id, muted) values (chat, uid, mute)
  on conflict (conversation_id, user_id) do update set muted = excluded.muted;
end $$;

create function public.my_chats() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  return query
  select jsonb_build_object('id', c.id, 'kind', c.kind, 'trip_id', c.trip_id, 'trip_status', t.status,
    'person', case when c.kind = 'direct' then o.other end,
    'title', case when c.kind = 'trip' then coalesce(nullif(t.title, ''), 'Untitled trip') else private.name_of(o.other) end,
    'muted', coalesce(s.muted, false), 'can_send', private.can_write_chat(c.id, uid),
    'last_read', coalesce(s.last_read, 0),
    'last', case when m.id is not null then jsonb_build_object('kind', m.kind, 'body', left(m.body, 120), 'sender', m.sender, 'name', private.name_of(m.sender), 'at', m.created_at, 'deleted', m.deleted_at is not null) end,
    'unread', (select count(*) from public.messages u where u.conversation_id = c.id and u.seq > coalesce(s.last_read, 0) and u.sender is distinct from uid and u.deleted_at is null
      and not exists (select 1 from public.blocks b where b.blocker = uid and b.blocked = u.sender)))
  from public.conversations c
  left join public.trips t on t.id = c.trip_id
  left join public.conversation_settings s on s.conversation_id = c.id and s.user_id = uid
  cross join lateral (select case when c.person_a = uid then c.person_b else c.person_a end as other) o
  left join lateral (select * from public.messages x where x.conversation_id = c.id
    and not exists (select 1 from public.blocks b where b.blocker = uid and b.blocked = x.sender) order by x.seq desc limit 1) m on true
  where (uid in (c.person_a, c.person_b) and not exists (select 1 from public.blocks b where b.blocker = uid and b.blocked = o.other))
    or (c.kind = 'trip' and t.status <> 'draft' and private.is_member(c.trip_id, uid))
  order by coalesce(m.created_at, c.created_at) desc limit 100;
end $$;

alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.message_locations enable row level security;
alter table public.conversation_settings enable row level security;
revoke all on public.conversations, public.messages, public.message_locations, public.conversation_settings from anon, authenticated;
grant select on public.conversations, public.messages, public.message_locations, public.conversation_settings to authenticated;

create policy "People in a chat" on public.conversations for select to authenticated using (private.can_read_chat(id, (select auth.uid())));
-- In a crew chat, a person you blocked keeps talking to the others, but you do not see it.
create policy "Messages in your chats" on public.messages for select to authenticated using (
  private.can_read_chat(conversation_id, (select auth.uid()))
  and not exists (select 1 from public.blocks b where b.blocker = (select auth.uid()) and b.blocked = sender)
);
create policy "Places in messages you can read, for an hour" on public.message_locations for select to authenticated
  using (expires_at > now() and exists (select 1 from public.messages m where m.id = message_id));
create policy "Own chat settings" on public.conversation_settings for select to authenticated using (user_id = (select auth.uid()));
