-- A shared, authenticated check for the temporary staff password.
-- Awards and the Staff Portal call this for the currently signed-in user.
create or replace function public.staff_portal_password_reset_required()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  account auth.users%rowtype;
  temporary_password boolean;
  changed_at text := now()::text;
begin
  if current_user_id is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;

  select * into account from auth.users where id = current_user_id;
  if not found then
    raise exception 'Account not found' using errcode = '28000';
  end if;

  temporary_password := account.encrypted_password is null
    or account.encrypted_password = extensions.crypt('Bright123!', account.encrypted_password);

  -- Staffing's first-time setup uses these two markers. Mark a changed password
  -- only after comparing the actual stored hash, never based on user metadata alone.
  if not temporary_password
    and account.raw_user_meta_data->>'setup_required' = 'true'
    and account.raw_user_meta_data->>'setup_completed_at' is null
    and (account.raw_user_meta_data->>'setup_password_changed_at' is null
      or account.raw_app_meta_data->>'staffing_setup_password_changed_at' is null) then
    update auth.users
    set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
      || jsonb_build_object('setup_password_changed_at', coalesce(raw_user_meta_data->>'setup_password_changed_at', changed_at)),
        raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('staffing_setup_password_changed_at', coalesce(raw_app_meta_data->>'staffing_setup_password_changed_at', changed_at))
    where id = current_user_id;
  end if;

  return temporary_password;
end;
$$;

revoke all on function public.staff_portal_password_reset_required() from public, anon;
grant execute on function public.staff_portal_password_reset_required() to authenticated;
