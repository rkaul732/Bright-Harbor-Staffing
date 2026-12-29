-- These named staff members schedule their own time off. Their requests still
-- obey program access, date limits, duplicate detection, and conflict notices.
begin;

create table if not exists public.time_off_self_schedulers (
  user_id uuid primary key references public.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);

alter table public.time_off_self_schedulers enable row level security;
revoke all on table public.time_off_self_schedulers from public, anon, authenticated;
grant select, insert, delete on table public.time_off_self_schedulers to service_role;

insert into public.time_off_self_schedulers (user_id)
select u.id
from public.users u
where lower(u.email) in (
  'gdelpizzo@brightharbor.org',
  'mmanganello@brightharbor.org',
  'lreinwald@brightharbor.org',
  'tmolhem@brightharbor.org',
  'rjohnson@brightharbor.org',
  'kgreene@brightharbor.org',
  'tnormile@brightharbor.org',
  'ttrageser@brightharbor.org',
  'kveith@brightharbor.org',
  'kwolf@brightharbor.org',
  'tmccann@brightharbor.org',
  'kmoulton@brightharbor.org',
  'mcorrigan@brightharbor.org',
  'mharper@brightharbor.org',
  'kchiarello@brightharbor.org'
)
on conflict (user_id) do nothing;

create or replace function public.is_time_off_self_scheduler(requester_id uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.time_off_self_schedulers s
    where s.user_id = requester_id
  )
$$;

revoke all on function public.is_time_off_self_scheduler(uuid)
  from public, anon, authenticated;
grant execute on function public.is_time_off_self_scheduler(uuid) to service_role;

create or replace function public.auto_approve_self_scheduled_time_off()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.status = 'pending_supervisor_approval'
    and public.is_time_off_self_scheduler(new.user_id)
  then
    new.status := 'approved';
    new.reviewed_by := new.user_id;
    new.reviewed_at := pg_catalog.now();
    new.review_comment := 'Scheduled directly by the requester; no approval required.';
  end if;

  return new;
end;
$$;

revoke all on function public.auto_approve_self_scheduled_time_off()
  from public, anon, authenticated;

-- This trigger name sorts after the existing date, Ocean Academy, and overlap
-- BEFORE INSERT triggers, so those safeguards inspect the pending request first.
drop trigger if exists self_schedule_named_admin_time_off_before_insert
  on public.time_off_requests;
create trigger self_schedule_named_admin_time_off_before_insert
  before insert on public.time_off_requests
  for each row execute function public.auto_approve_self_scheduled_time_off();

-- Assigned reviewers must not be able to revise a self-scheduled decision.
create or replace function public.current_reviewer_can_decide_time_off(
  requester_id uuid,
  target_program text
)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select not public.is_time_off_self_scheduler(requester_id)
    and public.current_app_role() in ('supervisor', 'admin')
    and exists (
      select 1
      from public.request_review_recipients('time-off', target_program, requester_id) recipient
      where recipient.user_id = auth.uid()
    )
$$;

revoke all on function public.current_reviewer_can_decide_time_off(uuid, text)
  from public, anon;
grant execute on function public.current_reviewer_can_decide_time_off(uuid, text)
  to authenticated;

-- Bring existing future pending requests into the same rule and clear their
-- stale in-app approval notices. Previously sent email cannot be recalled.
with self_scheduled as (
  update public.time_off_requests r
  set status = 'approved',
      reviewed_by = r.user_id,
      reviewed_at = pg_catalog.now(),
      review_comment = 'Scheduled directly by the requester; no approval required.'
  where r.user_id in (select s.user_id from public.time_off_self_schedulers s)
    and r.status = 'pending_supervisor_approval'
    and r.end_date >= (pg_catalog.now() at time zone 'America/New_York')::date
  returning r.id
)
delete from public.notifications n
using self_scheduled s
where n.request_kind = 'time-off'
  and n.request_id = s.id
  and n.title in ('Time off approval needed', 'Ocean Academy special approval needed');

commit;
