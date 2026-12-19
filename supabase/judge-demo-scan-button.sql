-- Let the signed-in scanner launch the same validated demo confirmation without a second device.
-- The existing award RPC still validates this server-held QR token and enforces one +10 claim per account.
create or replace function public.get_judge_demo_scan_payload()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_payload text;
begin
  if v_user_id is null then
    raise exception 'Sign in is required.' using errcode = '28000';
  end if;

  if exists (
    select 1 from public.check_ins ci
     where ci.user_id = v_user_id
       and ci.location_id = 'liwa-pass-demo-judge-10'
  ) then
    raise exception 'Judge demo points have already been claimed for this account.' using errcode = '23505';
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
revoke all on function public.get_judge_demo_scan_payload() from public, anon, authenticated;
grant execute on function public.get_judge_demo_scan_payload() to authenticated;
