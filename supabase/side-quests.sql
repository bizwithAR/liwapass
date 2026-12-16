begin;
-- Liwa Pass Side Quests: additive, independent progression schema.
-- This migration does not write to or alter wallet, points, reward, or redemption objects.

create table if not exists public.side_quest_levels (
  level integer primary key check (level > 0),
  title text not null,
  xp_required integer not null unique check (xp_required >= 0)
);

create table if not exists public.side_quests (
  id text primary key,
  title text not null,
  description text not null,
  category text not null check (category in ('Heritage', 'Nature', 'Local Flavours', 'Adventure', 'Community')),
  difficulty text not null check (difficulty in ('Easy', 'Moderate', 'Challenging')),
  estimated_minutes integer not null check (estimated_minutes between 1 and 1440),
  xp_reward integer not null check (xp_reward between 1 and 500),
  requirement_text text not null,
  business_id uuid not null references public.businesses(id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists side_quests_active_category_idx on public.side_quests (category, title) where is_active;
create index if not exists side_quests_business_idx on public.side_quests (business_id);

create table if not exists public.side_quest_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id text not null references public.side_quests(id) on delete cascade,
  check_in_id uuid not null references public.check_ins(id) on delete restrict,
  completed_at timestamptz not null default now(),
  unique (user_id, quest_id)
);
create index if not exists side_quest_completions_user_recent_idx on public.side_quest_completions (user_id, completed_at desc);

create table if not exists public.explorer_xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id text not null references public.side_quests(id) on delete restrict,
  completion_id uuid not null unique references public.side_quest_completions(id) on delete cascade,
  xp_amount integer not null check (xp_amount > 0 and xp_amount <= 500),
  created_at timestamptz not null default now()
);
create index if not exists explorer_xp_user_recent_idx on public.explorer_xp_transactions (user_id, created_at desc);

create table if not exists public.side_quest_stamps (
  id text primary key,
  name text not null,
  description text not null,
  category text not null,
  art_key text not null,
  unlock_rule jsonb not null check (jsonb_typeof(unlock_rule) = 'object'),
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.side_quest_earned_stamps (
  user_id uuid not null references auth.users(id) on delete cascade,
  stamp_id text not null references public.side_quest_stamps(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, stamp_id)
);
create index if not exists side_quest_earned_stamps_user_idx on public.side_quest_earned_stamps (user_id, earned_at desc);

create table if not exists public.side_quest_badges (
  id text primary key,
  name text not null,
  description text not null,
  art_key text not null,
  unlock_rule jsonb not null check (jsonb_typeof(unlock_rule) = 'object'),
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.side_quest_earned_badges (
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_id text not null references public.side_quest_badges(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);
create index if not exists side_quest_earned_badges_user_idx on public.side_quest_earned_badges (user_id, earned_at desc);

insert into public.side_quest_levels (level, title, xp_required) values
  (1, 'New Explorer', 0),
  (2, 'Trail Seeker', 50),
  (3, 'Oasis Wayfinder', 140),
  (4, 'Desert Guide', 280),
  (5, 'Liwa Pathfinder', 500),
  (6, 'Dune Cartographer', 800),
  (7, 'Horizon Keeper', 1200)
on conflict (level) do nothing;

insert into public.side_quest_stamps (id, name, description, category, art_key, unlock_rule, sort_order) values
  ('desert-explorer', 'Desert Explorer', 'A mark for completing an Adventure side quest.', 'Adventure', 'dunes', '{"type":"category_completions","category":"Adventure","minimum":1}'::jsonb, 1),
  ('heritage-discoverer', 'Heritage Discoverer', 'A mark for completing a Heritage side quest.', 'Heritage', 'heritage', '{"type":"category_completions","category":"Heritage","minimum":1}'::jsonb, 2),
  ('local-flavours', 'Local Flavours', 'A mark for discovering a participating food and beverage business.', 'Local Flavours', 'flavours', '{"type":"category_completions","category":"Local Flavours","minimum":1}'::jsonb, 3),
  ('nature-explorer', 'Nature Explorer', 'A mark for completing a Nature side quest.', 'Nature', 'nature', '{"type":"category_completions","category":"Nature","minimum":1}'::jsonb, 4),
  ('community-connector', 'Community Connector', 'A mark for completing a Community side quest.', 'Community', 'community', '{"type":"category_completions","category":"Community","minimum":1}'::jsonb, 5),
  ('hidden-gems', 'Hidden Gems', 'A mark for completing three different Side Quests.', 'Any', 'hidden-gem', '{"type":"total_completions","minimum":3}'::jsonb, 6)
on conflict (id) do nothing;

insert into public.side_quest_badges (id, name, description, art_key, unlock_rule, sort_order) values
  ('first-discovery', 'First Discovery', 'Complete your first verified Side Quest.', 'compass', '{"type":"total_completions","minimum":1}'::jsonb, 1),
  ('category-collector', 'Category Collector', 'Complete Side Quests across three different categories.', 'paths', '{"type":"distinct_categories","minimum":3}'::jsonb, 2),
  ('level-five', 'Liwa Pathfinder', 'Reach Explorer Level 5 through Side Quest XP.', 'laurel', '{"type":"level","minimum":5}'::jsonb, 3)
on conflict (id) do nothing;

-- Create only visit quests backed by a currently public business with an active QR.
-- Names and descriptions are taken directly from the public partner directory.
insert into public.side_quests
  (id, title, description, category, difficulty, estimated_minutes, xp_reward, requirement_text, business_id)
select
  'partner-visit-' || replace(pb.id::text, '-', ''),
  'Visit ' || pb.name,
  coalesce(nullif(btrim(pb.short_description), ''), 'Discover this participating local business.'),
  case when lower(coalesce(pb.category, '')) like '%food%' or lower(coalesce(pb.category, '')) like '%beverage%'
       then 'Local Flavours' else 'Community' end,
  'Easy', 10, 40,
  'Visit this listed partner and scan its active Liwa Pass QR code. Return here after the existing check-in is recorded to claim separate Explorer XP.',
  pb.id
from public.public_businesses pb
where exists (
  select 1 from public.business_checkin_codes c
  where c.business_id = pb.id and c.is_active
)
order by pb.name
limit 50
on conflict (id) do nothing;

alter table public.side_quest_levels enable row level security;
alter table public.side_quests enable row level security;
alter table public.side_quest_completions enable row level security;
alter table public.explorer_xp_transactions enable row level security;
alter table public.side_quest_stamps enable row level security;
alter table public.side_quest_earned_stamps enable row level security;
alter table public.side_quest_badges enable row level security;
alter table public.side_quest_earned_badges enable row level security;

drop policy if exists side_quest_levels_public_read on public.side_quest_levels;
create policy side_quest_levels_public_read on public.side_quest_levels
  for select to anon, authenticated using (true);
drop policy if exists side_quest_levels_admin_write on public.side_quest_levels;
create policy side_quest_levels_admin_write on public.side_quest_levels
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists side_quests_public_read on public.side_quests;
create policy side_quests_public_read on public.side_quests
  for select to anon, authenticated using (
    is_active and exists (select 1 from public.public_businesses pb where pb.id = business_id)
  );
drop policy if exists side_quests_admin_write on public.side_quests;
create policy side_quests_admin_write on public.side_quests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists side_quest_completions_read_own on public.side_quest_completions;
create policy side_quest_completions_read_own on public.side_quest_completions
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists explorer_xp_transactions_read_own on public.explorer_xp_transactions;
create policy explorer_xp_transactions_read_own on public.explorer_xp_transactions
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists side_quest_stamps_public_read on public.side_quest_stamps;
create policy side_quest_stamps_public_read on public.side_quest_stamps
  for select to anon, authenticated using (is_active);
drop policy if exists side_quest_stamps_admin_write on public.side_quest_stamps;
create policy side_quest_stamps_admin_write on public.side_quest_stamps
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists side_quest_earned_stamps_read_own on public.side_quest_earned_stamps;
create policy side_quest_earned_stamps_read_own on public.side_quest_earned_stamps
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists side_quest_badges_public_read on public.side_quest_badges;
create policy side_quest_badges_public_read on public.side_quest_badges
  for select to anon, authenticated using (is_active);
drop policy if exists side_quest_badges_admin_write on public.side_quest_badges;
create policy side_quest_badges_admin_write on public.side_quest_badges
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists side_quest_earned_badges_read_own on public.side_quest_earned_badges;
create policy side_quest_earned_badges_read_own on public.side_quest_earned_badges
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on public.side_quest_levels, public.side_quests, public.side_quest_completions,
  public.explorer_xp_transactions, public.side_quest_stamps, public.side_quest_earned_stamps,
  public.side_quest_badges, public.side_quest_earned_badges from public, anon, authenticated;
grant select on public.side_quest_levels, public.side_quests, public.side_quest_stamps,
  public.side_quest_badges to anon, authenticated;
grant insert, update, delete on public.side_quest_levels, public.side_quests,
  public.side_quest_stamps, public.side_quest_badges to authenticated;
grant select on public.side_quest_completions, public.explorer_xp_transactions,
  public.side_quest_earned_stamps, public.side_quest_earned_badges to authenticated;

create or replace function public.side_quest_rule_met(p_user_id uuid, p_rule jsonb, p_total_xp integer)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_count bigint;
  v_min integer := greatest(1, coalesce((p_rule->>'minimum')::integer, 1));
begin
  case p_rule->>'type'
    when 'total_completions' then
      select count(*) into v_count from public.side_quest_completions c where c.user_id = p_user_id;
      return v_count >= v_min;
    when 'category_completions' then
      select count(*) into v_count
      from public.side_quest_completions c
      join public.side_quests q on q.id = c.quest_id
      where c.user_id = p_user_id and q.category = p_rule->>'category';
      return v_count >= v_min;
    when 'distinct_categories' then
      select count(distinct q.category) into v_count
      from public.side_quest_completions c
      join public.side_quests q on q.id = c.quest_id
      where c.user_id = p_user_id;
      return v_count >= v_min;
    when 'level' then
      return exists (
        select 1 from public.side_quest_levels l
        where l.level = (p_rule->>'minimum')::integer and p_total_xp >= l.xp_required
      );
    else
      return false;
  end case;
end;
$$;

create or replace function public.complete_side_quest(p_quest_id text, p_check_in_id uuid)
returns table (completion_id uuid, xp_awarded integer, total_xp integer, explorer_level integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_quest public.side_quests%rowtype;
  v_completion_id uuid;
  v_total_xp integer;
  v_level integer;
  v_xp integer;
  v_rule record;
begin
  if v_user_id is null then raise exception 'Sign in is required.' using errcode = '28000'; end if;
  if p_quest_id is null or p_check_in_id is null then raise exception 'Invalid Side Quest verification.' using errcode = '22023'; end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text), hashtext('side_quests_progress'));

  select q.* into v_quest
  from public.side_quests q
  join public.public_businesses pb on pb.id = q.business_id
  where q.id = p_quest_id and q.is_active;
  if not found then raise exception 'This Side Quest is not currently available.' using errcode = '22023'; end if;

  if not exists (
    select 1 from public.check_ins ci
    where ci.id = p_check_in_id and ci.user_id = v_user_id
      and (ci.business_id = v_quest.business_id or ci.location_id = 'biz:' || v_quest.business_id::text)
  ) then
    raise exception 'A matching Liwa Pass partner check-in is required to verify this Side Quest.' using errcode = '22023';
  end if;

  select c.id into v_completion_id
  from public.side_quest_completions c
  where c.user_id = v_user_id and c.quest_id = p_quest_id;
  if found then
    select coalesce(sum(x.xp_amount), 0)::integer into v_total_xp
    from public.explorer_xp_transactions x where x.user_id = v_user_id;
    select coalesce(max(l.level), 1) into v_level
    from public.side_quest_levels l where l.xp_required <= v_total_xp;
    return query select v_completion_id, 0, v_total_xp, v_level;
    return;
  end if;

  insert into public.side_quest_completions (user_id, quest_id, check_in_id)
  values (v_user_id, p_quest_id, p_check_in_id)
  on conflict (user_id, quest_id) do nothing
  returning id into v_completion_id;
  if v_completion_id is null then
    select c.id into v_completion_id from public.side_quest_completions c
    where c.user_id = v_user_id and c.quest_id = p_quest_id;
    select coalesce(sum(x.xp_amount), 0)::integer into v_total_xp
    from public.explorer_xp_transactions x where x.user_id = v_user_id;
    select coalesce(max(l.level), 1) into v_level
    from public.side_quest_levels l where l.xp_required <= v_total_xp;
    return query select v_completion_id, 0, v_total_xp, v_level;
    return;
  end if;

  v_xp := v_quest.xp_reward;
  insert into public.explorer_xp_transactions (user_id, quest_id, completion_id, xp_amount)
  values (v_user_id, p_quest_id, v_completion_id, v_xp);

  select coalesce(sum(x.xp_amount), 0)::integer into v_total_xp
  from public.explorer_xp_transactions x where x.user_id = v_user_id;
  select coalesce(max(l.level), 1) into v_level
  from public.side_quest_levels l where l.xp_required <= v_total_xp;

  for v_rule in select s.id, s.unlock_rule from public.side_quest_stamps s where s.is_active loop
    if public.side_quest_rule_met(v_user_id, v_rule.unlock_rule, v_total_xp) then
      insert into public.side_quest_earned_stamps (user_id, stamp_id)
      values (v_user_id, v_rule.id) on conflict (user_id, stamp_id) do nothing;
    end if;
  end loop;
  for v_rule in select b.id, b.unlock_rule from public.side_quest_badges b where b.is_active loop
    if public.side_quest_rule_met(v_user_id, v_rule.unlock_rule, v_total_xp) then
      insert into public.side_quest_earned_badges (user_id, badge_id)
      values (v_user_id, v_rule.id) on conflict (user_id, badge_id) do nothing;
    end if;
  end loop;

  return query select v_completion_id, v_xp, v_total_xp, v_level;
end;
$$;

revoke all on function public.side_quest_rule_met(uuid, jsonb, integer) from public, anon, authenticated;
revoke all on function public.complete_side_quest(text, uuid) from public, anon;
grant execute on function public.complete_side_quest(text, uuid) to authenticated;
commit;
