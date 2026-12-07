-- 0003: admin panel server functions + portal file access
--
-- Why functions and not an edge function with the service key: this project
-- uses Supabase's new API keys, where the secret key is not accepted as the
-- service_role JWT by the REST layer (verified: 403 permission denied), and a
-- static site must never carry a service key anyway. A SECURITY DEFINER
-- function runs with the table owner's privileges, so the admin work happens
-- server-side and the browser only ever holds the caller's own JWT.

create or replace function admin_overview()
returns jsonb language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
  if not is_platform_admin() then return jsonb_build_object('error', 'not_admin'); end if;
  select jsonb_build_object(
    'users', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'email', p.email, 'full_name', p.full_name,
        'role', p.role, 'suspended', p.suspended, 'created_at', p.created_at
      ) order by p.created_at desc) from profiles p), '[]'::jsonb),
    'workspaces', coalesce((
      select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'owner_id', w.owner_id, 'plan', w.plan))
      from workspaces w), '[]'::jsonb),
    'subscriptions', coalesce((
      select jsonb_agg(jsonb_build_object('plan', s.plan, 'status', s.status)) from subscriptions s), '[]'::jsonb),
    'projects', (select count(*) from projects),
    'clients', (select count(*) from clients),
    'files', (select count(*) from file_versions),
    'approvals', (select count(*) from approvals),
    'portalVisits', coalesce((select sum(visits) from portal_invites), 0),
    'registrations', (select count(*) from profiles),
    'activeUsers', coalesce((select count(distinct actor) from audit_logs), 0),
    'mrr', coalesce((
      select sum(case s.status when 'active' then
        (case s.plan when 'starter' then 9 when 'pro' then 19 when 'agency' then 39 else 0 end)
        else 0 end) from subscriptions s), 0)
  ) into result;
  return result;
end $$;

create or replace function admin_set_suspended(p_user uuid, p_suspended boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then return jsonb_build_object('error', 'not_admin'); end if;
  if p_user = auth.uid() then return jsonb_build_object('error', 'You cannot suspend your own account.'); end if;
  update profiles set suspended = p_suspended where id = p_user;
  return jsonb_build_object('ok', true);
end $$;

create or replace function admin_set_plan(p_workspace uuid, p_plan plan_id)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not is_platform_admin() then return jsonb_build_object('error', 'not_admin'); end if;
  update workspaces set plan = p_plan where id = p_workspace;
  update subscriptions
     set plan = p_plan,
         status = case when p_plan = 'free' then 'active' else 'pending_payment' end,
         provider = 'not_configured'
   where workspace_id = p_workspace;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function admin_overview() to authenticated;
grant execute on function admin_set_suspended(uuid, boolean) to authenticated;
grant execute on function admin_set_plan(uuid, plan_id) to authenticated;

-- Portal visitors have no account, so they cannot sign a storage URL
-- themselves. This lets the anon role sign a URL only for objects that exist as
-- a real file version; the portal still only receives paths for its own token.
drop policy if exists "project files portal read" on storage.objects;
create policy "project files portal read" on storage.objects for select to anon using (
  bucket_id = 'project-files'
  and exists (select 1 from public.file_versions v where v.storage_path = storage.objects.name)
);
