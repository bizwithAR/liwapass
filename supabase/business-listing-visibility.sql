-- Reversible owner-controlled public listing visibility for the Liwa Pass partner portal.
-- Apply only after review. This does not suspend a business or disable its check-ins/rewards.

begin;

alter table public.businesses
  add column if not exists is_listed boolean not null default true;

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
  where b.status = 'active' and b.is_listed;

create or replace function public.set_business_listing(p_is_listed boolean)
returns void
language plpgsql
security definer
set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Sign in is required.' using errcode = '28000';
  end if;
  if p_is_listed is null then
    raise exception 'Listing visibility must be specified.' using errcode = '22023';
  end if;

  update public.businesses
     set is_listed = p_is_listed, updated_at = pg_catalog.now()
   where owner_id = v_user_id;

  if not found then
    raise exception 'No business is linked to this account.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.set_business_listing(boolean) from public, anon;
grant execute on function public.set_business_listing(boolean) to authenticated;

commit;
