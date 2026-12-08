-- 0004: manual wallet payments (Vodafone Cash) + admin confirmation
--
-- Why: there is no payment provider connected yet and the owner has no bank
-- account for a card gateway, but he does have a mobile wallet. A workspace
-- sends the transfer, submits the wallet reference, and a platform admin
-- approves it. Only an approved request moves the plan.
--
-- Money lives server-side on purpose:
--   * the browser never decides the amount (prices are read from app_settings)
--   * the wallet number is only returned when manual payments are switched on,
--     so it never sits in the public JavaScript bundle
--   * app_settings has RLS on and no policies, so it is unreachable over REST;
--     only these SECURITY DEFINER functions read it.

create table if not exists app_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);
alter table app_settings enable row level security;

-- Defaults. Flip manual_payments_enabled to 'true' and fill the wallet fields
-- in the SQL editor to open checkout; nothing is published until then.
insert into app_settings (key, value) values
  ('manual_payments_enabled', 'false'),
  ('wallet_number', ''),
  ('wallet_name', ''),
  ('wallet_instructions_ar', ''),
  ('wallet_instructions_en', ''),
  ('price_starter_egp', '450'),
  ('price_pro_egp', '950'),
  ('price_agency_egp', '1950')
on conflict (key) do nothing;

create or replace function app_setting(p_key text) returns text
language sql security definer stable set search_path = public as $$
  select coalesce((select value from app_settings where key = p_key), '');
$$;

create table if not exists payment_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  created_by uuid not null references profiles(id),
  plan plan_id not null,
  months int not null default 1 check (months between 1 and 12),
  amount_egp numeric(10, 2) not null,
  method text not null default 'vodafone_cash',
  sender_name text not null default '',
  sender_phone text not null default '',
  reference text not null default '',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references profiles(id),
  review_note text not null default ''
);
create index if not exists payment_requests_ws_idx on payment_requests(workspace_id, created_at desc);
create index if not exists payment_requests_status_idx on payment_requests(status, created_at desc);

alter table payment_requests enable row level security;
-- Read only. Inserts and updates happen through the functions below, so a
-- client can neither set its own amount nor approve itself.
drop policy if exists payment_requests_member on payment_requests;
create policy payment_requests_member on payment_requests for select using (is_workspace_member(workspace_id));
drop policy if exists payment_requests_admin on payment_requests;
create policy payment_requests_admin on payment_requests for select using (is_platform_admin());

-- ---------- what the billing page is allowed to see ----------
create or replace function payment_config()
returns jsonb language plpgsql security definer stable set search_path = public as $$
declare open_now boolean := app_setting('manual_payments_enabled') = 'true';
begin
  return jsonb_build_object(
    'enabled', open_now,
    'currency', 'EGP',
    'method', 'vodafone_cash',
    'wallet_number', case when open_now then app_setting('wallet_number') else '' end,
    'wallet_name', case when open_now then app_setting('wallet_name') else '' end,
    'instructions_ar', case when open_now then app_setting('wallet_instructions_ar') else '' end,
    'instructions_en', case when open_now then app_setting('wallet_instructions_en') else '' end,
    'prices', jsonb_build_object(
      'starter', nullif(app_setting('price_starter_egp'), '')::numeric,
      'pro', nullif(app_setting('price_pro_egp'), '')::numeric,
      'agency', nullif(app_setting('price_agency_egp'), '')::numeric
    )
  );
end $$;

-- ---------- workspace side ----------
create or replace function payment_request_create(
  p_plan plan_id,
  p_months int,
  p_sender_name text,
  p_sender_phone text,
  p_reference text,
  p_note text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_ws uuid;
  v_price numeric;
  v_months int := greatest(1, least(coalesce(p_months, 1), 12));
  v_id uuid;
begin
  if app_setting('manual_payments_enabled') <> 'true' then
    return jsonb_build_object('error', 'manual_payments_closed');
  end if;
  if p_plan not in ('starter', 'pro', 'agency') then
    return jsonb_build_object('error', 'Pick a paid plan.');
  end if;
  if length(btrim(coalesce(p_reference, ''))) < 3 then
    return jsonb_build_object('error', 'A transfer reference is required.');
  end if;

  select coalesce(
    (select id from workspaces where owner_id = auth.uid() limit 1),
    (select workspace_id from workspace_members where user_id = auth.uid() limit 1)
  ) into v_ws;
  if v_ws is null then return jsonb_build_object('error', 'No workspace for this account.'); end if;

  v_price := nullif(app_setting('price_' || p_plan::text || '_egp'), '')::numeric;
  if v_price is null then return jsonb_build_object('error', 'This plan has no price set.'); end if;

  insert into payment_requests (workspace_id, created_by, plan, months, amount_egp,
                                sender_name, sender_phone, reference, note)
  values (v_ws, auth.uid(), p_plan, v_months, v_price * v_months,
          btrim(coalesce(p_sender_name, '')), btrim(coalesce(p_sender_phone, '')),
          btrim(coalesce(p_reference, '')), btrim(coalesce(p_note, '')))
  returning id into v_id;

  insert into notifications (workspace_id, kind, title, body)
  values (v_ws, 'system', 'Payment request received',
          'We are checking your transfer. Your plan changes as soon as it is confirmed.');

  return jsonb_build_object('ok', true, 'id', v_id, 'amount_egp', v_price * v_months, 'months', v_months);
end $$;

create or replace function payment_requests_mine()
returns jsonb language plpgsql security definer stable set search_path = public as $$
declare v_ws uuid;
begin
  select coalesce(
    (select id from workspaces where owner_id = auth.uid() limit 1),
    (select workspace_id from workspace_members where user_id = auth.uid() limit 1)
  ) into v_ws;
  if v_ws is null then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'plan', r.plan, 'months', r.months, 'amount_egp', r.amount_egp,
      'status', r.status, 'reference', r.reference, 'created_at', r.created_at,
      'reviewed_at', r.reviewed_at, 'review_note', r.review_note
    ) order by r.created_at desc)
    from (select * from payment_requests where workspace_id = v_ws order by created_at desc limit 20) r
  ), '[]'::jsonb);
end $$;

-- ---------- admin side ----------
create or replace function admin_payment_requests()
returns jsonb language plpgsql security definer stable set search_path = public as $$
begin
  if not is_platform_admin() then return jsonb_build_object('error', 'not_admin'); end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', r.id, 'plan', r.plan, 'months', r.months, 'amount_egp', r.amount_egp,
      'status', r.status, 'sender_name', r.sender_name, 'sender_phone', r.sender_phone,
      'reference', r.reference, 'note', r.note, 'created_at', r.created_at,
      'reviewed_at', r.reviewed_at, 'review_note', r.review_note,
      'workspace', w.name, 'workspace_id', w.id, 'email', p.email
    ) order by (r.status = 'pending') desc, r.created_at desc)
    from payment_requests r
    join workspaces w on w.id = r.workspace_id
    left join profiles p on p.id = w.owner_id
    limit 100
  ), '[]'::jsonb);
end $$;

create or replace function admin_review_payment_request(p_id uuid, p_approve boolean, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare r payment_requests;
begin
  if not is_platform_admin() then return jsonb_build_object('error', 'not_admin'); end if;
  select * into r from payment_requests where id = p_id;
  if r.id is null then return jsonb_build_object('error', 'Request not found.'); end if;
  if r.status <> 'pending' then return jsonb_build_object('error', 'This request was already reviewed.'); end if;

  update payment_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_at = now(), reviewed_by = auth.uid(), review_note = btrim(coalesce(p_note, ''))
   where id = p_id;

  if p_approve then
    update workspaces set plan = r.plan where id = r.workspace_id;
    insert into subscriptions (workspace_id, plan, status, provider, current_period_end, updated_at)
    values (r.workspace_id, r.plan, 'active', 'manual_vodafone_cash',
            now() + (r.months || ' months')::interval, now())
    on conflict (workspace_id) do update
      set plan = excluded.plan, status = 'active', provider = excluded.provider,
          current_period_end = excluded.current_period_end, updated_at = now();
    insert into notifications (workspace_id, kind, title, body)
    values (r.workspace_id, 'system', 'Payment confirmed',
            'Your transfer was confirmed and the ' || r.plan::text || ' plan is active.');
  else
    insert into notifications (workspace_id, kind, title, body)
    values (r.workspace_id, 'system', 'Payment request rejected',
            coalesce(nullif(btrim(coalesce(p_note, '')), ''), 'We could not match your transfer. Please check the reference and submit again.'));
  end if;

  return jsonb_build_object('ok', true, 'status', case when p_approve then 'approved' else 'rejected' end);
end $$;

grant execute on function payment_config() to authenticated;
grant execute on function payment_request_create(plan_id, int, text, text, text, text) to authenticated;
grant execute on function payment_requests_mine() to authenticated;
grant execute on function admin_payment_requests() to authenticated;
grant execute on function admin_review_payment_request(uuid, boolean, text) to authenticated;
