export type PlanId = 'free' | 'starter' | 'pro' | 'agency'
export type ProjectStatus = 'draft' | 'active' | 'review' | 'approved' | 'completed' | 'archived'
export type Role = 'owner' | 'admin' | 'member'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: Role
  created_at: string
  suspended?: boolean
}

export interface Workspace {
  id: string
  name: string
  owner_id: string
  plan: PlanId
  brand_name: string
  brand_color: string
  created_at: string
}

export interface Client {
  id: string
  workspace_id: string
  name: string
  company: string
  email: string
  phone: string
  notes: string
  archived: boolean
  created_at: string
}

export interface Project {
  id: string
  workspace_id: string
  client_id: string
  title: string
  description: string
  status: ProjectStatus
  start_date: string
  due_date: string
  created_at: string
  updated_at: string
}

export interface ProjectFile {
  id: string
  project_id: string
  name: string
  current_version: number
  created_at: string
}

export interface FileVersion {
  id: string
  file_id: string
  project_id: string
  version: number
  size: number
  mime: string
  note: string
  uploaded_by: string
  created_at: string
  blob_key?: string
  storage_path?: string
  external_url?: string
}

export interface Feedback {
  id: string
  project_id: string
  file_version_id: string | null
  author_name: string
  author_type: 'client' | 'owner'
  body: string
  timestamp_seconds: number | null
  resolved: boolean
  created_at: string
}

export interface Approval {
  id: string
  project_id: string
  file_version_id: string
  file_name: string
  version: number
  approved_by_name: string
  note: string
  created_at: string
}

export interface Notification {
  id: string
  workspace_id: string
  project_id: string | null
  kind: 'feedback' | 'approval' | 'status' | 'deadline' | 'system'
  title: string
  body: string
  read: boolean
  created_at: string
}

export interface Invite {
  id: string
  token: string
  project_id: string
  client_id: string
  created_at: string
  revoked: boolean
  last_visit: string | null
  visits: number
}

export interface ActivityLog {
  id: string
  workspace_id: string
  project_id: string | null
  actor: string
  action: string
  detail: string
  created_at: string
}

export interface UsageEvent {
  id: string
  workspace_id: string
  kind: 'project_created' | 'client_created' | 'portal_visit' | 'approval' | 'file_upload' | 'signup'
  created_at: string
}

export interface Plan {
  id: PlanId
  name: string
  price: number
  clients: number
  projects: number
  storage_mb: number
  seats: number
  features: string[]
}

export interface Subscription {
  workspace_id: string
  plan: PlanId
  status: 'active' | 'trialing' | 'pending_payment' | 'canceled'
  provider: string
  current_period_end: string | null
}

export interface LocalUser {
  id: string
  email: string
  full_name: string
  password_hash: string
  salt: string
  created_at: string
  role: Role
}

export interface DB {
  version: number
  users: LocalUser[]
  profiles: Profile[]
  workspaces: Workspace[]
  clients: Client[]
  projects: Project[]
  files: ProjectFile[]
  versions: FileVersion[]
  feedback: Feedback[]
  approvals: Approval[]
  notifications: Notification[]
  invites: Invite[]
  activity: ActivityLog[]
  usage: UsageEvent[]
  subscriptions: Subscription[]
}

export const PLANS: Plan[] = [
  { id: 'free', name: 'Free', price: 0, clients: 3, projects: 3, storage_mb: 500, seats: 1,
    features: ['3 clients', '3 active projects', 'Client portal with your name', 'File versions & feedback', 'Approvals with audit trail'] },
  { id: 'starter', name: 'Starter', price: 9, clients: 15, projects: 20, storage_mb: 5000, seats: 1,
    features: ['15 clients', '20 active projects', '5 GB file storage', 'Custom portal branding', 'Email notifications'] },
  { id: 'pro', name: 'Pro', price: 19, clients: 60, projects: 100, storage_mb: 25000, seats: 3,
    features: ['60 clients', '100 active projects', '25 GB file storage', 'Full brand colours & logo', 'Priority support'] },
  { id: 'agency', name: 'Agency', price: 39, clients: 100000, projects: 100000, storage_mb: 100000, seats: 10,
    features: ['Unlimited clients & projects', '100 GB file storage', 'Team seats', 'Admin & usage analytics', 'Onboarding call'] },
]

export const planOf = (id: PlanId): Plan => PLANS.find((p) => p.id === id) || PLANS[0]

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  draft: 'Draft', active: 'Active', review: 'In review', approved: 'Approved', completed: 'Completed', archived: 'Archived',
}

export type PaymentStatus = 'pending' | 'approved' | 'rejected'

/** What the billing page is allowed to know about manual payments. */
export interface PaymentConfig {
  enabled: boolean
  currency: string
  method: string
  wallet_number: string
  wallet_name: string
  instructions_ar: string
  instructions_en: string
  prices: Partial<Record<PlanId, number>>
}

export interface PaymentRequest {
  id: string
  plan: PlanId
  created_by?: string
  months: number
  amount_egp: number
  status: PaymentStatus
  reference: string
  created_at: string
  reviewed_at?: string | null
  review_note?: string
  sender_name?: string
  sender_phone?: string
  note?: string
  workspace?: string
  workspace_id?: string
  email?: string
}

/** Counts only: what the admin sidebar needs to show work waiting. */
export interface PaymentAlerts {
  pending: number
  amount_egp: number
  newest_at: string | null
  newest_workspace: string | null
  newest_plan: string | null
}

export interface PaymentRequestInput {
  plan: PlanId
  months: number
  sender_name: string
  sender_phone: string
  reference: string
  note: string
}

export interface AdminUser { id: string; email: string; full_name: string; role: string; suspended: boolean; created_at: string }

export interface AdminOverview {
  users: AdminUser[]
  workspaces: { id: string; name: string; owner_id: string; plan: string }[]
  subscriptions: { plan: string; status: string }[]
  projects: number
  clients: number
  files: number
  mrr: number
  registrations: number
  activeUsers: number
  portalVisits: number
  approvals: number
}
