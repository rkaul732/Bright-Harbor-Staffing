-- Existing requests have no recorded leave type and remain unclassified.
alter table public.time_off_requests
  add column if not exists leave_type text,
  add column if not exists start_time time,
  add column if not exists end_time time;

alter table public.time_off_requests
  add constraint time_off_leave_type_by_program check (
    leave_type is null or
    (program_name = 'Ocean Academy' and leave_type in ('personal', 'sick')) or
    (program_name <> 'Ocean Academy' and leave_type in ('vacation', 'sick'))
  ),
  add constraint time_off_hours_valid check (
    (start_time is null and end_time is null) or
    (start_time is not null and end_time is not null and
      start_date = end_date and end_time - start_time >= interval '1 hour')
  );
