-- Fix SQLSTATE 42702 in the authenticated partner check-in RPC.
-- The target alias disambiguates the RETURNING column from the RETURNS TABLE output variable.
-- All auth, eligibility, duplicate-window, atomic points-award, and grants behavior is preserved.
create or replace function public.record_businesscheckin(p_token text)
returns table(check_in_id uuid, points_awarded integer, checked_in_at timestamp with time zone)
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_business_id uuid;
  v_location_id uuid;
  v_points integer;
  v_window_days integer;
  v_config jsonb;
  v_check_in_id uuid;
  v_checked_in_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Sign in is required.' using errcode = '28000';
  end if;

  select c.business_id, c.location_id into v_business_id, v_location_id
  from public.business_checkin_codes c
  join public.businesses b on b.id = c.business_id
  where c.secure_token = p_token and c.is_active and b.status = 'active';
  if v_business_id is null then
    raise exception 'This business check-in code is not active.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(v_user_id::text), pg_catalog.hashtext(v_business_id::text)
  );
  select sc.config into v_config from public.site_config sc where sc.id = 'main';
  if v_config is null then
    raise exception 'The site configuration has not been published. No check-in or points were recorded.' using errcode = 'P0001';
  end if;
  v_points := nullif(v_config #>> '{points,checkInPoints}', '')::integer;
  v_window_days := nullif(v_config #>> '{points,windowDays}', '')::integer;
  if v_points is null or v_points <= 0 or v_window_days is null or v_window_days < 1 then
    raise exception 'Check-in settings are invalid. No check-in or points were recorded.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.check_ins ci
    where ci.user_id = v_user_id and ci.business_id = v_business_id
      and ci.checked_in_at > now() - make_interval(days => v_window_days)
  ) then
    raise exception 'Already checked in at this business during the eligibility window.' using errcode = '23505';
  end if;

  insert into public.check_ins as ci (user_id, location_id, business_id)
  values (v_user_id, v_location_id::text, v_business_id)
  returning ci.id, ci.checked_in_at into v_check_in_id, v_checked_in_at;
  insert into public.points_transactions (user_id, points, reason, check_in_id)
  values (v_user_id, v_points, 'check_in', v_check_in_id);
  return query select v_check_in_id, v_points, v_checked_in_at;
end;
$function$;

-- Keep the internal security-definer helper unavailable to anon/PUBLIC callers.
revoke all on function public.record_businesscheckin(text) from public, anon;
grant execute on function public.record_businesscheckin(text) to authenticated;
