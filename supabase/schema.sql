-- Liwa Pass minimal schema for the CURRENT Supabase project.
-- Apply once in the Supabase SQL Editor as a database owner. This script does not
-- migrate or seed visitor data. The app's admin must publish site_config before
-- locations/rewards can be validated by the secure RPCs.

create table if not exists public.site_config (
  id text primary key,
  config jsonb not null,
  updated_at timestamptz not null default now(),
  constraint site_config_singleton check (id = 'main')
);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 40),
  theme_id text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  location_id text not null,
  checked_in_at timestamptz not null default now()
);
create index if not exists check_ins_user_recent_idx
  on public.check_ins (user_id, checked_in_at desc);
create index if not exists check_ins_user_location_recent_idx
  on public.check_ins (user_id, location_id, checked_in_at desc);

create table if not exists public.reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_id text not null,
  points_spent integer not null check (points_spent > 0),
  request_id uuid not null,
  status text not null default 'pending' check (status in ('pending', 'cancelled', 'fulfilled')),
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);
create index if not exists reward_redemptions_user_recent_idx
  on public.reward_redemptions (user_id, created_at desc);
create unique index if not exists reward_redemptions_one_pending_per_user_reward_idx
  on public.reward_redemptions (user_id, reward_id) where status = 'pending';

create table if not exists public.points_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  points integer not null check (points <> 0),
  reason text not null check (reason in ('check_in', 'reward_redemption')),
  check_in_id uuid unique references public.check_ins(id) on delete cascade,
  redemption_id uuid unique references public.reward_redemptions(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (
    (reason = 'check_in' and points > 0 and check_in_id is not null and redemption_id is null)
    or
    (reason = 'reward_redemption' and points < 0 and redemption_id is not null and check_in_id is null)
  )
);
create index if not exists points_transactions_user_recent_idx
  on public.points_transactions (user_id, created_at desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true', false);
$$;

create or replace function public.create_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 40))
  on conflict (user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.create_profile_for_auth_user();
revoke all on function public.create_profile_for_auth_user() from public, anon, authenticated;

alter table public.site_config enable row level security;
alter table public.profiles enable row level security;
alter table public.check_ins enable row level security;
alter table public.points_transactions enable row level security;
alter table public.reward_redemptions enable row level security;

drop policy if exists site_config_public_read on public.site_config;
create policy site_config_public_read on public.site_config
  for select to anon, authenticated using (true);
drop policy if exists site_config_admin_write on public.site_config;
drop policy if exists site_config_admin_insert on public.site_config;
create policy site_config_admin_insert on public.site_config
  for insert to authenticated with check (public.is_admin());
drop policy if exists site_config_admin_update on public.site_config;
create policy site_config_admin_update on public.site_config
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists site_config_admin_delete on public.site_config;
create policy site_config_admin_delete on public.site_config
  for delete to authenticated using (public.is_admin());

drop policy if exists profiles_read_own on public.profiles;
create policy profiles_read_own on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists check_ins_read_own on public.check_ins;
create policy check_ins_read_own on public.check_ins
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists points_transactions_read_own on public.points_transactions;
create policy points_transactions_read_own on public.points_transactions
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists reward_redemptions_read_own on public.reward_redemptions;
create policy reward_redemptions_read_own on public.reward_redemptions
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.site_config, public.profiles, public.check_ins,
  public.points_transactions, public.reward_redemptions from anon, authenticated;
grant select on public.site_config to anon, authenticated;
grant insert, update, delete on public.site_config to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.check_ins, public.points_transactions,
  public.reward_redemptions to authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.record_check_in(p_location_id text)
returns table (check_in_id uuid, points_awarded integer, checked_in_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_config jsonb;
  v_points integer;
  v_window_days integer;
  v_check_in_id uuid;
  v_checked_in_at timestamptz;
begin
  if v_user_id is null then raise exception 'Sign in is required.' using errcode = '28000'; end if;
  if p_location_id is null or char_length(p_location_id) < 1 or char_length(p_location_id) > 160 then
    raise exception 'Invalid location.' using errcode = '22023';
  end if;

  -- Serialize awards for this user/location so concurrent requests cannot bypass the window.
  perform pg_advisory_xact_lock(hashtext(v_user_id::text), hashtext(p_location_id));
  select sc.config into v_config from public.site_config sc where sc.id = 'main';
  if v_config is null then raise exception 'The site configuration has not been published.' using errcode = 'P0001'; end if;
  v_points := (v_config #>> '{points,checkInPoints}')::integer;
  v_window_days := (v_config #>> '{points,windowDays}')::integer;
  if v_points is null or v_points <= 0 or v_window_days is null or v_window_days < 1 then
    raise exception 'Check-in settings are invalid.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from jsonb_array_elements(coalesce(v_config -> 'producers', '[]'::jsonb)) as item
    where item ->> 'id' = p_location_id and coalesce((item ->> 'published')::boolean, false)
  ) then raise exception 'This location is not currently eligible for check-in.' using errcode = '22023'; end if;
  if exists (
    select 1 from public.check_ins ci
    where ci.user_id = v_user_id and ci.location_id = p_location_id
      and ci.checked_in_at > now() - make_interval(days => v_window_days)
  ) then raise exception 'Already checked in during the eligibility window.' using errcode = '23505'; end if;

  insert into public.check_ins (user_id, location_id)
  values (v_user_id, p_location_id)
  returning id, checked_in_at into v_check_in_id, v_checked_in_at;
  insert into public.points_transactions (user_id, points, reason, check_in_id)
  values (v_user_id, v_points, 'check_in', v_check_in_id);
  return query select v_check_in_id, v_points, v_checked_in_at;
end;
$$;

create or replace function public.redeem_reward(p_reward_id text, p_request_id uuid)
returns table (redemption_id uuid, points_spent integer, redemption_status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_config jsonb;
  v_cost integer;
  v_redemption_id uuid;
  v_status text;
  v_existing_cost integer;
begin
  if v_user_id is null then raise exception 'Sign in is required.' using errcode = '28000'; end if;
  if p_reward_id is null or p_request_id is null then raise exception 'Invalid redemption request.' using errcode = '22023'; end if;
  -- Serialize a visitor's redemptions across all rewards to prevent concurrent overspending.
  perform pg_advisory_xact_lock(hashtext(v_user_id::text), hashtext('reward'));
  select rr.id, rr.points_spent, rr.status into v_redemption_id, v_existing_cost, v_status
  from public.reward_redemptions rr where rr.user_id = v_user_id and rr.request_id = p_request_id;
  if v_redemption_id is not null then
    return query select v_redemption_id, v_existing_cost, v_status;
    return;
  end if;
  select rr.id, rr.points_spent, rr.status into v_redemption_id, v_existing_cost, v_status
  from public.reward_redemptions rr
  where rr.user_id = v_user_id and rr.reward_id = p_reward_id and rr.status = 'pending'
  limit 1;
  if v_redemption_id is not null then
    return query select v_redemption_id, v_existing_cost, v_status;
    return;
  end if;

  select sc.config into v_config from public.site_config sc where sc.id = 'main';
  if v_config is null then raise exception 'The site configuration has not been published.' using errcode = 'P0001'; end if;
  select (item ->> 'points')::integer into v_cost
  from jsonb_array_elements(coalesce(v_config -> 'rewards', '[]'::jsonb)) as item
  where item ->> 'id' = p_reward_id;
  if v_cost is null or v_cost <= 0 then raise exception 'This reward is not available.' using errcode = '22023'; end if;
  if (select coalesce(sum(pt.points), 0) from public.points_transactions pt where pt.user_id = v_user_id) < v_cost then
    raise exception 'Not enough points for this reward.' using errcode = '22023';
  end if;

  insert into public.reward_redemptions (user_id, reward_id, points_spent, request_id)
  values (v_user_id, p_reward_id, v_cost, p_request_id)
  returning id, status into v_redemption_id, v_status;
  insert into public.points_transactions (user_id, points, reason, redemption_id)
  values (v_user_id, -v_cost, 'reward_redemption', v_redemption_id);
  return query select v_redemption_id, v_cost, v_status;
end;
$$;
revoke all on function public.record_check_in(text) from public, anon;
revoke all on function public.redeem_reward(text, uuid) from public, anon;
grant execute on function public.record_check_in(text) to authenticated;
grant execute on function public.redeem_reward(text, uuid) to authenticated;

-- Existing app uploads to this public asset bucket; user-generated uploads are not enabled.
insert into storage.buckets (id, name, public)
values ('site-assets', 'site-assets', true)
on conflict (id) do nothing;
drop policy if exists site_assets_public_read on storage.objects;
create policy site_assets_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'site-assets');
drop policy if exists site_assets_admin_insert on storage.objects;
create policy site_assets_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'site-assets' and public.is_admin());
drop policy if exists site_assets_admin_update on storage.objects;
create policy site_assets_admin_update on storage.objects
  for update to authenticated using (bucket_id = 'site-assets' and public.is_admin())
  with check (bucket_id = 'site-assets' and public.is_admin());
drop policy if exists site_assets_admin_delete on storage.objects;
create policy site_assets_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'site-assets' and public.is_admin());
