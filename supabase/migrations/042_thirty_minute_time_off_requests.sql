-- Staff in every program may request 30 minutes or more on quarter-hour
-- boundaries. Full-day and existing hourly requests keep their current data.
begin;

alter table public.time_off_requests
  drop constraint time_off_hours_valid,
  add constraint time_off_hours_valid check (
    (start_time is null and end_time is null) or
    (start_time is not null and end_time is not null and
      start_date = end_date and
      end_time - start_time >= interval '30 minutes' and
      extract(minute from start_time)::integer % 15 = 0 and
      extract(minute from end_time)::integer % 15 = 0 and
      extract(second from start_time) = 0 and
      extract(second from end_time) = 0)
  );

commit;
