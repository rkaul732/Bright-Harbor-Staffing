-- Admin-added OOO entries intentionally have no leave type. Keep those inserts
-- valid while excluding Birthday from newly typed Ocean Academy requests.
alter policy "current time off types for new requests"
  on public.time_off_requests
  to authenticated
  with check (
    leave_type is null or
    (program_name = 'Ocean Academy' and leave_type in ('sick', 'admin', 'training', 'personal')) or
    (program_name <> 'Ocean Academy' and leave_type in ('vacation', 'sick', 'admin', 'training', 'personal'))
  );
