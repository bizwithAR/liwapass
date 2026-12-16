create table if not exists public.saved_discoveries (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('destination', 'experience', 'business')),
  item_id text not null check (length(trim(item_id)) > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);

alter table public.saved_discoveries enable row level security;

drop policy if exists saved_discoveries_select_own on public.saved_discoveries;
create policy saved_discoveries_select_own
  on public.saved_discoveries for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists saved_discoveries_insert_own on public.saved_discoveries;
create policy saved_discoveries_insert_own
  on public.saved_discoveries for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists saved_discoveries_delete_own on public.saved_discoveries;
create policy saved_discoveries_delete_own
  on public.saved_discoveries for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, delete on public.saved_discoveries to authenticated;
