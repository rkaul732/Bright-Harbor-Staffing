-- Keep completed Ocean Academy employee requests in Tom Normile's admin queue.
-- The final reviewer check still requires his current Ocean Academy assignment.
create or replace function public.current_reviewable_time_off_request_ids()
returns uuid[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(t.id order by t.created_at desc), '{}'::uuid[])
  from public.time_off_requests t
  where (
      t.status = 'pending_supervisor_approval'
      or (
        t.status in ('approved', 'declined')
        and (
          exists (
            select 1 from public.time_off_review_assignments assignment
            where assignment.requester_id = t.user_id and assignment.reviewer_id = auth.uid()
          )
          or exists (
            select 1 from public.time_off_program_review_assignments assignment
            where assignment.program_name = t.program_name and assignment.reviewer_id = auth.uid()
          )
          or (
            t.program_name = 'Ocean Academy'
            and auth.uid() = (
              select id from public.users where lower(email) = 'tnormile@brightharbor.org'
            )
            and exists (
              select 1 from public.users requester
              where requester.id = t.user_id and requester.role = 'employee'
            )
          )
          or (
            auth.uid() = (select id from public.users where lower(email) = 'mharper@brightharbor.org')
            and exists (
              select 1 from public.users meghan
              where lower(meghan.email) = 'mcorrigan@brightharbor.org'
                and (
                  exists (
                    select 1 from public.time_off_review_assignments assignment
                    where assignment.requester_id = t.user_id and assignment.reviewer_id = meghan.id
                  )
                  or exists (
                    select 1 from public.time_off_program_review_assignments assignment
                    where assignment.program_name = t.program_name and assignment.reviewer_id = meghan.id
                  )
                )
            )
          )
        )
      )
    )
    and case when t.special_approval_requested
      then t.program_name = 'Ocean Academy' and public.current_reviewer_can_decide_ocean_special(t.user_id)
      else public.current_reviewer_can_decide_time_off(t.user_id, t.program_name)
    end
$$;

revoke all on function public.current_reviewable_time_off_request_ids() from public, anon;
grant execute on function public.current_reviewable_time_off_request_ids() to authenticated;
