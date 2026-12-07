-- Preserve Ocean Academy's separate leave choices while allowing Admin and
-- Training requests in every other program.
begin;

alter table public.time_off_requests
  drop constraint time_off_leave_type_by_program,
  add constraint time_off_leave_type_by_program check (
    leave_type is null or
    (program_name = 'Ocean Academy' and leave_type in ('personal', 'birthday', 'sick')) or
    (program_name <> 'Ocean Academy' and leave_type in ('vacation', 'sick', 'admin', 'training'))
  );

commit;
