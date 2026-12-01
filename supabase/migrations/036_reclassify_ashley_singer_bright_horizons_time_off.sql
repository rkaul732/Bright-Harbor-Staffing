-- Ashley's approved 12/29 request was filed before her Bright Horizons move.
-- Keep Meghan's decision and historical email audit, but move the request to
-- Bright Horizons and remove Nicole's stale in-app approval notification.
begin;

-- The submission guard forbids every program edit. Disable only this trigger
-- inside the transaction, then restore it before commit. Other triggers remain.
alter table public.time_off_requests disable trigger enforce_ocean_academy_special_approval;

do $$
declare
  target_request public.time_off_requests%rowtype;
  moved_count integer;
begin
  select t.* into target_request
  from public.time_off_requests t
  join public.users requester on requester.id = t.user_id
  where t.id = '70ebf908-af72-4513-9faa-e68d74ed0190'::uuid
    and lower(requester.email) = 'asinger@brightharbor.org';

  if not found or target_request.status <> 'approved'
    or target_request.start_date <> '2026-12-29'
    or target_request.end_date <> '2026-12-29'
    or target_request.reviewed_by is distinct from (
      select id from public.users where lower(email) = 'mcorrigan@brightharbor.org'
    ) then
    raise exception 'Ashley Singer request does not match the approved December 29 request';
  end if;

  if target_request.program_name = 'Outpatient Services' then
    update public.time_off_requests
    set program_name = 'Bright Horizons'
    where id = target_request.id;
    get diagnostics moved_count = row_count;
    if moved_count <> 1 then
      raise exception 'Ashley Singer request could not be reclassified';
    end if;
  elsif target_request.program_name <> 'Bright Horizons' then
    raise exception 'Ashley Singer request has unexpected program %', target_request.program_name;
  end if;

  insert into public.time_off_program_review_assignments (program_name, reviewer_id)
  select 'Bright Horizons', reviewer.id
  from public.users reviewer
  join public.admin_profiles ap on ap.user_id = reviewer.id and ap.status = 'approved'
  where reviewer.role = 'admin'
    and lower(reviewer.email) in ('mcorrigan@brightharbor.org', 'mharper@brightharbor.org')
    and public.reviewer_scope_includes_program('Bright Horizons', ap.program_names)
  on conflict do nothing;

  if (
    select count(*)
    from public.time_off_program_review_assignments assignment
    join public.users reviewer on reviewer.id = assignment.reviewer_id
    where assignment.program_name = 'Bright Horizons'
      and lower(reviewer.email) in ('mcorrigan@brightharbor.org', 'mharper@brightharbor.org')
  ) <> 2 then
    raise exception 'Both Bright Horizons reviewers must have completed-request access';
  end if;

  delete from public.notifications notification
  using public.users recipient
  where notification.user_id = recipient.id
    and lower(recipient.email) = 'nsullivan@brightharbor.org'
    and notification.request_kind = 'time-off'
    and notification.request_id = target_request.id;
end;
$$;

alter table public.time_off_requests enable trigger enforce_ocean_academy_special_approval;

commit;
