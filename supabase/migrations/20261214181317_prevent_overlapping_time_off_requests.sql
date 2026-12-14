-- Keep existing requests intact while rejecting new active requests that
-- overlap another pending or approved request from the same person.
create index if not exists time_off_active_user_dates_idx
  on public.time_off_requests (user_id, start_date, end_date)
  where status in ('pending_supervisor_approval', 'approved');

create or replace function public.prevent_overlapping_time_off_requests()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status not in ('pending_supervisor_approval', 'approved') then
    return new;
  end if;

  -- Serialize submissions for one person, including simultaneous browser tabs.
  perform pg_catalog.pg_advisory_xact_lock(2048, pg_catalog.hashtext(new.user_id::text));

  if exists (
    select 1
    from public.time_off_requests existing
    where existing.user_id = new.user_id
      and existing.status in ('pending_supervisor_approval', 'approved')
      and existing.start_date <= new.end_date
      and existing.end_date >= new.start_date
      and (
        new.start_time is null
        or existing.start_time is null
        or (new.start_time < existing.end_time and existing.start_time < new.end_time)
      )
  ) then
    raise exception 'time_off_request_overlap'
      using errcode = '23505',
        detail = 'An active time off request already covers this date and time.';
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.time_off_requests'::regclass
      and tgname = 'prevent_overlapping_time_off_requests_before_insert'
      and not tgisinternal
  ) then
    create trigger prevent_overlapping_time_off_requests_before_insert
      before insert on public.time_off_requests
      for each row execute function public.prevent_overlapping_time_off_requests();
  end if;
end;
$$;
