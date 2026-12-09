-- Keep legacy broadcast profile notices visible only to the designated reviewers.
-- New profile notices are addressed to those reviewers individually by the app.
create policy "staff profile review notices limited to designated reviewers"
on public.notifications
as restrictive
for select
to authenticated
using (
  title not in (
    'Staff profile ready for review',
    'Program change ready for review'
  )
  or exists (
    select 1
    from public.users as reviewer
    join public.admin_profiles as admin_profile
      on admin_profile.user_id = reviewer.id
    where reviewer.id = (select auth.uid())
      and lower(reviewer.email) in (
        'rkaul@brightharbor.org',
        'jmwoodward@brightharbor.org',
        'kwolf@brightharbor.org'
      )
      and reviewer.role = 'admin'
      and admin_profile.status = 'approved'
  )
);
