-- Liwa AI: owner-scoped conversation history.
create table if not exists public.liwa_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New conversation' check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists liwa_ai_conversations_owner_recent_idx
  on public.liwa_ai_conversations (owner_id, updated_at desc);

create table if not exists public.liwa_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.liwa_ai_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(trim(content)) between 1 and 20000),
  created_at timestamptz not null default now()
);

create index if not exists liwa_ai_messages_conversation_created_idx
  on public.liwa_ai_messages (conversation_id, created_at asc);

alter table public.liwa_ai_conversations enable row level security;
alter table public.liwa_ai_messages enable row level security;

revoke all on public.liwa_ai_conversations, public.liwa_ai_messages from anon, authenticated;

drop policy if exists liwa_ai_conversations_select_own on public.liwa_ai_conversations;
create policy liwa_ai_conversations_select_own
  on public.liwa_ai_conversations for select to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists liwa_ai_conversations_insert_own on public.liwa_ai_conversations;
create policy liwa_ai_conversations_insert_own
  on public.liwa_ai_conversations for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists liwa_ai_conversations_update_own on public.liwa_ai_conversations;
create policy liwa_ai_conversations_update_own
  on public.liwa_ai_conversations for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists liwa_ai_conversations_delete_own on public.liwa_ai_conversations;
create policy liwa_ai_conversations_delete_own
  on public.liwa_ai_conversations for delete to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists liwa_ai_messages_select_own on public.liwa_ai_messages;
create policy liwa_ai_messages_select_own
  on public.liwa_ai_messages for select to authenticated
  using (exists (
    select 1 from public.liwa_ai_conversations c
    where c.id = conversation_id and c.owner_id = (select auth.uid())
  ));

drop policy if exists liwa_ai_messages_insert_own on public.liwa_ai_messages;
create policy liwa_ai_messages_insert_own
  on public.liwa_ai_messages for insert to authenticated
  with check (exists (
    select 1 from public.liwa_ai_conversations c
    where c.id = conversation_id and c.owner_id = (select auth.uid())
  ));

drop policy if exists liwa_ai_messages_delete_own on public.liwa_ai_messages;
create policy liwa_ai_messages_delete_own
  on public.liwa_ai_messages for delete to authenticated
  using (exists (
    select 1 from public.liwa_ai_conversations c
    where c.id = conversation_id and c.owner_id = (select auth.uid())
  ));

grant select, insert, update, delete on public.liwa_ai_conversations to authenticated;
grant select, insert, delete on public.liwa_ai_messages to authenticated;
