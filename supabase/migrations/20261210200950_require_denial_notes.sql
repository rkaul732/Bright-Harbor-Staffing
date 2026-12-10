-- Historical denials without a note remain readable. New or revised denials
-- must explain the decision, including updates made through the Data API.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.time_off_requests'::regclass
      and conname = 'time_off_denial_requires_note'
  ) then
    alter table public.time_off_requests
      add constraint time_off_denial_requires_note
      check (status <> 'declined' or coalesce(review_comment ~ '[^[:space:]]', false))
      not valid;
  end if;
end $$;
