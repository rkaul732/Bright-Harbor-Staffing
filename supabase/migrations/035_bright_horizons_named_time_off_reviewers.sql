-- Bright Horizons is an Adult Clinical Services program with two designated
-- time-off reviewers. Keep admin self-requests on the existing Super Admin path.
begin;

do $$
begin
  if (
    select count(*)
    from public.users u
    join public.admin_profiles ap on ap.user_id = u.id and ap.status = 'approved'
    where u.role = 'admin'
      and lower(u.email) in ('mharper@brightharbor.org', 'mcorrigan@brightharbor.org')
      and public.reviewer_scope_includes_program('Bright Horizons', ap.program_names)
  ) <> 2 then
    raise exception 'Both Bright Horizons admins must be approved and assigned to the program';
  end if;
end;
$$;

create or replace function public.request_review_recipients(
  target_kind text,
  target_program text,
  target_requester_id uuid
)
returns table(user_id uuid, email text, full_name text, role text)
language sql stable security definer set search_path = public as $$
  with requester as (
    select u.role::text as role from public.users u where u.id = target_requester_id
  ), bright_horizons_route as (
    select target_kind = 'time-off' and target_program = 'Bright Horizons'
      and coalesce((select requester.role from requester), '') in ('employee', 'supervisor') as enabled
  ), bright_horizons_reviewers as (
    select u.id as user_id, u.email, u.full_name, u.role::text as role
    from public.users u
    join public.admin_profiles ap on ap.user_id = u.id and ap.status = 'approved'
    where (select enabled from bright_horizons_route)
      and u.role = 'admin'
      and u.id is distinct from target_requester_id
      and lower(u.email) in ('mharper@brightharbor.org', 'mcorrigan@brightharbor.org')
      and public.reviewer_scope_includes_program('Bright Horizons', ap.program_names)
  ), assigned_supervisor as (
    select 1
    from public.supervisor_profiles sp
    join public.users supervisor on supervisor.id = sp.user_id
    where sp.status = 'approved'
      and supervisor.role = 'supervisor'
      and public.reviewer_scope_includes_program(target_program, sp.program_names)
    limit 1
  ), base_recipients as (
    select recipient.user_id, recipient.email, recipient.full_name, recipient.role
    from public.request_review_recipients_core(
      case when target_kind = 'shift' and (select requester.role from requester) <> 'employee'
        then 'time-off' else target_kind end,
      target_program, target_requester_id
    ) recipient
    where not (select enabled from bright_horizons_route)
      and not (
        (select requester.role from requester) = 'employee'
        and exists (select 1 from assigned_supervisor)
        and recipient.role = 'admin'
      )
  ), michele_peer as (
    select michele.id as user_id, michele.email, michele.full_name,
      michele.role::text as role
    from base_recipients meghan_recipient
    join public.users meghan on meghan.id = meghan_recipient.user_id
    join public.users michele on lower(michele.email) = 'mharper@brightharbor.org'
    join public.admin_profiles michele_admin
      on michele_admin.user_id = michele.id and michele_admin.status = 'approved'
    where target_kind = 'time-off'
      and lower(meghan.email) = 'mcorrigan@brightharbor.org'
      and michele.id is distinct from target_requester_id
      and michele.role = 'admin'
  )
  select recipient.user_id, recipient.email, recipient.full_name, recipient.role
  from bright_horizons_reviewers recipient
  union
  select base.user_id, base.email, base.full_name, base.role from base_recipients base
  union
  select peer.user_id, peer.email, peer.full_name, peer.role from michele_peer peer
  order by full_name, user_id
$$;

revoke all on function public.request_review_recipients(text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.request_review_recipients(text, text, uuid)
  to service_role;

do $$
declare
  ashley_id uuid;
begin
  select id into ashley_id from public.users where lower(email) = 'asinger@brightharbor.org';
  if ashley_id is null then
    raise exception 'Bright Horizons sample employee was not found';
  end if;

  if (
    select array_agg(lower(email) order by lower(email))
    from public.request_review_recipients('time-off', 'Bright Horizons', ashley_id)
  ) is distinct from array['mcorrigan@brightharbor.org', 'mharper@brightharbor.org']::text[] then
    raise exception 'Bright Horizons time off is not routed to the two designated admins';
  end if;
end;
$$;

commit;
