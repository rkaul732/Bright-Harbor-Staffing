-- Route every Thomas Normile time-off request, including Ocean Academy special
-- approvals, only to Rebecca Kaul.
begin;

do $$
declare
  tom_id uuid;
  rebecca_id uuid;
begin
  select u.id into strict tom_id
  from public.users u
  where lower(u.email) = 'tnormile@brightharbor.org';

  select u.id into strict rebecca_id
  from public.users u
  join public.admin_profiles ap on ap.user_id = u.id
  where lower(u.email) = 'rkaul@brightharbor.org'
    and u.role = 'admin'
    and ap.status = 'approved'
    and ap.is_super_admin;

  insert into public.time_off_review_assignments (requester_id, reviewer_id)
  values (tom_id, rebecca_id)
  on conflict (requester_id, reviewer_id) do nothing;

  if (select array_agg(lower(r.email) order by lower(r.email))
      from public.request_review_recipients('time-off', 'Ocean Academy', tom_id) r
  ) is distinct from array['rkaul@brightharbor.org']::text[] then
    raise exception 'Tom Normile time-off requests must route only to Rebecca Kaul';
  end if;

  if (select array_agg(lower(r.email) order by lower(r.email))
      from public.ocean_academy_special_notification_recipients(tom_id) r
  ) is distinct from array['rkaul@brightharbor.org']::text[] then
    raise exception 'Tom Normile special approval requests must route only to Rebecca Kaul';
  end if;
end;
$$;

commit;
