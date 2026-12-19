-- Judge demo check-in: a private QR payload and one fixed, idempotent +10 ledger award per account.
-- This uses the existing check_ins and points_transactions tables; genuine check-in RPCs are unchanged.

create table if not exists public.judge_demo_qr_secrets (
  id text primary key check (id = 'judge'),
  qr_token text not null unique check (qr_token ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
alter table public.judge_demo_qr_secrets enable row level security;
revoke all on public.judge_demo_qr_secrets from public, anon, authenticated;

insert into public.judge_demo_qr_secrets (id, qr_token)
values (
  'judge',
  lower(replace(pg_catalog.gen_random_uuid()::text, '-', '') || replace(pg_catalog.gen_random_uuid()::text, '-', ''))
)
on conflict (id) do nothing;

alter table public.points_transactions
  drop constraint if exists points_transactions_reason_check;
alter table public.points_transactions
  add constraint points_transactions_reason_check
  check (reason in ('check_in', 'reward_redemption', 'demo_award'));

alter table public.points_transactions
  drop constraint if exists points_transactions_check;
alter table public.points_transactions
  add constraint points_transactions_check
  check (
    (reason = 'check_in' and points > 0 and check_in_id is not null and redemption_id is null)
    or
    (reason = 'reward_redemption' and points < 0 and redemption_id is not null and check_in_id is null)
    or
    (reason = 'demo_award' and points = 10 and check_in_id is not null and redemption_id is null)
  );

create unique index if not exists check_ins_judge_demo_once_per_user_idx
  on public.check_ins (user_id)
  where location_id = 'liwa-pass-demo-judge-10';

create or replace function public.get_judge_demo_qr_payload()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payload text;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Admin access is required to view the judge demo QR.' using errcode = '42501';
  end if;

  select 'LIWAPASS:DEMO:' || s.qr_token
    into v_payload
    from public.judge_demo_qr_secrets s
   where s.id = 'judge';

  if v_payload is null then
    raise exception 'The judge demo QR is not configured.' using errcode = 'P0001';
  end if;
  return v_payload;
end;
$$;
revoke all on function public.get_judge_demo_qr_payload() from public, anon, authenticated;
grant execute on function public.get_judge_demo_qr_payload() to authenticated;

create or replace function public.record_judge_demo_check_in(p_qr_payload text)
returns table (
  check_in_id uuid,
  points_awarded integer,
  checked_in_at timestamptz,
  already_claimed boolean
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_qr_token text;
  v_check_in_id uuid;
  v_checked_in_at timestamptz;
begin
  if v_user_id is null then
    raise exception 'Sign in is required.' using errcode = '28000';
  end if;

  select s.qr_token into v_qr_token
    from public.judge_demo_qr_secrets s
   where s.id = 'judge';
  if v_qr_token is null or p_qr_payload is distinct from ('LIWAPASS:DEMO:' || v_qr_token) then
    raise exception 'This judge demo QR is not valid.' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext(v_user_id::text),
    pg_catalog.hashtext('liwa-pass-judge-demo')
  );

  insert into public.check_ins as ci (user_id, location_id)
  values (v_user_id, 'liwa-pass-demo-judge-10')
  on conflict do nothing
  returning ci.id, ci.checked_in_at into v_check_in_id, v_checked_in_at;

  if v_check_in_id is null then
    return query
      select ci.id, 0, ci.checked_in_at, true
        from public.check_ins ci
       where ci.user_id = v_user_id
         and ci.location_id = 'liwa-pass-demo-judge-10'
       order by ci.checked_in_at desc
       limit 1;
    return;
  end if;

  insert into public.points_transactions (user_id, points, reason, check_in_id)
  values (v_user_id, 10, 'demo_award', v_check_in_id);

  return query select v_check_in_id, 10, v_checked_in_at, false;
end;
$$;
revoke all on function public.record_judge_demo_check_in(text) from public, anon, authenticated;
grant execute on function public.record_judge_demo_check_in(text) to authenticated;
