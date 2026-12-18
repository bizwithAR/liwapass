-- Liwa Pass · Partner (business) portal
-- LEGACY BOOTSTRAP ONLY: this standalone schema is not the compatibility migration
-- for the already-migrated active project. Review business-portal-compatibility.sql
-- for that project; do not apply this file there.
--
-- The portal lives in the same Supabase project as the visitor app and uses the SAME
-- tables for visits and points: partner check-ins are rows in public.check_ins and
-- public.points_transactions, and partner reward redemptions are rows in
-- public.reward_redemptions. Visitors therefore see partner activity in My Pass with no extra work.
-- Partner check-ins are stored with location_id = 'biz:<business id>'.

create extension if not exists pgcrypto with schema extensions;

/* ------------------------------------------------------------------ */
/* Tables                                                              */
/* ------------------------------------------------------------------ */

create table if not exists public.business_invitations (
  id uuid primary key default gen_random_uuid(),
  code_hash text unique not null,
  is_active boolean not null default true,
  used_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text,
  short_description text,
  description text,
  email text,
  phone text,
  website text,
  logo_url text,
  cover_image_url text,
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.business_locations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text,
  address text,
  area text,
  emirate text,
  latitude numeric,
  longitude numeric,
  opening_hours jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.business_checkin_codes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  location_id uuid references public.business_locations(id) on delete set null,
  secure_token text unique not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.business_rewards (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  description text,
  image_url text,
  points_required integer not null check (points_required > 0),
  quantity_available integer not null check (quantity_available >= 0),
  quantity_redeemed integer not null default 0 check (quantity_redeemed >= 0),
  status text not null default 'active' check (status in ('active', 'paused')),
  valid_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The visitor tables learn which business a row belongs to.
alter table public.check_ins add column if not exists business_id uuid references public.businesses(id) on delete set null;
alter table public.reward_redemptions add column if not exists business_id uuid references public.businesses(id) on delete set null;
alter table public.reward_redemptions add column if not exists completed_at timestamptz;
alter table public.reward_redemptions add column if not exists completed_by uuid references auth.users(id) on delete set null;
create index if not exists check_ins_business_idx on public.check_ins (business_id, checked_in_at desc) where business_id is not null;
create index if not exists reward_redemptions_business_idx on public.reward_redemptions (business_id, created_at desc) where business_id is not null;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

create or replace function public.owns_business(b uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.businesses where id = b and owner_id = (select auth.uid()));
$$;

-- A business can only be created by an account that has consumed a partner invitation.
create or replace function public.has_used_invitation()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.business_invitations where used_by = (select auth.uid()));
$$;

-- Create all initial partner records in one transaction; clients cannot choose the owner or token.
create or replace function public.create_business(p_code text, p_business jsonb, p_location jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_invitation_id uuid;
  v_business_id uuid;
  v_location_id uuid;
  v_name text := trim(coalesce(p_business ->> 'name', ''));
  v_category text := trim(coalesce(p_business ->> 'category', ''));
  v_email text := trim(coalesce(p_business ->> 'email', ''));
  v_phone text := trim(coalesce(p_business ->> 'phone', ''));
  v_address text := trim(coalesce(p_location ->> 'address', ''));
  v_area text := trim(coalesce(p_location ->> 'area', ''));
  v_emirate text := trim(coalesce(p_location ->> 'emirate', ''));
  v_latitude numeric := nullif(p_location ->> 'latitude', '')::numeric;
  v_longitude numeric := nullif(p_location ->> 'longitude', '')::numeric;
begin
  if v_user_id is null then raise exception 'Sign in is required.' using errcode = '28000'; end if;
  update public.business_invitations
     set used_by = v_user_id, used_at = now(), is_active = false
   where code_hash = encode(extensions.digest(upper(trim(coalesce(p_code, ''))), 'sha256'), 'hex')
     and is_active and used_at is null and (expires_at is null or expires_at > now())
   returning id into v_invitation_id;
  if v_invitation_id is null then raise exception 'A valid partner invitation is required.' using errcode = '42501'; end if;
  if exists (select 1 from public.businesses where owner_id = v_user_id) then
    raise exception 'This account already owns a business.' using errcode = '23505';
  end if;
  if char_length(v_name) not between 1 and 120 or char_length(v_category) not between 1 and 80
     or char_length(v_email) not between 3 and 254 or position('@' in v_email) < 2
     or char_length(v_phone) not between 1 and 40 then
    raise exception 'Enter valid business details.' using errcode = '22023';
  end if;
  if char_length(v_address) not between 1 and 300 or char_length(v_area) not between 1 and 120
     or char_length(v_emirate) not between 1 and 100 then
    raise exception 'Enter valid location details.' using errcode = '22023';
  end if;
  if v_latitude is not null and v_latitude not between -90 and 90 then
    raise exception 'Latitude must be between -90 and 90.' using errcode = '22023';
  end if;
  if v_longitude is not null and v_longitude not between -180 and 180 then
    raise exception 'Longitude must be between -180 and 180.' using errcode = '22023';
  end if;

  insert into public.businesses (
    owner_id, name, category, short_description, description, email, phone, website, logo_url, cover_image_url
  ) values (
    v_user_id, v_name, v_category,
    left(coalesce(p_business ->> 'short_description', ''), 160),
    left(coalesce(p_business ->> 'description', ''), 5000), v_email, v_phone,
    nullif(trim(coalesce(p_business ->> 'website', '')), ''),
    nullif(trim(coalesce(p_business ->> 'logo_url', '')), ''),
    nullif(trim(coalesce(p_business ->> 'cover_image_url', '')), '')
  ) returning id into v_business_id;

  insert into public.business_locations (business_id, name, address, area, emirate, latitude, longitude, opening_hours)
  values (
    v_business_id, v_name, v_address, v_area, v_emirate, v_latitude, v_longitude,
    jsonb_build_object('text', left(coalesce(p_location ->> 'opening_hours', ''), 500))
  ) returning id into v_location_id;

  insert into public.business_checkin_codes (business_id, location_id, secure_token)
  values (v_business_id, v_location_id, replace(pg_catalog.gen_random_uuid()::text, '-', ''));
  return v_business_id;
end;
$$;
revoke all on function public.create_business(text, jsonb, jsonb) from public, anon;
grant execute on function public.create_business(text, jsonb, jsonb) to authenticated;

/* ------------------------------------------------------------------ */
/* Row level security + grants                                         */
/* ------------------------------------------------------------------ */

alter table public.business_invitations enable row level security;
alter table public.businesses enable row level security;
alter table public.business_locations enable row level security;
alter table public.business_checkin_codes enable row level security;
alter table public.business_rewards enable row level security;

revoke all on public.business_invitations, public.businesses, public.business_locations,
  public.business_checkin_codes, public.business_rewards from anon, authenticated;

-- invitations: the admin can list them; codes themselves are only ever stored hashed.
drop policy if exists invitations_admin_read on public.business_invitations;
create policy invitations_admin_read on public.business_invitations for select to authenticated using (public.is_admin());
grant select on public.business_invitations to authenticated;

-- businesses
drop policy if exists businesses_owner_read on public.businesses;
create policy businesses_owner_read on public.businesses for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists businesses_admin_read on public.businesses;
create policy businesses_admin_read on public.businesses for select to authenticated using (public.is_admin());
drop policy if exists businesses_owner_insert on public.businesses;
create policy businesses_owner_insert on public.businesses for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.has_used_invitation());
drop policy if exists businesses_owner_update on public.businesses;
create policy businesses_owner_update on public.businesses for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
grant select on public.businesses to authenticated;
grant insert (owner_id, name, category, short_description, description, email, phone, website, logo_url, cover_image_url) on public.businesses to authenticated;
-- owners cannot change owner_id or status (only an admin can suspend / reactivate, below)
grant update (name, category, short_description, description, email, phone, website, logo_url, cover_image_url, updated_at) on public.businesses to authenticated;

-- locations, check-in codes, rewards: owner only
drop policy if exists locations_owner on public.business_locations;
create policy locations_owner on public.business_locations for all to authenticated
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));
grant select, insert, update, delete on public.business_locations to authenticated;

drop policy if exists codes_owner on public.business_checkin_codes;
create policy codes_owner on public.business_checkin_codes for all to authenticated
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));
grant select, insert, update on public.business_checkin_codes to authenticated;

drop policy if exists rewards_owner on public.business_rewards;
create policy rewards_owner on public.business_rewards for all to authenticated
  using (public.owns_business(business_id)) with check (public.owns_business(business_id));
grant select, insert, delete on public.business_rewards to authenticated;
grant update (name, description, image_url, points_required, quantity_available, status, valid_until, updated_at) on public.business_rewards to authenticated;

/* ------------------------------------------------------------------ */
/* Views                                                               */
/* ------------------------------------------------------------------ */

-- What a business owner sees: only rows for their own business.
create or replace view public.business_checkins as
  select ci.id, ci.business_id, ci.user_id as visitor_id,
         coalesce(pt.points, 0) as points_awarded,
         'successful'::text as status,
         ci.checked_in_at as created_at
  from public.check_ins ci
  left join public.points_transactions pt on pt.check_in_id = ci.id
  where ci.business_id is not null and public.owns_business(ci.business_id);

create or replace view public.business_redemptions as
  select rr.id, rr.business_id, rr.reward_id,
         coalesce(br.name, 'Reward') as reward_name,
         rr.user_id as visitor_id, rr.points_spent,
         case when rr.status = 'fulfilled' then 'completed' else rr.status end as status,
         rr.created_at as redeemed_at, rr.completed_at
  from public.reward_redemptions rr
  left join public.business_rewards br on br.id::text = rr.reward_id
  where rr.business_id is not null and public.owns_business(rr.business_id);

revoke all on public.business_checkins, public.business_redemptions from anon, authenticated;
grant select on public.business_checkins, public.business_redemptions to authenticated;

-- What any visitor may see about active partners (no email, phone or owner details).
create or replace view public.public_businesses as
  select b.id, b.name, b.category, b.short_description, b.description, b.logo_url, b.cover_image_url,
         loc.address, loc.area, loc.emirate, loc.latitude, loc.longitude
  from public.businesses b
  left join lateral (
    select l.address, l.area, l.emirate, l.latitude, l.longitude
    from public.business_locations l where l.business_id = b.id order by l.created_at limit 1
  ) loc on true
  where b.status = 'active';

create or replace view public.public_business_rewards as
  select br.id, br.business_id, b.name as business_name, br.name, br.description, br.image_url,
         br.points_required, (br.quantity_available - br.quantity_redeemed) as available, br.valid_until
  from public.business_rewards br
  join public.businesses b on b.id = br.business_id
  where br.status = 'active' and b.status = 'active'
    and br.quantity_available - br.quantity_redeemed > 0
    and (br.valid_until is null or date_trunc('day', br.valid_until) + interval '1 day' > now());

revoke all on public.public_businesses, public.public_business_rewards from anon, authenticated;
grant select on public.public_businesses, public.public_business_rewards to anon, authenticated;

/* ------------------------------------------------------------------ */
/* Invitations                                                         */
/* ------------------------------------------------------------------ */

create or replace function public.verify_invitation(p_code text)
returns boolean language sql security definer set search_path = public, extensions as $$
  select exists (
    select 1 from public.business_invitations
    where code_hash = encode(digest(upper(trim(p_code)), 'sha256'), 'hex')
      and is_active and used_at is null and (expires_at is null or expires_at > now()));
$$;

create or replace function public.consume_invitation(p_code text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update public.business_invitations
     set used_by = auth.uid(), used_at = now(), is_active = false
   where code_hash = encode(digest(upper(trim(p_code)), 'sha256'), 'hex')
     and is_active and used_at is null and (expires_at is null or expires_at > now());
  if not found then raise exception 'invalid invitation'; end if;
end;
$$;

-- Admin panel → Partner businesses. Returns the plain code ONCE; only its hash is stored.
create or replace function public.admin_create_business_invitation(p_days integer default 30)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_hex text; v_code text;
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  v_hex := upper(encode(gen_random_bytes(4), 'hex'));
  v_code := 'LIWA-' || substr(v_hex, 1, 4) || '-' || substr(v_hex, 5, 4);
  insert into public.business_invitations (code_hash, expires_at)
  values (encode(digest(v_code, 'sha256'), 'hex'), now() + make_interval(days => greatest(1, least(coalesce(p_days, 30), 365))));
  return v_code;
end;
$$;

create or replace function public.admin_revoke_business_invitation(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  update public.business_invitations set is_active = false where id = p_id and used_at is null;
end;
$$;

create or replace function public.admin_set_business_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  if p_status not in ('active', 'suspended') then raise exception 'Invalid status.' using errcode = '22023'; end if;
  update public.businesses set status = p_status, updated_at = now() where id = p_id;
end;
$$;

/* ------------------------------------------------------------------ */
/* Visitor side: partner check-in and redemption                       */
/* ------------------------------------------------------------------ */

-- Used by the Scan page to show "Check in at <business>?" before confirming.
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

-- Same rules as record_check_in (points and window come from the published site config).
create or replace function public.record_business_check_in(p_token text)
returns table (check_in_id uuid, points_awarded integer, checked_in_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_user_id uuid := auth.uid();
  v_business_id uuid;
  v_location text;
  v_config jsonb;
  v_points integer;
  v_window_days integer;
  v_check_in_id uuid;
  v_checked_in_at timestamptz;
begin
  if v_user_id is null then raise exception 'Sign in is required.' using errcode = '28000'; end if;
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 128 then
    raise exception 'This check-in code is not valid.' using errcode = '22023';
  end if;
  select c.business_id into v_business_id
  from public.business_checkin_codes c join public.businesses b on b.id = c.business_id
  where c.secure_token = p_token and c.is_active and b.status = 'active';
  if v_business_id is null then raise exception 'This check-in code is not valid.' using errcode = '22023'; end if;
  v_location := 'biz:' || v_business_id::text;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text), hashtext(v_location));
  select sc.config into v_config from public.site_config sc where sc.id = 'main';
  if v_config is null then raise exception 'The site configuration has not been published.' using errcode = 'P0001'; end if;
  v_points := (v_config #>> '{points,checkInPoints}')::integer;
  v_window_days := (v_config #>> '{points,windowDays}')::integer;
  if v_points is null or v_points <= 0 or v_window_days is null or v_window_days < 1 then
    raise exception 'Check-in settings are invalid.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.check_ins ci
    where ci.user_id = v_user_id and ci.location_id = v_location
      and ci.checked_in_at > now() - make_interval(days => v_window_days)
  ) then raise exception 'Already checked in during the eligibility window.' using errcode = '23505'; end if;

  insert into public.check_ins as ci (user_id, location_id, business_id)
  values (v_user_id, v_location, v_business_id)
  returning ci.id, ci.checked_in_at into v_check_in_id, v_checked_in_at;
  insert into public.points_transactions (user_id, points, reason, check_in_id)
  values (v_user_id, v_points, 'check_in', v_check_in_id);
  return query select v_check_in_id, v_points, v_checked_in_at;
end;
$$;

-- schema.sql's redeem_reward, extended: a reward id that is a business_rewards uuid is
-- a partner reward (stock, expiry and cost come from that table); anything else is a
-- site reward from the published config, exactly as before.
create or replace function public.redeem_reward(p_reward_id text, p_request_id uuid)
returns table (redemption_id uuid, points_spent integer, redemption_status text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_user_id uuid := auth.uid();
  v_config jsonb;
  v_cost integer;
  v_redemption_id uuid;
  v_status text;
  v_existing_cost integer;
  v_business_id uuid;
  v_br public.business_rewards%rowtype;
begin
  if v_user_id is null then raise exception 'Sign in is required.' using errcode = '28000'; end if;
  if p_reward_id is null or p_request_id is null then raise exception 'Invalid redemption request.' using errcode = '22023'; end if;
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

  if p_reward_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select br.* into v_br
    from public.business_rewards br join public.businesses b on b.id = br.business_id
    where br.id = p_reward_id::uuid and br.status = 'active' and b.status = 'active'
      and br.quantity_available - br.quantity_redeemed > 0
      and (br.valid_until is null or date_trunc('day', br.valid_until) + interval '1 day' > now())
    for update of br;
    if not found then raise exception 'This reward is not available.' using errcode = '22023'; end if;
    v_cost := v_br.points_required;
    v_business_id := v_br.business_id;
  else
    select sc.config into v_config from public.site_config sc where sc.id = 'main';
    if v_config is null then raise exception 'The site configuration has not been published.' using errcode = 'P0001'; end if;
    select (item ->> 'points')::integer into v_cost
    from jsonb_array_elements(coalesce(v_config -> 'rewards', '[]'::jsonb)) as item
    where item ->> 'id' = p_reward_id;
  end if;
  if v_cost is null or v_cost <= 0 then raise exception 'This reward is not available.' using errcode = '22023'; end if;
  if (select coalesce(sum(pt.points), 0) from public.points_transactions pt where pt.user_id = v_user_id) < v_cost then
    raise exception 'Not enough points for this reward.' using errcode = '22023';
  end if;

  insert into public.reward_redemptions (user_id, reward_id, points_spent, request_id, business_id)
  values (v_user_id, p_reward_id, v_cost, p_request_id, v_business_id)
  returning id, status into v_redemption_id, v_status;
  if v_business_id is not null then
    update public.business_rewards set quantity_redeemed = quantity_redeemed + 1, updated_at = now() where id = v_br.id;
  end if;
  insert into public.points_transactions (user_id, points, reason, redemption_id)
  values (v_user_id, -v_cost, 'reward_redemption', v_redemption_id);
  return query select v_redemption_id, v_cost, v_status;
end;
$$;

-- A business confirms it handed over the reward.
create or replace function public.confirm_redemption(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.reward_redemptions
     set status = 'fulfilled', completed_at = now(), completed_by = auth.uid()
   where id = p_id and status = 'pending' and business_id is not null and public.owns_business(business_id);
  if not found then raise exception 'not eligible'; end if;
end;
$$;

revoke all on function public.owns_business(uuid), public.has_used_invitation(),
  public.verify_invitation(text), public.consume_invitation(text),
  public.admin_create_business_invitation(integer), public.admin_revoke_business_invitation(uuid),
  public.admin_set_business_status(uuid, text), public.lookup_business_by_token(text),
  public.record_business_check_in(text), public.redeem_reward(text, uuid), public.confirm_redemption(uuid)
  from public, anon;
grant execute on function public.verify_invitation(text), public.lookup_business_by_token(text) to anon, authenticated;
grant execute on function public.owns_business(uuid), public.has_used_invitation(),
  public.consume_invitation(text), public.admin_create_business_invitation(integer),
  public.admin_revoke_business_invitation(uuid), public.admin_set_business_status(uuid, text),
  public.record_business_check_in(text), public.redeem_reward(text, uuid), public.confirm_redemption(uuid)
  to authenticated;

/* ------------------------------------------------------------------ */
/* Storage: logos and cover images (public read, upload into own folder) */
/* ------------------------------------------------------------------ */

insert into storage.buckets (id, name, public) values ('business-media', 'business-media', true)
on conflict (id) do nothing;
update storage.buckets
   set file_size_limit = 3145728, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']
 where id = 'business-media';

drop policy if exists business_media_insert on storage.objects;
create policy business_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'business-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists business_media_delete on storage.objects;
create policy business_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'business-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Supabase Auth: turn OFF "Confirm email" while partners register (Authentication → Providers → Email),
-- so a new partner continues straight into onboarding.
--
-- No admin session handy? Create the first invitation by hand:
--   insert into public.business_invitations (code_hash, expires_at)
--   values (encode(extensions.digest('LIWA-AB12-CD34', 'sha256'), 'hex'), now() + interval '30 days');
