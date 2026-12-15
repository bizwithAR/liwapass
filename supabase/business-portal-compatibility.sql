-- Liwa Pass compatibility layer for the already-migrated active database.
-- Target observed: project stltrbuwtbdhvgtfqohh, migration liwa_business_portal.
-- Existing partner rewards live in public.rewards and public.redemptions; this file
-- aliases those objects for the integrated app and MUST NOT create a second ledger.
-- Review this file before applying. It is additive and does not alter visitor rows.

begin;

-- Fail early if this is run against the newer, incompatible business_rewards schema
-- or against a project missing the original atomic visitor/partner RPCs.
do $$
begin
  if to_regclass('public.businesses') is null
     or to_regclass('public.business_locations') is null
     or to_regclass('public.business_checkin_codes') is null
     or to_regclass('public.business_invitations') is null
     or to_regclass('public.rewards') is null
     or to_regclass('public.redemptions') is null
     or to_regclass('public.check_ins') is null
     or to_regclass('public.reward_redemptions') is null
     or to_regclass('public.points_transactions') is null then
    raise exception 'Compatibility migration stopped: expected existing Liwa Pass business and visitor tables are missing.';
  end if;
  if to_regprocedure('public.create_business(text,jsonb,jsonb)') is null
     or to_regprocedure('public.record_business_checkin(text)') is null
     or to_regprocedure('public.owns_business(uuid)') is null
     or to_regprocedure('public.is_admin()') is null then
    raise exception 'Compatibility migration stopped: expected existing atomic partner RPCs are missing.';
  end if;
  if exists (
    select 1 from pg_catalog.pg_class c
    where c.oid = to_regclass('public.business_rewards') and c.relkind <> 'v'
  ) then
    raise exception 'Compatibility migration stopped: public.business_rewards is not a compatibility view.';
  end if;
end;
$$;

-- Partner aliases over the existing tables. The read views explicitly scope rows
-- through owns_business(); the simple rewards alias remains automatically updatable.
create or replace view public.business_rewards
with (security_invoker = true) as
  select r.id, r.business_id, r.name, r.description, r.image_url,
         r.points_required, r.quantity_available, r.quantity_redeemed,
         r.status, r.valid_until, r.created_at, r.updated_at
  from public.rewards r;

create or replace view public.business_checkins
with (security_barrier = true) as
  select ci.id, ci.business_id, ci.user_id as visitor_id,
         coalesce(pt.points, 0) as points_awarded,
         'successful'::text as status,
         ci.checked_in_at as created_at
  from public.check_ins ci
  left join public.points_transactions pt
    on pt.check_in_id = ci.id and pt.reason = 'check_in'
  where ci.business_id is not null and public.owns_business(ci.business_id);

create or replace view public.business_redemptions
with (security_barrier = true) as
  select rd.id, rd.business_id, rd.reward_id,
         coalesce(r.name, 'Reward') as reward_name,
         rd.visitor_id, rd.points_spent, rd.status,
         rd.redeemed_at, rd.completed_at
  from public.redemptions rd
  left join public.rewards r on r.id = rd.reward_id
  where rd.business_id is not null and public.owns_business(rd.business_id);

-- Public directory projection contains no owner, email or phone fields.
create or replace view public.public_businesses
with (security_barrier = true) as
  select b.id, b.name, b.category, b.short_description, b.description,
         b.logo_url, b.cover_image_url,
         loc.address, loc.area, loc.emirate, loc.latitude, loc.longitude
  from public.businesses b
  left join lateral (
    select l.address, l.area, l.emirate, l.latitude, l.longitude
    from public.business_locations l
    where l.business_id = b.id
    order by l.created_at
    limit 1
  ) loc on true
  where b.status = 'active';

-- Alias the existing public catalogue; redemptions still run through the existing
-- public.rewards table and public.redeem_reward points-ledger function.
create or replace view public.public_business_rewards
with (security_barrier = true) as
  select id, business_id, business_name, name, description, image_url,
         points_required, quantity_available, quantity_redeemed,
         valid_until, created_at
  from public.business_public_rewards;

revoke all on public.business_rewards, public.business_checkins,
  public.business_redemptions, public.public_businesses,
  public.public_business_rewards from public, anon, authenticated;
grant select on public.business_rewards to authenticated;
-- The existing RLS policies restrict these table privileges to the owning partner.
-- Do not grant quantity_redeemed: the redemption RPC alone changes redeemed stock.
grant insert (business_id, name, description, image_url, points_required,
  quantity_available, status, valid_until) on public.rewards to authenticated;
grant update (name, description, image_url, points_required, quantity_available,
  status, valid_until, updated_at) on public.rewards to authenticated;
grant insert (business_id, name, description, image_url, points_required,
  quantity_available, status, valid_until) on public.business_rewards to authenticated;
grant update (name, description, image_url, points_required, quantity_available,
  status, valid_until, updated_at) on public.business_rewards to authenticated;
grant select on public.business_checkins, public.business_redemptions to authenticated;
grant select on public.public_businesses, public.public_business_rewards to anon, authenticated;

-- The admin portal reads business and invitation metadata through RLS.
alter table public.business_invitations enable row level security;
alter table public.businesses enable row level security;
drop policy if exists invitations_admin_read on public.business_invitations;
create policy invitations_admin_read on public.business_invitations
  for select to authenticated using (public.is_admin());
grant select on public.business_invitations to authenticated;
drop policy if exists businesses_admin_read on public.businesses;
create policy businesses_admin_read on public.businesses
  for select to authenticated using (public.is_admin());
grant select on public.businesses to authenticated;

-- Admin invitation management. Plaintext codes are returned once; only SHA-256
-- hashes are stored, matching the existing verify_invitation RPC.
create or replace function public.admin_create_business_invitation(p_days integer default 30)
returns text language plpgsql security definer
set search_path = '' as $$
declare
  v_hex text;
  v_code text;
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  v_hex := upper(encode(extensions.gen_random_bytes(4), 'hex'));
  v_code := 'LIWA-' || substr(v_hex, 1, 4) || '-' || substr(v_hex, 5, 4);
  insert into public.business_invitations (code_hash, expires_at)
  values (
    encode(extensions.digest(v_code, 'sha256'), 'hex'),
    now() + make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))
  );
  return v_code;
end;
$$;

create or replace function public.admin_revoke_business_invitation(p_id uuid)
returns void language plpgsql security definer
set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  update public.business_invitations
     set is_active = false
   where id = p_id and used_at is null;
end;
$$;

create or replace function public.admin_set_business_status(p_id uuid, p_status text)
returns void language plpgsql security definer
set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only.' using errcode = '42501';
  end if;
  if p_status not in ('active', 'suspended') then
    raise exception 'Invalid status.' using errcode = '22023';
  end if;
  update public.businesses
     set status = p_status, updated_at = now()
   where id = p_id;
end;
$$;

-- Visitor scanner adapters. The underlying RPCs perform the existing signed-in
-- checks, duplicate-window validation, and points-ledger writes.
create or replace function public.lookup_business_by_token(p_token text)
returns table (business_id uuid, name text, area text, emirate text)
language sql stable security definer set search_path = '' as $$
  select b.id, b.name, l.area, l.emirate
  from public.business_checkin_codes c
  join public.businesses b on b.id = c.business_id
  left join public.business_locations l on l.id = c.location_id
  where c.secure_token = p_token and c.is_active and b.status = 'active'
  limit 1;
$$;

create or replace function public.record_business_check_in(p_token text)
returns table (check_in_id uuid, points_awarded integer, checked_in_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  return query
    select result.check_in_id, result.points_awarded, result.checked_in_at
    from public.record_business_checkin(p_token) as result;
end;
$$;

revoke all on function public.admin_create_business_invitation(integer),
  public.admin_revoke_business_invitation(uuid),
  public.admin_set_business_status(uuid, text),
  public.lookup_business_by_token(text),
  public.record_business_check_in(text) from public, anon;
grant execute on function public.admin_create_business_invitation(integer),
  public.admin_revoke_business_invitation(uuid),
  public.admin_set_business_status(uuid, text) to authenticated;
grant execute on function public.lookup_business_by_token(text) to anon, authenticated;
grant execute on function public.record_business_check_in(text) to authenticated;

commit;
