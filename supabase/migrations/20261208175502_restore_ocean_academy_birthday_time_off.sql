-- Restore Birthday as an Ocean Academy option. The table constraint already
-- permits it; this updates the insert policy for new requests.
alter policy "current time off types for new requests"
  on public.time_off_requests
  to authenticated
  with check (
    leave_type is null or
    (program_name = 'Ocean Academy' and leave_type in ('sick', 'admin', 'training', 'personal', 'birthday')) or
    (program_name <> 'Ocean Academy' and leave_type in ('vacation', 'sick', 'admin', 'training', 'personal'))
  );
