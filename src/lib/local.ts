// Demo-mode backend: a complete, working implementation of the ClientFlow data layer
// that persists to this browser (localStorage + IndexedDB). It runs when no Supabase
// project is configured, so every screen is usable without a server.
import { PLANS, planOf } from './types'
import type {
  ActivityLog, Approval, Client, DB, Feedback, FileVersion, Invite, LocalUser, Notification,
  PaymentAlerts, PaymentConfig, PaymentRequest, PaymentRequestInput, PlanId, Profile, Project, ProjectFile, ProjectStatus,
  Subscription, UsageEvent, Workspace,
} from './types'
import { deleteBlob, getBlob, putBlob } from './idb'

const DB_KEY = 'clientflow.db.v2'
const SESSION_KEY = 'clientflow.session.v2'

const uid = (prefix = 'id') => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
const now = () => new Date().toISOString()

function emptyDb(): DB {
  return { version: 2, users: [], profiles: [], workspaces: [], clients: [], projects: [], files: [],
    versions: [], feedback: [], approvals: [], notifications: [], invites: [], activity: [], usage: [],
    subscriptions: [] }
}

let cache: DB | null = null

export function readDb(): DB {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(DB_KEY)
    cache = raw ? (JSON.parse(raw) as DB) : emptyDb()
  } catch {
    cache = emptyDb()
  }
  return cache
}

function writeDb(db: DB) {
  cache = db
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

function mutate(fn: (db: DB) => void) {
  const db = readDb()
  fn(db)
  writeDb(db)
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256)
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function getSession(): { userId: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function setSession(userId: string | null) {
  if (userId) localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }))
  else localStorage.removeItem(SESSION_KEY)
}

export function currentProfile(): Profile | null {
  const s = getSession()
  if (!s) return null
  const db = readDb()
  return db.profiles.find((p) => p.id === s.userId) || null
}

export function currentWorkspace(): Workspace | null {
  const p = currentProfile()
  if (!p) return null
  return readDb().workspaces.find((w) => w.owner_id === p.id) || null
}

export async function signUp(email: string, password: string, fullName: string): Promise<Profile> {
  const clean = email.trim().toLowerCase()
  if (readDb().users.some((u) => u.email === clean)) throw new Error('An account with this email already exists.')
  if (password.length < 8) throw new Error('Password must be at least 8 characters.')
  const salt = uid('salt')
  const password_hash = await hashPassword(password, salt)
  const userId = uid('user')
  const profile: Profile = { id: userId, email: clean, full_name: fullName.trim() || clean.split('@')[0], role: 'owner', created_at: now() }
  const workspace: Workspace = { id: uid('ws'), name: `${profile.full_name}'s workspace`, owner_id: userId, plan: 'free',
    brand_name: profile.full_name, brand_color: '#4f46e5', created_at: now() }
  const sub: Subscription = { workspace_id: workspace.id, plan: 'free', status: 'active', provider: 'none', current_period_end: null }
  mutate((db) => {
    db.users.push({ id: userId, email: clean, full_name: profile.full_name, password_hash, salt, created_at: profile.created_at, role: 'owner' })
    db.profiles.push(profile)
    db.workspaces.push(workspace)
    db.subscriptions.push(sub)
    db.notifications.push({ id: uid('ntf'), workspace_id: workspace.id, project_id: null, kind: 'system',
      title: 'Welcome to ClientFlow', body: 'Create your first client and project to see the portal in action.', read: false, created_at: now() })
    db.usage.push({ id: uid('use'), workspace_id: workspace.id, kind: 'signup', created_at: now() })
  })
  setSession(userId)
  return profile
}

export async function signIn(email: string, password: string): Promise<Profile> {
  const clean = email.trim().toLowerCase()
  const user = readDb().users.find((u) => u.email === clean)
  if (!user) throw new Error('No account found for that email.')
  const hash = await hashPassword(password, user.salt)
  if (hash !== user.password_hash) throw new Error('Incorrect password.')
  const profile = readDb().profiles.find((p) => p.id === user.id)
  if (!profile) throw new Error('Profile missing for this account.')
  if (profile.suspended) throw new Error('This account is suspended. Contact support.')
  setSession(user.id)
  return profile
}

export function signOut() { setSession(null) }

export async function resetPassword(email: string, newPassword: string): Promise<void> {
  const clean = email.trim().toLowerCase()
  const db = readDb()
  const user = db.users.find((u) => u.email === clean)
  if (!user) throw new Error('No account found for that email.')
  if (newPassword.length < 8) throw new Error('Password must be at least 8 characters.')
  const salt = uid('salt')
  const password_hash = await hashPassword(newPassword, salt)
  mutate((d) => {
    const u = d.users.find((x) => x.id === user.id) as LocalUser
    u.salt = salt; u.password_hash = password_hash
  })
}

export function updateProfile(patch: Partial<Profile>) {
  const p = currentProfile(); if (!p) return
  mutate((db) => { const row = db.profiles.find((x) => x.id === p.id); if (row) Object.assign(row, patch) })
}

export function updateWorkspace(patch: Partial<Workspace>) {
  const ws = currentWorkspace(); if (!ws) return
  mutate((db) => { const row = db.workspaces.find((x) => x.id === ws.id); if (row) Object.assign(row, patch) })
}

export function log(action: string, detail: string, projectId: string | null = null, actor?: string) {
  const ws = currentWorkspace(); if (!ws) return
  const p = currentProfile()
  mutate((db) => {
    db.activity.unshift({ id: uid('act'), workspace_id: ws.id, project_id: projectId, actor: actor || p?.full_name || 'System',
      action, detail, created_at: now() })
    if (db.activity.length > 500) db.activity.length = 500
  })
}

export function track(kind: UsageEvent['kind']) {
  const ws = currentWorkspace(); if (!ws) return
  mutate((db) => { db.usage.push({ id: uid('use'), workspace_id: ws.id, kind, created_at: now() }) })
}

function notify(title: string, body: string, kind: Notification['kind'], projectId: string | null = null) {
  const ws = currentWorkspace(); if (!ws) return
  mutate((db) => { db.notifications.unshift({ id: uid('ntf'), workspace_id: ws.id, project_id: projectId, kind, title, body, read: false, created_at: now() }) })
}

// ---------- clients ----------
export function listClients(includeArchived = false): Client[] {
  const ws = currentWorkspace(); if (!ws) return []
  return readDb().clients.filter((c) => c.workspace_id === ws.id && (includeArchived || !c.archived))
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function createClient(input: Pick<Client, 'name' | 'company' | 'email' | 'phone' | 'notes'>): Client {
  const ws = currentWorkspace(); if (!ws) throw new Error('No workspace')
  const plan = planOf(ws.plan)
  const active = listClients(false).length
  if (active >= plan.clients) throw new Error(`Your ${plan.name} plan allows ${plan.clients} clients. Upgrade to add more.`)
  const client: Client = { id: uid('cli'), workspace_id: ws.id, ...input, archived: false, created_at: now() }
  mutate((db) => { db.clients.push(client); db.usage.push({ id: uid('use'), workspace_id: ws.id, kind: 'client_created', created_at: now() }) })
  log('Client created', client.name)
  return client
}

export function updateClient(id: string, patch: Partial<Client>) {
  mutate((db) => { const row = db.clients.find((c) => c.id === id); if (row) Object.assign(row, patch) })
}

export function deleteClient(id: string) {
  mutate((db) => {
    db.clients = db.clients.filter((c) => c.id !== id)
    const projectIds = db.projects.filter((p) => p.client_id === id).map((p) => p.id)
    db.projects = db.projects.filter((p) => p.client_id !== id)
    db.feedback = db.feedback.filter((f) => !projectIds.includes(f.project_id))
    db.approvals = db.approvals.filter((a) => !projectIds.includes(a.project_id))
    db.invites = db.invites.filter((i) => !projectIds.includes(i.project_id))
  })
  log('Client deleted', 'Client and its projects removed')
}

// ---------- projects ----------
export function listProjects(): Project[] {
  const ws = currentWorkspace(); if (!ws) return []
  return readDb().projects.filter((p) => p.workspace_id === ws.id)
    .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
}

export function getProject(id: string): Project | null {
  return readDb().projects.find((p) => p.id === id) || null
}

export function createProject(input: { client_id: string; title: string; description: string; status: ProjectStatus; start_date: string; due_date: string }): Project {
  const ws = currentWorkspace(); if (!ws) throw new Error('No workspace')
  const plan = planOf(ws.plan)
  const open = listProjects().filter((p) => p.status !== 'archived' && p.status !== 'completed').length
  if (open >= plan.projects) throw new Error(`Your ${plan.name} plan allows ${plan.projects} active projects. Upgrade to add more.`)
  const project: Project = { id: uid('prj'), workspace_id: ws.id, ...input, created_at: now(), updated_at: now() }
  mutate((db) => { db.projects.push(project); db.usage.push({ id: uid('use'), workspace_id: ws.id, kind: 'project_created', created_at: now() }) })
  log('Project created', project.title, project.id)
  return project
}

export function updateProject(id: string, patch: Partial<Project>) {
  const before = getProject(id)
  mutate((db) => { const row = db.projects.find((p) => p.id === id); if (row) { Object.assign(row, patch); row.updated_at = now() } })
  if (patch.status && before && patch.status !== before.status) {
    log('Status changed', `${before.status} → ${patch.status}`, id)
    notify('Project status updated', `${before.title} is now ${patch.status}.`, 'status', id)
  }
}

export function deleteProject(id: string) {
  mutate((db) => {
    db.projects = db.projects.filter((p) => p.id !== id)
    db.feedback = db.feedback.filter((f) => f.project_id !== id)
    db.approvals = db.approvals.filter((a) => a.project_id !== id)
    db.invites = db.invites.filter((i) => i.project_id !== id)
    const fileIds = db.files.filter((f) => f.project_id === id).map((f) => f.id)
    db.files = db.files.filter((f) => f.project_id !== id)
    db.versions = db.versions.filter((v) => !fileIds.includes(v.file_id))
  })
  log('Project deleted', 'Project and its files removed')
}

// ---------- files & versions ----------
export function listFiles(projectId: string): ProjectFile[] {
  return readDb().files.filter((f) => f.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function listVersions(projectId: string): FileVersion[] {
  return readDb().versions.filter((v) => v.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function versionsOfFile(fileId: string): FileVersion[] {
  return readDb().versions.filter((v) => v.file_id === fileId).sort((a, b) => b.version - a.version)
}

export async function uploadVersion(opts: { projectId: string; fileId?: string; fileName: string; file: File; note: string; onProgress?: (pct: number) => void }): Promise<FileVersion> {
  const ws = currentWorkspace(); if (!ws) throw new Error('No workspace')
  const plan = planOf(ws.plan)
  const usedMb = readDb().versions.reduce((sum, v) => sum + v.size, 0) / (1024 * 1024)
  if (usedMb + opts.file.size / (1024 * 1024) > plan.storage_mb) {
    throw new Error(`This upload would exceed your ${plan.name} plan's ${plan.storage_mb} MB of storage.`)
  }
  const maxBytes = 50 * 1024 * 1024
  if (opts.file.size > maxBytes) throw new Error('Files are limited to 50 MB in this demo.')
  const allowed = ['video/mp4', 'video/quicktime', 'video/webm', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf', 'application/zip', 'audio/mpeg', 'audio/wav']
  if (!allowed.includes(opts.file.type)) throw new Error('Unsupported file type. Upload video, image, PDF, audio or zip files.')

  const db = readDb()
  let file = opts.fileId ? db.files.find((f) => f.id === opts.fileId) : undefined
  if (!file) {
    file = { id: uid('fil'), project_id: opts.projectId, name: opts.fileName, current_version: 0, created_at: now() }
    mutate((d) => { d.files.push(file as ProjectFile) })
  }
  const version = (file.current_version || 0) + 1
  const blobKey = uid('blob')
  const p = currentProfile()
  for (const pct of [15, 45, 80, 100]) {
    opts.onProgress?.(pct)
    await new Promise((r) => setTimeout(r, 90))
  }
  await putBlob(blobKey, opts.file)
  const row: FileVersion = { id: uid('ver'), file_id: file.id, project_id: opts.projectId, version, size: opts.file.size,
    mime: opts.file.type, note: opts.note, uploaded_by: p?.full_name || 'Owner', created_at: now(), blob_key: blobKey }
  mutate((d) => {
    d.versions.push(row)
    const f = d.files.find((x) => x.id === file!.id); if (f) f.current_version = version
    d.usage.push({ id: uid('use'), workspace_id: ws.id, kind: 'file_upload', created_at: now() })
  })
  log('File uploaded', `${opts.fileName} v${version}`, opts.projectId)
  return row
}

export async function downloadVersion(version: FileVersion): Promise<Blob | null> {
  if (!version.blob_key) return null
  return getBlob(version.blob_key)
}

export function deleteVersion(version: FileVersion) {
  if (version.blob_key) void deleteBlob(version.blob_key)
  mutate((db) => {
    db.versions = db.versions.filter((v) => v.id !== version.id)
    db.feedback = db.feedback.filter((f) => f.file_version_id !== version.id)
    db.approvals = db.approvals.filter((a) => a.file_version_id !== version.id)
  })
  log('File version deleted', `v${version.version}`, version.project_id)
}

// ---------- feedback & approvals ----------
export function listFeedback(projectId: string): Feedback[] {
  return readDb().feedback.filter((f) => f.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function addFeedback(input: { projectId: string; fileVersionId: string | null; authorName: string; authorType: 'client' | 'owner'; body: string; timestampSeconds: number | null }) {
  const row: Feedback = { id: uid('fbk'), project_id: input.projectId, file_version_id: input.fileVersionId,
    author_name: input.authorName, author_type: input.authorType, body: input.body.trim(),
    timestamp_seconds: input.timestampSeconds, resolved: false, created_at: now() }
  if (!row.body) throw new Error('Write a comment before submitting.')
  mutate((db) => { db.feedback.unshift(row) })
  if (input.authorType === 'client') {
    const project = getProject(input.projectId)
    notify('New client feedback', `${input.authorName} left feedback on ${project?.title || 'a project'}.`, 'feedback', input.projectId)
  }
  log(input.authorType === 'client' ? 'Client feedback' : 'Feedback added', row.body.slice(0, 90), input.projectId, input.authorName)
  return row
}

export function resolveFeedback(id: string) {
  mutate((db) => { const row = db.feedback.find((f) => f.id === id); if (row) row.resolved = !row.resolved })
}

export function listApprovals(projectId: string): Approval[] {
  return readDb().approvals.filter((a) => a.project_id === projectId).sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function approveVersion(input: { projectId: string; version: FileVersion; fileName: string; approvedByName: string; note: string }): Approval {
  const existing = listApprovals(input.projectId).find((a) => a.file_version_id === input.version.id)
  if (existing) throw new Error('This version is already approved.')
  const row: Approval = { id: uid('apr'), project_id: input.projectId, file_version_id: input.version.id, file_name: input.fileName,
    version: input.version.version, approved_by_name: input.approvedByName, note: input.note.trim(), created_at: now() }
  mutate((db) => { db.approvals.unshift(row) })
  const project = getProject(input.projectId)
  notify('Version approved', `${input.approvedByName} approved ${input.fileName} v${input.version.version}.`, 'approval', input.projectId)
  if (project && project.status !== 'approved' && project.status !== 'completed') {
    updateProject(project.id, { status: 'approved' })
  }
  log('Approved', `${input.fileName} v${input.version.version} by ${input.approvedByName}`, input.projectId, input.approvedByName)
  return row
}

// ---------- notifications ----------
export function listNotifications(): Notification[] {
  const ws = currentWorkspace(); if (!ws) return []
  return readDb().notifications.filter((n) => n.workspace_id === ws.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
}
export function markNotificationRead(id: string) { mutate((db) => { const n = db.notifications.find((x) => x.id === id); if (n) n.read = true }) }
export function markAllNotificationsRead() {
  const ws = currentWorkspace(); if (!ws) return
  mutate((db) => { db.notifications.forEach((n) => { if (n.workspace_id === ws.id) n.read = true }) })
}

// ---------- portal invites ----------
export function getInviteForProject(projectId: string): Invite {
  const existing = readDb().invites.find((i) => i.project_id === projectId && !i.revoked)
  if (existing) return existing
  const project = getProject(projectId)
  const invite: Invite = { id: uid('inv'), token: uid('tok').replace('tok_', '') + Math.random().toString(36).slice(2, 8),
    project_id: projectId, client_id: project?.client_id || '', created_at: now(), revoked: false, last_visit: null, visits: 0 }
  mutate((db) => { db.invites.push(invite) })
  log('Portal link created', project?.title || '', projectId)
  return invite
}

export function revokeInvite(inviteId: string) {
  mutate((db) => { const i = db.invites.find((x) => x.id === inviteId); if (i) i.revoked = true })
  log('Portal link revoked', '')
}

export function inviteByToken(token: string): Invite | null {
  return readDb().invites.find((i) => i.token === token && !i.revoked) || null
}

export function recordPortalVisit(token: string) {
  const invite = inviteByToken(token); if (!invite) return
  mutate((db) => {
    const i = db.invites.find((x) => x.token === token)
    if (i) { i.last_visit = now(); i.visits += 1 }
    const ws = db.workspaces.find((w) => w.id === db.projects.find((p) => p.id === invite.project_id)?.workspace_id)
    if (ws) db.usage.push({ id: uid('use'), workspace_id: ws.id, kind: 'portal_visit', created_at: now() })
    const project = db.projects.find((p) => p.id === invite.project_id)
    if (ws && project) {
      db.notifications.unshift({ id: uid('ntf'), workspace_id: ws.id, project_id: project.id, kind: 'status',
        title: 'Client opened the portal', body: `${project.title} portal was opened by the client.`, read: false, created_at: now() })
    }
  })
}

// ---------- analytics ----------
export function analytics() {
  const ws = currentWorkspace()
  const db = readDb()
  if (!ws) return { clients: 0, projects: 0, pending: 0, overdue: 0, approvals: 0, portalVisits: 0, storageMb: 0, plan: PLANS[0], mrr: 0, registrations: 0 }
  const projects = db.projects.filter((p) => p.workspace_id === ws.id)
  const clients = db.clients.filter((c) => c.workspace_id === ws.id && !c.archived)
  const today = new Date().toISOString().slice(0, 10)
  const pending = projects.filter((p) => p.status === 'review' || p.status === 'active').length
  const overdue = projects.filter((p) => p.due_date && p.due_date < today && !['approved', 'completed', 'archived'].includes(p.status)).length
  const approvals = db.approvals.filter((a) => projects.some((p) => p.id === a.project_id)).length
  const portalVisits = db.usage.filter((u) => u.workspace_id === ws.id && u.kind === 'portal_visit').length
  const storageMb = db.versions.filter((v) => projects.some((p) => p.id === v.project_id)).reduce((s, v) => s + v.size, 0) / (1024 * 1024)
  const subs = db.subscriptions
  const mrr = subs.reduce((sum, s) => sum + (s.status === 'active' ? planOf(s.plan).price : 0), 0)
  return { clients: clients.length, projects: projects.length, pending, overdue, approvals, portalVisits,
    storageMb: Math.round(storageMb * 10) / 10, plan: planOf(ws.plan), mrr, registrations: db.profiles.length }
}

export function activityFor(projectId?: string): ActivityLog[] {
  const ws = currentWorkspace(); if (!ws) return []
  const rows = readDb().activity.filter((a) => a.workspace_id === ws.id)
  return (projectId ? rows.filter((a) => a.project_id === projectId) : rows).slice(0, 40)
}

// ---------- admin ----------
export function isAdmin(): boolean {
  const p = currentProfile()
  return !!p && (p.role === 'admin' || readDb().profiles.length === 1)
}

export function adminOverview() {
  const db = readDb()
  return {
    users: db.profiles,
    workspaces: db.workspaces,
    subscriptions: db.subscriptions,
    projects: db.projects.length,
    clients: db.clients.length,
    files: db.versions.length,
    mrr: db.subscriptions.reduce((s, x) => s + (x.status === 'active' ? planOf(x.plan).price : 0), 0),
    registrations: db.profiles.length,
    activeUsers: new Set(db.activity.map((a) => a.actor)).size,
    portalVisits: db.usage.filter((u) => u.kind === 'portal_visit').length,
    approvals: db.approvals.length,
  }
}

export function setUserSuspended(userId: string, suspended: boolean) {
  mutate((db) => { const p = db.profiles.find((x) => x.id === userId); if (p) p.suspended = suspended })
}

export function setWorkspacePlan(workspaceId: string, plan: PlanId) {
  mutate((db) => {
    const w = db.workspaces.find((x) => x.id === workspaceId); if (w) w.plan = plan
    const s = db.subscriptions.find((x) => x.workspace_id === workspaceId); if (s) s.plan = plan
  })
}

export function changePlan(plan: PlanId) {
  const ws = currentWorkspace(); if (!ws) return
  mutate((db) => {
    const w = db.workspaces.find((x) => x.id === ws.id); if (w) w.plan = plan
    const s = db.subscriptions.find((x) => x.workspace_id === ws.id)
    if (s) { s.plan = plan; s.status = plan === 'free' ? 'active' : 'pending_payment'; s.provider = 'not_configured' }
  })
  log('Plan changed', `Now on ${plan}`)
  notify('Plan updated', `Your workspace is on the ${plan} plan. Payment provider is not connected yet, so no charge was made.`, 'system')
}

export function seedDemoData() {
  const ws = currentWorkspace(); const p = currentProfile()
  if (!ws || !p) return
  const c1 = createClient({ name: 'Layla Hassan', company: 'Northwind Studio', email: 'layla@northwind.example', phone: '+20 100 000 0000', notes: 'Brand refresh + 3 launch videos.' })
  const c2 = createClient({ name: 'Omar Fathy', company: 'Cedar Coffee', email: 'omar@cedar.example', phone: '+20 101 000 0000', notes: 'Monthly social content.' })
  const today = new Date()
  const iso = (d: number) => new Date(today.getTime() + d * 86400000).toISOString().slice(0, 10)
  const pr1 = createProject({ client_id: c1.id, title: 'Northwind launch film', description: '90-second launch film plus 3 cutdowns for social.', status: 'review', start_date: iso(-12), due_date: iso(3) })
  createProject({ client_id: c2.id, title: 'Cedar Coffee — January content', description: '12 posts, 4 reels, Arabic + English captions.', status: 'active', start_date: iso(-4), due_date: iso(9) })
  addFeedback({ projectId: pr1.id, fileVersionId: null, authorName: 'Layla Hassan', authorType: 'client', body: 'Love the opening. Can we hold the logo two seconds longer before the tagline?', timestampSeconds: 14 })
  addFeedback({ projectId: pr1.id, fileVersionId: null, authorName: 'Layla Hassan', authorType: 'client', body: 'The end card needs the new tagline, everything else is approved.', timestampSeconds: 78 })
  log('Demo data added', 'Sample clients and projects created')
}

/** Portal file access in local demo mode: the blob lives in IndexedDB. */
export async function portalFileUrl(token: string, versionArg: { id: string; storage_path?: string }): Promise<string | null> {
  const inv = inviteByToken(token)
  if (!inv) return null
  const version = readDb().versions.find((v) => v.id === versionArg.id)
  if (!version || version.project_id !== inv.project_id) return null
  const blob = await downloadVersion(version)
  return blob ? URL.createObjectURL(blob) : null
}

export const adminOverviewAsync = async () => adminOverview()
export async function setUserSuspendedAsync(userId: string, suspended: boolean) { setUserSuspended(userId, suspended) }
export async function setWorkspacePlanAsync(workspaceId: string, plan: PlanId) { setWorkspacePlan(workspaceId, plan) }

// ---------- manual wallet payments (demo mode) ----------
// Demo mode has no server, so the wallet here is a clearly labelled sample: the
// flow is fully walkable (submit, then approve from the admin panel) and the
// instructions say out loud that no money is collected.
const PAY_KEY = 'clientflow.payments.v1'
const DEMO_PRICES: Partial<Record<PlanId, number>> = { starter: 450, pro: 950, agency: 1950 }

function readPayments(): PaymentRequest[] {
  try {
    const raw = localStorage.getItem(PAY_KEY)
    return raw ? (JSON.parse(raw) as PaymentRequest[]) : []
  } catch { return [] }
}
function writePayments(rows: PaymentRequest[]) { localStorage.setItem(PAY_KEY, JSON.stringify(rows)) }

export async function paymentConfigAsync(): Promise<PaymentConfig> {
  return {
    enabled: true,
    currency: 'EGP',
    method: 'vodafone_cash',
    wallet_number: '01000000000',
    wallet_name: 'ClientFlow demo wallet',
    instructions_ar: 'ده رقم محفظة تجريبي في وضع العرض المحلي — مفيش فلوس بتتحول ولا بتتحصل.',
    instructions_en: 'This is a sample wallet in local demo mode. No money is collected.',
    prices: DEMO_PRICES,
  }
}

export async function myPaymentRequestsAsync(): Promise<PaymentRequest[]> {
  const ws = currentWorkspace(); if (!ws) return []
  return readPayments().filter((r) => r.workspace_id === ws.id)
}

export async function createPaymentRequestAsync(input: PaymentRequestInput) {
  const ws = currentWorkspace(); const p = currentProfile()
  if (!ws || !p) throw new Error('Sign in first.')
  if (String(input.reference || '').trim().length < 3) throw new Error('A transfer reference is required.')
  const months = Math.min(12, Math.max(1, input.months || 1))
  const price = DEMO_PRICES[input.plan]
  if (!price) throw new Error('Pick a paid plan.')
  const rows = readPayments()
  rows.unshift({
    id: uid('pay'), workspace_id: ws.id, created_by: p.id, plan: input.plan, months,
    amount_egp: price * months, status: 'pending', reference: input.reference.trim(),
    created_at: now(), sender_name: input.sender_name, sender_phone: input.sender_phone, note: input.note,
  })
  writePayments(rows)
  notify('Payment request received', 'We are checking your transfer. Your plan changes as soon as it is confirmed.', 'system')
  return { ok: true, amount_egp: price * months, months }
}

export async function adminPaymentRequestsAsync(): Promise<PaymentRequest[]> {
  const db = readDb()
  return readPayments().map((r) => ({
    ...r,
    workspace: db.workspaces.find((w) => w.id === r.workspace_id)?.name || '—',
    email: db.profiles.find((pr) => pr.id === r.created_by)?.email,
  }))
}

export async function reviewPaymentRequestAsync(id: string, approve: boolean, note = '') {
  const rows = readPayments()
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error('Request not found.')
  if (row.status !== 'pending') throw new Error('This request was already reviewed.')
  row.status = approve ? 'approved' : 'rejected'
  row.reviewed_at = now()
  row.review_note = note
  writePayments(rows)
  if (approve) {
    mutate((db) => {
      const w = db.workspaces.find((x) => x.id === row.workspace_id)
      if (w) w.plan = row.plan
      const s = db.subscriptions.find((x) => x.workspace_id === row.workspace_id)
      if (s) { s.plan = row.plan; s.status = 'active'; s.provider = 'manual_vodafone_cash' }
    })
  }
}

export async function adminPaymentAlertsAsync(): Promise<PaymentAlerts> {
  const db = readDb()
  const pending = readPayments().filter((r) => r.status === 'pending')
  const newest = pending.slice().sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0]
  return {
    pending: pending.length,
    amount_egp: pending.reduce((sum, r) => sum + r.amount_egp, 0),
    newest_at: newest?.created_at || null,
    newest_workspace: newest ? db.workspaces.find((w) => w.id === newest.workspace_id)?.name || null : null,
    newest_plan: newest?.plan || null,
  }
}
