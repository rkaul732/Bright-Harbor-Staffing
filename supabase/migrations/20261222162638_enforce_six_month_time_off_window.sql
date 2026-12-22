-- Limit new staff time off requests to six calendar months from the Eastern date.
-- Existing requests and direct admin OOO entries remain valid.
create or replace function public.enforce_time_off_request_six_month_window()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  latest_request_date date := (
    (pg_catalog.now() at time zone 'America/New_York')::date + interval '6 months'
  )::date;
begin
  if new.status = 'pending_supervisor_approval'
    and (new.start_date > latest_request_date or new.end_date > latest_request_date)
  then
    raise exception 'time_off_request_outside_six_month_window'
      using errcode = '22023',
        detail = 'Time off requests may be submitted only within the next six calendar months.';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_time_off_request_six_month_window_before_insert
  on public.time_off_requests;

create trigger enforce_time_off_request_six_month_window_before_insert
  before insert on public.time_off_requests
  for each row execute function public.enforce_time_off_request_six_month_window();
