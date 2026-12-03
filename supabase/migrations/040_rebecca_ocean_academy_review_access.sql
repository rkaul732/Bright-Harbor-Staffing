-- Helen may review this one pending Ocean Academy request from Rebecca.
-- Other Super Admin requests retain their existing access and routing.
begin;

create policy "Helen reads Rebecca Ocean Academy December 4 request"
on public.time_off_requests for select to authenticated
using (
  id = 'bdce2953-66f5-4232-a694-cdeba997a1b7'::uuid
  and user_id = '1f511527-3cf1-4341-89c2-1dfd6909611e'::uuid
  and program_name = 'Ocean Academy'
  and start_date = '2026-12-04'::date
  and end_date = '2026-12-04'::date
  and (select auth.uid()) = '26c61e43-4291-4554-b5a7-a63025ba5ca8'::uuid
);

insert into public.notifications (user_id, role, title, body, request_kind, request_id)
select '26c61e43-4291-4554-b5a7-a63025ba5ca8'::uuid, 'supervisor',
  'Time off approval needed',
  'Rebecca Kaul submitted a time off request for Ocean Academy on December 4.',
  'time-off', t.id
from public.time_off_requests t
where t.id = 'bdce2953-66f5-4232-a694-cdeba997a1b7'::uuid
  and t.user_id = '1f511527-3cf1-4341-89c2-1dfd6909611e'::uuid
  and t.program_name = 'Ocean Academy'
  and t.start_date = '2026-12-04'::date
  and t.end_date = '2026-12-04'::date
  and t.status = 'pending_supervisor_approval'
on conflict do nothing;

do $$
begin
  if not exists (
    select 1 from public.time_off_requests t
    where t.id = 'bdce2953-66f5-4232-a694-cdeba997a1b7'::uuid
      and t.user_id = '1f511527-3cf1-4341-89c2-1dfd6909611e'::uuid
      and t.program_name = 'Ocean Academy'
      and t.start_date = '2026-12-04'::date
      and t.end_date = '2026-12-04'::date
      and t.status = 'pending_supervisor_approval'
  ) then
    raise exception 'The authorized Ocean Academy request is no longer pending';
  end if;
end;
$$;

commit;
