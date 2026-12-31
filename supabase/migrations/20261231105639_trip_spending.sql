-- Crew spending uses integer paise and a snapshot of each expense's participants.
create table private.trip_budgets (
  trip_id uuid primary key references public.trips(id) on delete cascade,
  paise integer not null check (paise between 1 and 100000000)
);
create table private.trip_expenses (
  id uuid primary key,
  trip_id uuid not null references public.trips(id) on delete cascade,
  paid_by uuid references public.profiles(id) on delete set null,
  label text not null check (char_length(label) between 1 and 80),
  paise integer not null check (paise between 1 and 100000000),
  at timestamptz not null default now()
);
create table private.expense_shares (
  id bigint generated always as identity primary key,
  expense_id uuid not null references private.trip_expenses(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  paise integer not null check (paise >= 0),
  unique (expense_id, user_id)
);
create index on private.trip_expenses (trip_id, at desc);
alter table private.trip_budgets enable row level security;
alter table private.trip_expenses enable row level security;
alter table private.expense_shares enable row level security;
revoke all on private.trip_budgets, private.trip_expenses, private.expense_shares from public, anon, authenticated;

create function public.trip_spending(trip uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if not private.is_member(trip, uid) then raise exception 'not_found'; end if;
  return jsonb_build_object(
    'budget', (select paise from private.trip_budgets where trip_id = trip),
    'total', (select coalesce(sum(paise), 0) from private.trip_expenses where trip_id = trip),
    'expenses', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', e.id, 'label', e.label, 'paise', e.paise, 'paid_by', e.paid_by,
      'payer', p.display_name, 'at', e.at,
      'shares', (select jsonb_agg(jsonb_build_object('name', s.display_name, 'paise', split.paise, 'mine', coalesce(split.user_id = uid, false))
        order by split.id) from private.expense_shares split left join public.profiles s on s.id = split.user_id where split.expense_id = e.id)
      ) order by e.at desc, e.id), '[]') from private.trip_expenses e left join public.profiles p on p.id = e.paid_by where e.trip_id = trip)
  );
end $$;

create function public.set_trip_budget(trip uuid, budget integer) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.trips := private.own_trip(trip);
begin
  if t.status not in ('upcoming', 'active', 'completed') then raise exception 'trip_closed'; end if;
  if budget is null then
    delete from private.trip_budgets where trip_id = trip;
  else
    if budget not between 1 and 100000000 then raise exception 'bad_amount'; end if;
    insert into private.trip_budgets values (trip, budget) on conflict (trip_id) do update set paise = excluded.paise;
  end if;
  perform private.hint_trip(trip);
end $$;

create function public.add_trip_expense(trip uuid, expense uuid, title text, amount integer, split_crew boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); t public.trips; people uuid[]; n integer;
begin
  select * into t from public.trips where id = trip for update;
  if t.id is null or not private.is_member(trip, uid) then raise exception 'not_found'; end if;
  if t.status not in ('upcoming', 'active', 'completed') then raise exception 'trip_closed'; end if;
  if exists (select 1 from private.trip_expenses e where e.id = expense and e.trip_id = trip and e.paid_by = uid) then return; end if;
  if amount is null or amount not between 1 and 100000000 or coalesce(char_length(btrim(title)), 0) not between 1 and 80 then raise exception 'bad_amount'; end if;
  perform private.limit_rate('expense', 30, '1 hour');
  if (select count(*) from private.trip_expenses where trip_id = trip) >= 250 then raise exception 'expense_limit'; end if;
  if split_crew then
    select array_agg(user_id order by user_id) into people
    from public.trip_members where trip_id = trip and state = 'approved';
  else
    people := array[uid];
  end if;
  n := cardinality(people);
  insert into private.trip_expenses(id, trip_id, paid_by, label, paise) values (expense, trip, uid, btrim(title), amount);
  insert into private.expense_shares(expense_id, user_id, paise)
  select expense, person, amount / n + (case when part <= amount % n then 1 else 0 end)
  from unnest(people) with ordinality as split(person, part);
  perform private.hint_trip(trip);
end $$;

create function public.remove_trip_expense(trip uuid, expense uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me();
begin
  if not private.is_member(trip, uid) then raise exception 'not_found'; end if;
  delete from private.trip_expenses where id = expense and trip_id = trip and paid_by = uid;
  if not found then raise exception 'not_found'; end if;
  perform private.hint_trip(trip);
end $$;

revoke all on function public.trip_spending(uuid), public.set_trip_budget(uuid, integer),
  public.add_trip_expense(uuid, uuid, text, integer, boolean), public.remove_trip_expense(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.trip_spending(uuid), public.set_trip_budget(uuid, integer),
  public.add_trip_expense(uuid, uuid, text, integer, boolean), public.remove_trip_expense(uuid, uuid) to authenticated;
