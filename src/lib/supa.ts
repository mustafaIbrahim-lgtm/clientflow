// Supabase backend. Reads come from an in-memory cache hydrated at sign-in so the UI stays
// synchronous; writes are optimistic and mirrored to Postgres (RLS enforced server-side).
import { createClient as createSbClient } from '@supabase/supabase-js'
import { PLANS, planOf, type AdminOverview, type PaymentAlerts, type PaymentConfig, type PaymentRequest, type PaymentRequestInput } from './types'
import type {
  ActivityLog, Approval, Client, Feedback, FileVersion, Invite, Notification, PlanId, Profile, Project,
  ProjectFile, ProjectStatus, Subscription, UsageEvent, Workspace,
} from './types'

export const sb = createSbClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  { auth: { persistSession: true, autoRefreshToken: true } },
)

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`)
const now = () => new Date().toISOString()

type State = {
  profile: Profile | null
  workspace: Workspace | null
  clients: Client[]; projects: Project[]; files: ProjectFile[]; versions: FileVersion[]
  feedback: Feedback[]; approvals: Approval[]; notifications: Notification[]; invites: Invite[]
  activity: ActivityLog[]; usage: UsageEvent[]; subscription: Subscription | null
}

const state: State = {
  profile: null, workspace: null, clients: [], projects: [], files: [], versions: [], feedback: [],
  approvals: [], notifications: [], invites: [], activity: [], usage: [], subscription: null,
}

let onError: (msg: string) => void = () => {}
export const setErrorHandler = (fn: (msg: string) => void) => { onError = fn }
const fail = (label: string, err: any) => {
  const msg = err?.message || String(err)
  console.error(`[clientflow] ${label} failed:`, err)
  onError(`${label}: ${msg}`)
}

function wsId() { return state.workspace?.id || '' }

async function hydrate() {
  const { data: { session } } = await sb.auth.getSession()
  if (!session) { state.profile = null; state.workspace = null; return }
  const [{ data: profile }, { data: workspace }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle(),
    sb.from('workspaces').select('*').eq('owner_id', session.user.id).maybeSingle(),
  ])
  state.profile = (profile as Profile) || null
  state.workspace = (workspace as Workspace) || null
  if (!state.workspace) return
  const id = state.workspace.id
  const [c, p, f, v, fb, ap, nt, inv, au, us, sub] = await Promise.all([
    sb.from('clients').select('*').eq('workspace_id', id),
    sb.from('projects').select('*').eq('workspace_id', id),
    sb.from('project_files').select('*, projects!inner(workspace_id)').eq('projects.workspace_id', id),
    sb.from('file_versions').select('*, projects!inner(workspace_id)').eq('projects.workspace_id', id),
    sb.from('feedback').select('*, projects!inner(workspace_id)').eq('projects.workspace_id', id),
    sb.from('approvals').select('*, projects!inner(workspace_id)').eq('projects.workspace_id', id),
    sb.from('notifications').select('*').eq('workspace_id', id).order('created_at', { ascending: false }),
    sb.from('portal_invites').select('*, projects!inner(workspace_id)').eq('projects.workspace_id', id),
    sb.from('audit_logs').select('*').eq('workspace_id', id).order('created_at', { ascending: false }).limit(200),
    sb.from('usage_events').select('*').eq('workspace_id', id).order('created_at', { ascending: false }).limit(500),
    sb.from('subscriptions').select('*').eq('workspace_id', id).maybeSingle(),
  ])
  state.clients = (c.data || []) as Client[]
  state.projects = (p.data || []) as Project[]
  state.files = (f.data || []) as ProjectFile[]
  state.versions = (v.data || []) as FileVersion[]
  state.feedback = (fb.data || []) as Feedback[]
  state.approvals = (ap.data || []) as Approval[]
  state.notifications = (nt.data || []) as Notification[]
  state.invites = (inv.data || []) as Invite[]
  state.activity = (au.data || []) as ActivityLog[]
  state.usage = (us.data || []) as UsageEvent[]
  state.subscription = (sub.data as Subscription) || null
}

export const ready = hydrate()
export const refreshAll = hydrate

// ---------- auth ----------
export async function signUp(email: string, password: string, fullName: string) {
  const { error } = await sb.auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim() } } })
  if (error) throw new Error(error.message)
  await hydrate()
  if (!state.workspace) throw new Error('Account created, but the workspace was not provisioned. Check the new-user trigger in Supabase.')
}

export async function signIn(email: string, password: string) {
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error(error.message)
  await hydrate()
}

export async function signOut() {
  await sb.auth.signOut()
  state.profile = null; state.workspace = null
}

export async function resetPassword(email: string, newPassword: string) {
  const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + window.location.pathname + '#/reset' })
  if (error) throw new Error(error.message)
  throw new Error('Supabase emailed a reset link to that address. Open it, then set the new password there.')
}

export const currentProfile = () => state.profile
export const currentWorkspace = () => state.workspace

export function updateProfile(patch: Partial<Profile>) {
  if (!state.profile) return
  Object.assign(state.profile, patch)
  sb.from('profiles').update(patch).eq('id', state.profile.id).then(({ error }) => error && fail('Profile save', error))
}

export function updateWorkspace(patch: Partial<Workspace>) {
  if (!state.workspace) return
  Object.assign(state.workspace, patch)
  sb.from('workspaces').update(patch).eq('id', state.workspace.id).then(({ error }) => error && fail('Workspace save', error))
}

// ---------- activity / usage ----------
export function log(action: string, detail: string, projectId: string | null = null, actor?: string) {
  const row: ActivityLog = { id: uid(), workspace_id: wsId(), project_id: projectId, actor: actor || state.profile?.full_name || 'System', action, detail, created_at: now() }
  state.activity.unshift(row)
  sb.from('audit_logs').insert({ workspace_id: row.workspace_id, project_id: row.project_id, actor: row.actor, action: row.action, detail: row.detail })
    .then(({ error }) => error && fail('Activity log', error))
}

export function track(kind: UsageEvent['kind']) {
  const row: UsageEvent = { id: uid(), workspace_id: wsId(), kind, created_at: now() }
  state.usage.unshift(row)
  sb.from('usage_events').insert({ workspace_id: row.workspace_id, kind }).then(({ error }) => error && fail('Usage event', error))
}

function notify(title: string, body: string, kind: Notification['kind'], projectId: string | null = null) {
  const row: Notification = { id: uid(), workspace_id: wsId(), project_id: projectId, kind, title, body, read: false, created_at: now() }
  state.notifications.unshift(row)
  sb.from('notifications').insert({ workspace_id: row.workspace_id, project_id: row.project_id, kind, title, body })
    .then(({ error }) => error && fail('Notification', error))
}

// ---------- clients ----------
export function listClients(includeArchived = false): Client[] {
  return state.clients.filter((c) => includeArchived || !c.archived).sort((a, b) => a.name.localeCompare(b.name))
}

export function createClient(input: Pick<Client, 'name' | 'company' | 'email' | 'phone' | 'notes'>): Client {
  const plan = planOf(state.workspace?.plan || 'free')
  if (listClients(false).length >= plan.clients) throw new Error(`Your ${plan.name} plan allows ${plan.clients} clients. Upgrade to add more.`)
  const row: Client = { id: uid(), workspace_id: wsId(), ...input, archived: false, created_at: now() }
  state.clients.push(row)
  sb.from('clients').insert({ id: row.id, workspace_id: row.workspace_id, name: row.name, company: row.company, email: row.email, phone: row.phone, notes: row.notes })
    .then(({ error }) => error && fail('Create client', error))
  log('Client created', row.name)
  track('client_created')
  return row
}

export function updateClient(id: string, patch: Partial<Client>) {
  const row = state.clients.find((c) => c.id === id)
  if (row) Object.assign(row, patch)
  sb.from('clients').update(patch).eq('id', id).then(({ error }) => error && fail('Update client', error))
}

export function deleteClient(id: string) {
  state.clients = state.clients.filter((c) => c.id !== id)
  const projectIds = state.projects.filter((p) => p.client_id === id).map((p) => p.id)
  state.projects = state.projects.filter((p) => p.client_id !== id)
  sb.from('clients').delete().eq('id', id).then(({ error }) => error && fail('Delete client', error))
  log('Client deleted', `${projectIds.length} project(s) removed with it`)
}

// ---------- projects ----------
export function listProjects(): Project[] {
  return [...state.projects].sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
}
export const getProject = (id: string) => state.projects.find((p) => p.id === id) || null

export function createProject(input: { client_id: string; title: string; description: string; status: ProjectStatus; start_date: string; due_date: string }): Project {
  const plan = planOf(state.workspace?.plan || 'free')
  const open = state.projects.filter((p) => p.status !== 'archived' && p.status !== 'completed').length
  if (open >= plan.projects) throw new Error(`Your ${plan.name} plan allows ${plan.projects} active projects. Upgrade to add more.`)
  const row: Project = { id: uid(), workspace_id: wsId(), ...input, created_at: now(), updated_at: now() }
  state.projects.push(row)
  sb.from('projects').insert({ id: row.id, workspace_id: row.workspace_id, client_id: row.client_id, title: row.title, description: row.description, status: row.status, start_date: row.start_date || null, due_date: row.due_date || null })
    .then(({ error }) => error && fail('Create project', error))
  log('Project created', row.title, row.id)
  track('project_created')
  return row
}

export function updateProject(id: string, patch: Partial<Project>) {
  const before = getProject(id)
  const row = state.projects.find((p) => p.id === id)
  if (row) Object.assign(row, patch, { updated_at: now() })
  sb.from('projects').update(patch).eq('id', id).then(({ error }) => error && fail('Update project', error))
  if (patch.status && before && patch.status !== before.status) {
    log('Status changed', `${before.status} → ${patch.status}`, id)
    notify('Project status updated', `${before.title} is now ${patch.status}.`, 'status', id)
  }
}

export function deleteProject(id: string) {
  state.projects = state.projects.filter((p) => p.id !== id)
  sb.from('projects').delete().eq('id', id).then(({ error }) => error && fail('Delete project', error))
  log('Project deleted', 'Project and its files removed')
}

// ---------- files ----------
export const listFiles = (projectId: string) => state.files.filter((f) => f.project_id === projectId)
export const listVersions = (projectId: string) => state.versions.filter((v) => v.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at))
export const versionsOfFile = (fileId: string) => state.versions.filter((v) => v.file_id === fileId).sort((a, b) => b.version - a.version)

export async function uploadVersion(opts: { projectId: string; fileId?: string; fileName: string; file: File; note: string; onProgress?: (pct: number) => void }): Promise<FileVersion> {
  const plan = planOf(state.workspace?.plan || 'free')
  const usedMb = state.versions.reduce((s, v) => s + v.size, 0) / (1024 * 1024)
  if (usedMb + opts.file.size / (1024 * 1024) > plan.storage_mb) throw new Error(`This upload would exceed your ${plan.name} plan's ${plan.storage_mb} MB of storage.`)
  if (opts.file.size > 50 * 1024 * 1024) throw new Error('Files are limited to 50 MB.')
  const allowed = ['video/mp4', 'video/quicktime', 'video/webm', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'application/zip', 'audio/mpeg', 'audio/wav']
  if (!allowed.includes(opts.file.type)) throw new Error('Unsupported file type. Upload video, image, PDF, audio or zip files.')

  let file = opts.fileId ? state.files.find((f) => f.id === opts.fileId) : undefined
  if (!file) {
    file = { id: uid(), project_id: opts.projectId, name: opts.fileName, current_version: 0, created_at: now() }
    state.files.push(file)
    const { error } = await sb.from('project_files').insert({ id: file.id, project_id: file.project_id, name: file.name })
    if (error) { fail('Create file record', error); throw new Error(error.message) }
  }
  const version = (file.current_version || 0) + 1
  const path = `${wsId()}/${opts.projectId}/${file.id}/v${version}-${opts.fileName.replace(/[^\w.\-]+/g, '_')}`
  opts.onProgress?.(10)
  const up = await sb.storage.from('project-files').upload(path, opts.file, { upsert: false, contentType: opts.file.type })
  if (up.error) throw new Error(`Storage upload failed: ${up.error.message}`)
  opts.onProgress?.(75)
  const row: FileVersion = { id: uid(), file_id: file.id, project_id: opts.projectId, version, size: opts.file.size, mime: opts.file.type,
    note: opts.note, uploaded_by: state.profile?.full_name || 'Owner', created_at: now(), storage_path: path }
  const { error } = await sb.from('file_versions').insert({ id: row.id, file_id: row.file_id, project_id: row.project_id, version, size: row.size, mime: row.mime, note: row.note, storage_path: path, uploaded_by: state.profile?.id })
  if (error) throw new Error(error.message)
  await sb.from('project_files').update({ current_version: version }).eq('id', file.id)
  state.versions.push(row)
  file.current_version = version
  opts.onProgress?.(100)
  log('File uploaded', `${opts.fileName} v${version}`, opts.projectId)
  track('file_upload')
  return row
}

export async function downloadVersion(version: FileVersion): Promise<Blob | null> {
  if (!version.storage_path) return null
  const { data, error } = await sb.storage.from('project-files').createSignedUrl(version.storage_path, 120)
  if (error || !data) { fail('Download link', error); return null }
  const res = await fetch(data.signedUrl)
  return res.ok ? res.blob() : null
}

export function deleteVersion(version: FileVersion) {
  state.versions = state.versions.filter((v) => v.id !== version.id)
  if (version.storage_path) sb.storage.from('project-files').remove([version.storage_path]).then(() => {})
  sb.from('file_versions').delete().eq('id', version.id).then(({ error }) => error && fail('Delete version', error))
  log('File version deleted', `v${version.version}`, version.project_id)
}

// ---------- feedback / approvals ----------
export const listFeedback = (projectId: string) => state.feedback.filter((f) => f.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at))

export function addFeedback(input: { projectId: string; fileVersionId: string | null; authorName: string; authorType: 'client' | 'owner'; body: string; timestampSeconds: number | null }) {
  if (!input.body.trim()) throw new Error('Write a comment before submitting.')
  const row: Feedback = { id: uid(), project_id: input.projectId, file_version_id: input.fileVersionId, author_name: input.authorName,
    author_type: input.authorType, body: input.body.trim(), timestamp_seconds: input.timestampSeconds, resolved: false, created_at: now() }
  state.feedback.unshift(row)
  sb.from('feedback').insert({ id: row.id, project_id: row.project_id, file_version_id: row.file_version_id, author_name: row.author_name, author_type: row.author_type, body: row.body, timestamp_seconds: row.timestamp_seconds })
    .then(({ error }) => error && fail('Add feedback', error))
  log(input.authorType === 'client' ? 'Client feedback' : 'Feedback added', row.body.slice(0, 90), input.projectId, input.authorName)
  return row
}

export function resolveFeedback(id: string) {
  const row = state.feedback.find((f) => f.id === id)
  if (row) row.resolved = !row.resolved
  if (row) sb.from('feedback').update({ resolved: row.resolved }).eq('id', id).then(({ error }) => error && fail('Resolve feedback', error))
}

export const listApprovals = (projectId: string) => state.approvals.filter((a) => a.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at))

export function approveVersion(input: { projectId: string; version: FileVersion; fileName: string; approvedByName: string; note: string }): Approval {
  if (state.approvals.some((a) => a.file_version_id === input.version.id)) throw new Error('This version is already approved.')
  const row: Approval = { id: uid(), project_id: input.projectId, file_version_id: input.version.id, file_name: input.fileName,
    version: input.version.version, approved_by_name: input.approvedByName, note: input.note.trim(), created_at: now() }
  state.approvals.unshift(row)
  sb.from('approvals').insert({ id: row.id, project_id: row.project_id, file_version_id: row.file_version_id, file_name: row.file_name, version: row.version, approved_by_name: row.approved_by_name, note: row.note })
    .then(({ error }) => error && fail('Record approval', error))
  const project = getProject(input.projectId)
  if (project && !['approved', 'completed'].includes(project.status)) updateProject(project.id, { status: 'approved' })
  log('Approved', `${input.fileName} v${input.version.version} by ${input.approvedByName}`, input.projectId, input.approvedByName)
  return row
}

// ---------- notifications ----------
export const listNotifications = () => [...state.notifications].sort((a, b) => b.created_at.localeCompare(a.created_at))
export function markNotificationRead(id: string) {
  const n = state.notifications.find((x) => x.id === id); if (n) n.read = true
  sb.from('notifications').update({ read: true }).eq('id', id).then(({ error }) => error && fail('Notification read', error))
}
export function markAllNotificationsRead() {
  state.notifications.forEach((n) => { n.read = true })
  sb.from('notifications').update({ read: true }).eq('workspace_id', wsId()).eq('read', false).then(({ error }) => error && fail('Notifications read', error))
}

// ---------- portal ----------
export function getInviteForProject(projectId: string): Invite {
  const existing = state.invites.find((i) => i.project_id === projectId && !i.revoked)
  if (existing) return existing
  const project = getProject(projectId)
  const invite: Invite = { id: uid(), token: (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 20) : `${Date.now()}`), project_id: projectId, client_id: project?.client_id || '', created_at: now(), revoked: false, last_visit: null, visits: 0 }
  state.invites.push(invite)
  sb.from('portal_invites').insert({ id: invite.id, project_id: invite.project_id, client_id: invite.client_id, token: invite.token })
    .then(({ error }) => error && fail('Create portal link', error))
  log('Portal link created', project?.title || '', projectId)
  return invite
}

export function revokeInvite(inviteId: string) {
  const i = state.invites.find((x) => x.id === inviteId); if (i) i.revoked = true
  sb.from('portal_invites').update({ revoked: true }).eq('id', inviteId).then(({ error }) => error && fail('Revoke link', error))
  log('Portal link revoked', '')
}

export const inviteByToken = (token: string) => state.invites.find((i) => i.token === token && !i.revoked) || null
export function recordPortalVisit() { /* visits are counted server-side by portal_get */ }

export interface PortalBundle {
  project: Project
  client: { name: string; company: string }
  workspace: { brand_name: string; brand_color: string }
  files: ProjectFile[]; versions: FileVersion[]; feedback: Feedback[]; approvals: Approval[]
}

export async function loadPortal(token: string): Promise<PortalBundle | null> {
  const { data, error } = await sb.rpc('portal_get', { p_token: token })
  if (error) { fail('Open portal', error); return null }
  if (!data || data.error) return null
  return data as PortalBundle
}

export async function portalAddFeedback(token: string, body: string, versionId: string | null, seconds: number | null) {
  const { data, error } = await sb.rpc('portal_add_feedback', { p_token: token, p_body: body, p_version: versionId, p_seconds: seconds })
  if (error) throw new Error(error.message)
  if (data?.error) throw new Error(String(data.error))
  return data as Feedback
}

export async function portalApprove(token: string, versionId: string, name: string, note: string) {
  const { data, error } = await sb.rpc('portal_approve', { p_token: token, p_version: versionId, p_name: name, p_note: note })
  if (error) throw new Error(error.message)
  if (data?.error) throw new Error(String(data.error))
  return data as Approval
}

// ---------- analytics / admin ----------
export function analytics() {
  const projects = state.projects
  const clients = state.clients.filter((c) => !c.archived)
  const today = new Date().toISOString().slice(0, 10)
  const pending = projects.filter((p) => ['review', 'active'].includes(p.status)).length
  const overdue = projects.filter((p) => p.due_date && p.due_date < today && !['approved', 'completed', 'archived'].includes(p.status)).length
  const storageMb = state.versions.reduce((s, v) => s + v.size, 0) / (1024 * 1024)
  return {
    clients: clients.length, projects: projects.length, pending, overdue,
    approvals: state.approvals.length,
    portalVisits: state.usage.filter((u) => u.kind === 'portal_visit').length,
    storageMb: Math.round(storageMb * 10) / 10,
    plan: planOf(state.workspace?.plan || 'free'),
    mrr: state.subscription?.status === 'active' ? planOf(state.subscription.plan).price : 0,
    registrations: 1,
  }
}

export const activityFor = (projectId?: string) => (projectId ? state.activity.filter((a) => a.project_id === projectId) : state.activity).slice(0, 40)

export const isAdmin = () => state.profile?.role === 'admin'
export function adminOverview() {
  return {
    users: state.profile ? [state.profile] : [], workspaces: state.workspace ? [state.workspace] : [],
    subscriptions: state.subscription ? [state.subscription] : [], projects: state.projects.length, clients: state.clients.length,
    files: state.versions.length, mrr: state.subscription?.status === 'active' ? planOf(state.subscription.plan).price : 0,
    registrations: state.profile ? 1 : 0, activeUsers: state.profile ? 1 : 0,
    portalVisits: state.usage.filter((u) => u.kind === 'portal_visit').length, approvals: state.approvals.length,
  }
}
export function setUserSuspended() { /* platform admin runs with a service role; not available from the client */ }
export function setWorkspacePlan(workspaceId: string, plan: PlanId) { changePlan(plan) }

export function changePlan(plan: PlanId) {
  if (!state.workspace) return
  state.workspace.plan = plan
  sb.from('workspaces').update({ plan }).eq('id', state.workspace.id).then(({ error }) => error && fail('Change plan', error))
  sb.from('subscriptions').update({ plan, status: plan === 'free' ? 'active' : 'pending_payment', provider: 'not_configured' }).eq('workspace_id', state.workspace.id)
    .then(({ error }) => error && fail('Subscription', error))
  log('Plan changed', `Now on ${plan}`)
}

export function seedDemoData() {
  const c1 = createClient({ name: 'Layla Hassan', company: 'Northwind Studio', email: 'layla@northwind.example', phone: '+20 100 000 0000', notes: 'Brand refresh + 3 launch videos.' })
  const c2 = createClient({ name: 'Omar Fathy', company: 'Cedar Coffee', email: 'omar@cedar.example', phone: '+20 101 000 0000', notes: 'Monthly social content.' })
  const d = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
  const p1 = createProject({ client_id: c1.id, title: 'Northwind launch film', description: '90-second launch film plus 3 cutdowns for social.', status: 'review', start_date: d(-12), due_date: d(3) })
  createProject({ client_id: c2.id, title: 'Cedar Coffee — January content', description: '12 posts, 4 reels, Arabic + English captions.', status: 'active', start_date: d(-4), due_date: d(9) })
  addFeedback({ projectId: p1.id, fileVersionId: null, authorName: 'Layla Hassan', authorType: 'client', body: 'Love the opening. Can we hold the logo two seconds longer before the tagline?', timestampSeconds: 14 })
  log('Demo data added', 'Sample clients and projects created')
}

export const readDb = () => ({ versions: state.versions, files: state.files, feedback: state.feedback, approvals: state.approvals, clients: state.clients, projects: state.projects })
export const PLANS_LIST = PLANS

/**
 * Portal file access. The bucket is private and a portal visitor has no
 * account, so the anon role is allowed to sign a URL only for objects that
 * exist as a real file version (migration 0003). The portal only ever receives
 * the paths of its own project.
 */
export async function portalFileUrl(_token: string, version: { id: string; storage_path?: string }): Promise<string | null> {
  const path = version.storage_path
  if (!path) { fail('Portal file', new Error('This version has no stored path')); return null }
  const { data, error } = await sb.storage.from('project-files').createSignedUrl(path, 900)
  if (error || !data) { fail('Portal file', error || new Error('No signed URL')); return null }
  return data.signedUrl
}

/**
 * Admin panel. Runs in SECURITY DEFINER functions that check the caller is a
 * platform admin before reading anything. The browser never holds a service key.
 */
export async function adminOverviewAsync(): Promise<AdminOverview> {
  const { data, error } = await sb.rpc('admin_overview')
  if (error) throw new Error(error.message)
  if (data && (data as { error?: string }).error) throw new Error(String((data as { error: string }).error))
  return data as AdminOverview
}

export async function setUserSuspendedAsync(userId: string, suspended: boolean) {
  const { data, error } = await sb.rpc('admin_set_suspended', { p_user: userId, p_suspended: suspended })
  if (error) throw new Error(error.message)
  if (data && (data as { error?: string }).error) throw new Error(String((data as { error: string }).error))
}

export async function setWorkspacePlanAsync(workspaceId: string, plan: PlanId) {
  const { data, error } = await sb.rpc('admin_set_plan', { p_workspace: workspaceId, p_plan: plan })
  if (error) throw new Error(error.message)
  if (data && (data as { error?: string }).error) throw new Error(String((data as { error: string }).error))
  await hydrate()
}

/** FunctionsHttpError hides the JSON body; read it so the user sees the reason. */
async function functionError(error: unknown): Promise<string> {
  const anyErr = error as { context?: { json?: () => Promise<{ error?: string }> }, message?: string }
  try {
    const body = await anyErr.context?.json?.()
    if (body?.error) return String(body.error)
  } catch { /* body was not JSON */ }
  return anyErr.message || 'Request failed'
}

// ---------- manual wallet payments ----------
// Everything money-shaped happens in Postgres: the browser asks for a request,
// the server reads the price and the wallet number from app_settings, and only
// a platform admin approval moves the plan.

export async function paymentConfigAsync(): Promise<PaymentConfig> {
  const { data, error } = await sb.rpc('payment_config')
  if (error) throw new Error(error.message)
  return data as PaymentConfig
}

export async function myPaymentRequestsAsync(): Promise<PaymentRequest[]> {
  const { data, error } = await sb.rpc('payment_requests_mine')
  if (error) throw new Error(error.message)
  return (data as PaymentRequest[]) || []
}

export async function createPaymentRequestAsync(input: PaymentRequestInput) {
  const { data, error } = await sb.rpc('payment_request_create', {
    p_plan: input.plan,
    p_months: input.months,
    p_sender_name: input.sender_name,
    p_sender_phone: input.sender_phone,
    p_reference: input.reference,
    p_note: input.note,
  })
  if (error) throw new Error(error.message)
  const res = data as { error?: string; ok?: boolean; amount_egp?: number; months?: number }
  if (res?.error) throw new Error(res.error)
  await hydrate()
  return res
}

export async function adminPaymentRequestsAsync(): Promise<PaymentRequest[]> {
  const { data, error } = await sb.rpc('admin_payment_requests')
  if (error) throw new Error(error.message)
  const res = data as PaymentRequest[] | { error?: string }
  if (!Array.isArray(res)) throw new Error((res as { error?: string })?.error || 'Could not load payment requests')
  return res
}

export async function reviewPaymentRequestAsync(id: string, approve: boolean, note = '') {
  const { data, error } = await sb.rpc('admin_review_payment_request', { p_id: id, p_approve: approve, p_note: note })
  if (error) throw new Error(error.message)
  const res = data as { error?: string }
  if (res?.error) throw new Error(res.error)
  await hydrate()
}

/** Counts for the admin sidebar: how many transfers are waiting. */
export async function adminPaymentAlertsAsync(): Promise<PaymentAlerts> {
  const { data, error } = await sb.rpc('admin_payment_alerts')
  if (error) throw new Error(error.message)
  const res = data as PaymentAlerts | { error?: string }
  if (!res || (res as { error?: string }).error) throw new Error((res as { error?: string })?.error || 'Could not load payment alerts')
  return res as PaymentAlerts
}
