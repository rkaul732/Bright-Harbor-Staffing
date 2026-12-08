-- Ocean Academy has one historical Birthday request; retain its recorded type
-- while allowing only the current choices on new authenticated requests.
begin;

alter table public.time_off_requests
  drop constraint time_off_leave_type_by_program,
  add constraint time_off_leave_type_by_program check (
    leave_type is null or
    (program_name = 'Ocean Academy' and leave_type in ('personal', 'birthday', 'sick', 'admin', 'training')) or
    (program_name <> 'Ocean Academy' and leave_type in ('vacation', 'sick', 'admin', 'training', 'personal'))
  );

create policy "current time off types for new requests"
  on public.time_off_requests
  as restrictive
  for insert
  to authenticated
  with check (
    (program_name = 'Ocean Academy' and leave_type in ('sick', 'admin', 'training', 'personal')) or
    (program_name <> 'Ocean Academy' and leave_type in ('vacation', 'sick', 'admin', 'training', 'personal'))
  );

commit;
