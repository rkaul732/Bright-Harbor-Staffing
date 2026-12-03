-- Ocean Academy uses Personal time, Birthday, and Sick time.
alter table public.time_off_requests
  drop constraint time_off_leave_type_by_program,
  add constraint time_off_leave_type_by_program check (
    leave_type is null or
    (program_name = 'Ocean Academy' and leave_type in ('personal', 'birthday', 'sick')) or
    (program_name <> 'Ocean Academy' and leave_type in ('vacation', 'sick'))
  );
