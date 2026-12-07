-- ClientFlow schema: profiles, workspaces, clients, projects, files, versions,
-- feedback, approvals, notifications, plans, subscriptions, usage, audit, portal invites.
-- Every user-owned table is protected by Row Level Security.

create extension if not exists "pgcrypto";

-- ---------- enums ----------
do $$ begin
  create type project_status as enum ('draft','active','review','approved','completed','archived');
exception when duplicate_object then null; end $$;
do $$ begin
  create type member_role as enum ('owner','admin','member');
exception when duplicate_object then null; end $$;
do $$ begin
  create type plan_id as enum ('free','starter','pro','agency');
exception when duplicate_object then null; end $$;
do $$ begin
  create type feedback_author as enum ('client','owner');
exception when duplicate_object then null; end $$;

-- ---------- profiles ----------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role member_role not null default 'owner',
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- workspaces ----------
create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references profiles(id) on delete cascade,
  plan plan_id not null default 'free',
  brand_name text not null default '',
  brand_color text not null default '#4f46e5',
  created_at timestamptz not null default now()
);
create index if not exists workspaces_owner_idx on workspaces(owner_id);

create table if not exists workspace_members (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role member_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

-- ---------- clients ----------
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  company text not null default '',
  email text not null default '',
  phone text not null default '',
  notes text not null default '',
  archived boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists clients_workspace_idx on clients(workspace_id);
create index if not exists clients_name_idx on clients(workspace_id, lower(name));

-- ---------- projects ----------
create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  title text not null,
  description text not null default '',
  status project_status not null default 'draft',
  start_date date,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_workspace_idx on projects(workspace_id);
create index if not exists projects_client_idx on projects(client_id);
create index if not exists projects_status_idx on projects(workspace_id, status);

-- ---------- files & versions ----------
create table if not exists project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  name text not null,
  current_version int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists project_files_project_idx on project_files(project_id);

create table if not exists file_versions (
  id uuid primary key default gen_random_uuid(),
  file_id uuid not null references project_files(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  version int not null,
  size bigint not null default 0,
  mime text not null default '',
  note text not null default '',
  storage_path text not null,
  uploaded_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  unique (file_id, version)
);
create index if not exists file_versions_project_idx on file_versions(project_id);

-- ---------- feedback ----------
create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  file_version_id uuid references file_versions(id) on delete set null,
  author_name text not null,
  author_type feedback_author not null default 'owner',
  body text not null check (length(body) between 1 and 4000),
  timestamp_seconds numeric,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists feedback_project_idx on feedback(project_id);

-- ---------- approvals ----------
create table if not exists approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  file_version_id uuid not null references file_versions(id) on delete cascade,
  file_name text not null,
  version int not null,
  approved_by_name text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  unique (file_version_id)
);
create index if not exists approvals_project_idx on approvals(project_id);

-- ---------- notifications ----------
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  kind text not null default 'system',
  title text not null,
  body text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_workspace_idx on notifications(workspace_id, read);

-- ---------- portal invites ----------
create table if not exists portal_invites (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  token text not null unique,
  revoked boolean not null default false,
  visits int not null default 0,
  last_visit timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists portal_invites_project_idx on portal_invites(project_id);

-- ---------- plans, subscriptions, usage, audit ----------
create table if not exists plans (
  id plan_id primary key,
  name text not null,
  price int not null,
  clients int not null,
  projects int not null,
  storage_mb int not null,
  seats int not null
);
insert into plans (id, name, price, clients, projects, storage_mb, seats) values
  ('free','Free',0,3,3,500,1),
  ('starter','Starter',9,15,20,5000,1),
  ('pro','Pro',19,60,100,25000,3),
  ('agency','Agency',39,100000,100000,100000,10)
on conflict (id) do update set price = excluded.price, clients = excluded.clients, projects = excluded.projects,
  storage_mb = excluded.storage_mb, seats = excluded.seats;

create table if not exists subscriptions (
  workspace_id uuid primary key references workspaces(id) on delete cascade,
  plan plan_id not null default 'free',
  status text not null default 'active',
  provider text not null default 'none',
  provider_customer_id text,
  provider_subscription_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists usage_events (
  id bigserial primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  kind text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists usage_events_ws_idx on usage_events(workspace_id, created_at desc);

create table if not exists audit_logs (
  id bigserial primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid,
  actor text not null,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_ws_idx on audit_logs(workspace_id, created_at desc);

-- ---------- helper functions ----------
create or replace function is_workspace_member(ws uuid) returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from workspaces w where w.id = ws and w.owner_id = auth.uid())
      or exists (select 1 from workspace_members m where m.workspace_id = ws and m.user_id = auth.uid());
$$;

create or replace function project_workspace(p uuid) returns uuid
language sql security definer stable set search_path = public as $$
  select workspace_id from projects where id = p;
$$;

-- new user bootstrap: profile + workspace + subscription
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare ws_id uuid; display text;
begin
  display := coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1));
  insert into profiles (id, email, full_name) values (new.id, new.email, display) on conflict (id) do nothing;
  insert into workspaces (name, owner_id, brand_name) values (display || '''s workspace', new.id, display) returning id into ws_id;
  insert into workspace_members (workspace_id, user_id, role) values (ws_id, new.id, 'owner');
  insert into subscriptions (workspace_id, plan) values (ws_id, 'free');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

drop trigger if exists projects_touch on projects;
create trigger projects_touch before update on projects for each row execute function touch_updated_at();

-- ---------- RLS ----------
alter table profiles enable row level security;
alter table workspaces enable row level security;
alter table workspace_members enable row level security;
alter table clients enable row level security;
alter table projects enable row level security;
alter table project_files enable row level security;
alter table file_versions enable row level security;
alter table feedback enable row level security;
alter table approvals enable row level security;
alter table notifications enable row level security;
alter table portal_invites enable row level security;
alter table subscriptions enable row level security;
alter table usage_events enable row level security;
alter table audit_logs enable row level security;
alter table plans enable row level security;

-- profiles: read/update self; admins read all
drop policy if exists profiles_self on profiles;
create policy profiles_self on profiles for select using (id = auth.uid() or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'));
drop policy if exists profiles_update_self on profiles;
create policy profiles_update_self on profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- workspaces
drop policy if exists workspaces_member on workspaces;
create policy workspaces_member on workspaces for all using (is_workspace_member(id)) with check (owner_id = auth.uid());

-- members
drop policy if exists members_member on workspace_members;
create policy members_member on workspace_members for all using (is_workspace_member(workspace_id));

-- generic workspace-scoped tables
drop policy if exists clients_member on clients;
create policy clients_member on clients for all using (is_workspace_member(workspace_id)) with check (is_workspace_member(workspace_id));

drop policy if exists projects_member on projects;
create policy projects_member on projects for all using (is_workspace_member(workspace_id)) with check (is_workspace_member(workspace_id));

drop policy if exists project_files_member on project_files;
create policy project_files_member on project_files for all using (is_workspace_member(project_workspace(project_id)));

drop policy if exists file_versions_member on file_versions;
create policy file_versions_member on file_versions for all using (is_workspace_member(project_workspace(project_id)));

drop policy if exists feedback_member on feedback;
create policy feedback_member on feedback for all using (is_workspace_member(project_workspace(project_id)));

drop policy if exists approvals_member on approvals;
create policy approvals_member on approvals for all using (is_workspace_member(project_workspace(project_id)));

drop policy if exists notifications_member on notifications;
create policy notifications_member on notifications for all using (is_workspace_member(workspace_id));

drop policy if exists invites_member on portal_invites;
create policy invites_member on portal_invites for all using (is_workspace_member(project_workspace(project_id)));

drop policy if exists subscriptions_member on subscriptions;
create policy subscriptions_member on subscriptions for all using (is_workspace_member(workspace_id));

drop policy if exists usage_member on usage_events;
create policy usage_member on usage_events for select using (is_workspace_member(workspace_id));
drop policy if exists usage_insert on usage_events;
create policy usage_insert on usage_events for insert with check (is_workspace_member(workspace_id));

drop policy if exists audit_member on audit_logs;
create policy audit_member on audit_logs for select using (is_workspace_member(workspace_id));
drop policy if exists audit_insert on audit_logs;
create policy audit_insert on audit_logs for insert with check (is_workspace_member(workspace_id));

drop policy if exists plans_read on plans;
create policy plans_read on plans for select using (true);

-- ---------- client portal RPCs (token scoped, no auth required) ----------
create or replace function portal_get(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare inv portal_invites; prj projects; cl clients; ws workspaces;
begin
  select * into inv from portal_invites where token = p_token and revoked = false;
  if inv.id is null then return jsonb_build_object('error','invalid_token'); end if;
  select * into prj from projects where id = inv.project_id;
  select * into cl from clients where id = inv.client_id;
  select * into ws from workspaces where id = prj.workspace_id;
  update portal_invites set visits = visits + 1, last_visit = now() where id = inv.id;
  insert into usage_events (workspace_id, kind) values (prj.workspace_id, 'portal_visit');
  return jsonb_build_object(
    'project', to_jsonb(prj),
    'client', jsonb_build_object('name', cl.name, 'company', cl.company),
    'workspace', jsonb_build_object('brand_name', ws.brand_name, 'brand_color', ws.brand_color),
    'files', coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at desc) from project_files f where f.project_id = prj.id), '[]'::jsonb),
    'versions', coalesce((select jsonb_agg(to_jsonb(v) order by v.created_at desc) from file_versions v where v.project_id = prj.id), '[]'::jsonb),
    'feedback', coalesce((select jsonb_agg(to_jsonb(fb) order by fb.created_at desc) from feedback fb where fb.project_id = prj.id), '[]'::jsonb),
    'approvals', coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at desc) from approvals a where a.project_id = prj.id), '[]'::jsonb)
  );
end $$;

create or replace function portal_add_feedback(p_token text, p_body text, p_version uuid, p_seconds numeric)
returns jsonb language plpgsql security definer set search_path = public as $$
declare inv portal_invites; cl clients; prj projects; row feedback;
begin
  select * into inv from portal_invites where token = p_token and revoked = false;
  if inv.id is null then return jsonb_build_object('error','invalid_token'); end if;
  if length(trim(p_body)) < 1 or length(p_body) > 4000 then return jsonb_build_object('error','invalid_body'); end if;
  select * into prj from projects where id = inv.project_id;
  select * into cl from clients where id = inv.client_id;
  insert into feedback (project_id, file_version_id, author_name, author_type, body, timestamp_seconds)
    values (prj.id, p_version, cl.name, 'client', trim(p_body), p_seconds) returning * into row;
  insert into notifications (workspace_id, project_id, kind, title, body)
    values (prj.workspace_id, prj.id, 'feedback', 'New client feedback', cl.name || ' left feedback on ' || prj.title);
  insert into audit_logs (workspace_id, project_id, actor, action, detail)
    values (prj.workspace_id, prj.id, cl.name, 'Client feedback', left(trim(p_body), 90));
  return to_jsonb(row);
end $$;

create or replace function portal_approve(p_token text, p_version uuid, p_name text, p_note text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare inv portal_invites; cl clients; prj projects; v file_versions; f project_files; row approvals;
begin
  select * into inv from portal_invites where token = p_token and revoked = false;
  if inv.id is null then return jsonb_build_object('error','invalid_token'); end if;
  select * into prj from projects where id = inv.project_id;
  select * into cl from clients where id = inv.client_id;
  select * into v from file_versions where id = p_version and project_id = prj.id;
  if v.id is null then return jsonb_build_object('error','version_not_found'); end if;
  if exists (select 1 from approvals where file_version_id = v.id) then return jsonb_build_object('error','already_approved'); end if;
  select * into f from project_files where id = v.file_id;
  insert into approvals (project_id, file_version_id, file_name, version, approved_by_name, note)
    values (prj.id, v.id, f.name, v.version, coalesce(nullif(trim(p_name),''), cl.name), coalesce(p_note,'')) returning * into row;
  update projects set status = 'approved' where id = prj.id and status not in ('completed');
  insert into notifications (workspace_id, project_id, kind, title, body)
    values (prj.workspace_id, prj.id, 'approval', 'Version approved', coalesce(nullif(trim(p_name),''), cl.name) || ' approved ' || f.name || ' v' || v.version);
  insert into audit_logs (workspace_id, project_id, actor, action, detail)
    values (prj.workspace_id, prj.id, coalesce(nullif(trim(p_name),''), cl.name), 'Approved', f.name || ' v' || v.version);
  return to_jsonb(row);
end $$;

revoke all on function portal_get(text) from public;
revoke all on function portal_add_feedback(text, text, uuid, numeric) from public;
revoke all on function portal_approve(text, uuid, text, text) from public;
grant execute on function portal_get(text) to anon, authenticated;
grant execute on function portal_add_feedback(text, text, uuid, numeric) to anon, authenticated;
grant execute on function portal_approve(text, uuid, text, text) to anon, authenticated;

-- ---------- storage ----------
insert into storage.buckets (id, name, public) values ('project-files', 'project-files', false)
on conflict (id) do nothing;

drop policy if exists "project files read" on storage.objects;
create policy "project files read" on storage.objects for select using (
  bucket_id = 'project-files' and (storage.foldername(name))[1] in (
    select w.id::text from workspaces w where w.owner_id = auth.uid()
    union select m.workspace_id::text from workspace_members m where m.user_id = auth.uid()
  )
);

drop policy if exists "project files write" on storage.objects;
create policy "project files write" on storage.objects for insert with check (
  bucket_id = 'project-files' and (storage.foldername(name))[1] in (
    select w.id::text from workspaces w where w.owner_id = auth.uid()
    union select m.workspace_id::text from workspace_members m where m.user_id = auth.uid()
  )
);
