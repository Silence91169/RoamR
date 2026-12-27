-- Background jobs, retention, account deletion and grants.

create extension if not exists pg_net;
create extension if not exists pg_cron;

/*
 * Wakes the `jobs` edge function. Its address and secret are read from Vault
 * (names: jobs_url, jobs_secret). Until they are set, jobs wait in the table.
 */
create function private.wake_jobs() returns void
language plpgsql security definer set search_path = '' as $$
declare address text; secret text;
begin
  select decrypted_secret into address from vault.decrypted_secrets where name = 'jobs_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'jobs_secret';
  if address is null or secret is null then return; end if;
  perform net.http_post(url := address, headers := jsonb_build_object('Content-Type', 'application/json', 'x-jobs-secret', secret), body := '{}'::jsonb);
end $$;
create function private.wake_jobs_on_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.wake_jobs();
  return null;
end $$;
create trigger wake_jobs after insert on private.jobs for each statement execute function private.wake_jobs_on_insert();

/* Hands out work. A job that is not finished comes back later, up to five times. */
create function public.take_jobs() returns setof jsonb
language sql security definer set search_path = '' as $$
  with due as (
    select id from private.jobs where run_after <= now() and attempts < 5 order by id limit 50 for update skip locked
  ), taken as (
    update private.jobs j set attempts = attempts + 1, run_after = now() + make_interval(secs => 15 * power(3, attempts)) from due where j.id = due.id returning j.*
  )
  select jsonb_build_object('id', id, 'kind', kind, 'payload', payload,
    'tokens', case when kind = 'push' then (select coalesce(jsonb_agg(token), '[]') from private.push_tokens where user_id = (payload ->> 'user')::uuid) end) from taken;
$$;
create function public.finish_jobs(ids bigint[], dead_tokens text[] default '{}') returns void
language sql security definer set search_path = '' as $$
  delete from private.jobs where id = any (ids);
  delete from private.push_tokens where token = any (dead_tokens);
$$;

/* Retention. See Docs/release/privacy-and-retention.md. */
create function private.tidy() returns void
language sql security definer set search_path = '' as $$
  select private.sweep_calls();
  delete from private.crew_positions where recorded_at < now() - interval '2 hours';
  delete from private.crew_positions p where not private.share_is_on(p.trip_id, p.user_id, 'crew');
  delete from private.nearby_cells c where updated_at < now() - interval '30 minutes' or not private.share_is_on(c.trip_id, c.user_id, 'nearby');
  delete from private.sightings where at < now() - interval '1 day';
  delete from public.message_locations where expires_at < now();
  delete from public.location_shares where coalesce(stopped_at, expires_at) < now() - interval '7 days';
  delete from public.notifications where created_at < now() - interval '60 days';
  delete from public.calls where state = 'ended' and ended_at < now() - interval '90 days';
  delete from public.trip_invites where least(expires_at, coalesce(revoked_at, expires_at)) < now() - interval '30 days';
  delete from private.rate_limits where bucket < now() - interval '2 days';
  delete from private.voice_events where at < now() - interval '1 day';
  delete from private.jobs where created_at < now() - interval '1 day';
  delete from private.reports where created_at < now() - interval '2 years';
$$;
select cron.schedule('roamr-tidy', '* * * * *', 'select private.tidy()');
select cron.schedule('roamr-jobs', '* * * * *', 'select private.wake_jobs() where exists (select 1 from private.jobs where run_after <= now() and attempts < 5)');

/*
 * Deletes the account at once. Trips with other members go to whoever joined first; the
 * rest are deleted. Messages, positions, shares, contacts and calls go with the account.
 */
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.me(); t record; heir uuid;
begin
  for t in select * from public.trips where organizer = uid for update loop
    select user_id into heir from public.trip_members where trip_id = t.id and state = 'approved' and user_id <> uid order by joined_at limit 1;
    if heir is null then
      if t.cover_path is not null then insert into private.jobs (kind, payload) values ('delete_files', jsonb_build_object('paths', jsonb_build_array(t.cover_path))); end if;
      delete from public.trips where id = t.id;
    else
      perform public.make_organizer(t.id, heir);
    end if;
  end loop;
  perform private.revoke_member(trip_id, uid) from public.trip_members where user_id = uid and state = 'approved';
  perform private.finish_call(c.id, 'completed') from public.calls c join public.conversations v on v.id = c.conversation_id where c.state <> 'ended' and uid in (v.person_a, v.person_b);
  delete from auth.users where id = uid;
end $$;

-- Who may call what ------------------------------------------------------------------------------

-- Row level security policies run these as the signed-in person.
grant execute on function private.is_member(uuid, uuid), private.is_organizer(uuid, uuid), private.can_see(uuid, uuid), private.can_read_chat(uuid, uuid),
  private.can_see_checkin(uuid, uuid), private.can_see_cover(text, uuid), private.cover_trip(text) to authenticated;

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as signature, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
    and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.signature);
    if f.proname in ('take_jobs', 'finish_jobs', 'apply_voice_event') then
      execute format('grant execute on function %s to service_role', f.signature);
    elsif f.proname <> 'rls_auto_enable' then
      execute format('grant execute on function %s to authenticated', f.signature);
    end if;
  end loop;
end $$;
grant execute on function public.peek_invite(text) to anon;
