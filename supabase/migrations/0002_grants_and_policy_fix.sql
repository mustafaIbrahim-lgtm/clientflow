-- Grants for the API roles (tables created in the SQL editor are not auto-granted)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.plans to anon, authenticated;
grant usage, select on all sequences in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;

-- profiles: the admin clause in the select policy queried profiles itself, which recursed.
drop policy if exists profiles_self on profiles;
drop policy if exists profiles_admin_read on profiles;
create policy profiles_self on profiles for select using (id = auth.uid());
create or replace function is_platform_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin');
$$;
create policy profiles_admin_read on profiles for select using (is_platform_admin());
