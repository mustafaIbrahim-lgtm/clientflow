-- 0005: admin alerts for wallet transfers that are waiting
--
-- Why: with no email provider connected, nothing tells the admin that a client
-- submitted a transfer. The panel itself has to do it: the sidebar polls this
-- one small function and shows a count, so the admin sees work waiting without
-- opening the page.
--
-- It returns counts only. The request rows (names, phones, references) stay
-- behind admin_payment_requests().

create or replace function admin_payment_alerts()
returns jsonb language plpgsql security definer stable set search_path = public as $$
declare v jsonb;
begin
  if not is_platform_admin() then return jsonb_build_object('error', 'not_admin'); end if;
  select jsonb_build_object(
    'pending', count(*),
    'amount_egp', coalesce(sum(r.amount_egp), 0),
    'newest_at', max(r.created_at),
    'newest_workspace', (array_agg(w.name order by r.created_at desc))[1],
    'newest_plan', (array_agg(r.plan::text order by r.created_at desc))[1]
  ) into v
  from payment_requests r
  join workspaces w on w.id = r.workspace_id
  where r.status = 'pending';
  return v;
end $$;

grant execute on function admin_payment_alerts() to authenticated;
