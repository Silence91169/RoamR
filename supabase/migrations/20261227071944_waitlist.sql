-- Emails collected by the website's early access form.
create table public.waitlist (
  id bigint generated always as identity primary key,
  email text not null unique
    check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'),
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

-- The website may add an email and nothing else: no reading, editing or deleting.
revoke all on public.waitlist from anon, authenticated;
grant insert (email) on public.waitlist to anon;

create policy "Website can add emails" on public.waitlist
  for insert to anon with check (true);
