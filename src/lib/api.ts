import * as local from './local'
import * as supa from './supa'

export const isSupabase = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
const impl: typeof local = isSupabase ? (supa as unknown as typeof local) : local

export const signUp = impl.signUp
export const signIn = impl.signIn
export const signOut = impl.signOut
export const resetPassword = impl.resetPassword
export const currentProfile = impl.currentProfile
export const currentWorkspace = impl.currentWorkspace
export const updateProfile = impl.updateProfile
export const updateWorkspace = impl.updateWorkspace
export const listClients = impl.listClients
export const createClient = impl.createClient
export const updateClient = impl.updateClient
export const deleteClient = impl.deleteClient
export const listProjects = impl.listProjects
export const getProject = impl.getProject
export const createProject = impl.createProject
export const updateProject = impl.updateProject
export const deleteProject = impl.deleteProject
export const listFiles = impl.listFiles
export const listVersions = impl.listVersions
export const versionsOfFile = impl.versionsOfFile
export const uploadVersion = impl.uploadVersion
export const downloadVersion = impl.downloadVersion
export const deleteVersion = impl.deleteVersion
export const listFeedback = impl.listFeedback
export const addFeedback = impl.addFeedback
export const resolveFeedback = impl.resolveFeedback
export const listApprovals = impl.listApprovals
export const approveVersion = impl.approveVersion
export const listNotifications = impl.listNotifications
export const markNotificationRead = impl.markNotificationRead
export const markAllNotificationsRead = impl.markAllNotificationsRead
export const getInviteForProject = impl.getInviteForProject
export const revokeInvite = impl.revokeInvite
export const analytics = impl.analytics
export const activityFor = impl.activityFor
export const isAdmin = impl.isAdmin
export const adminOverview = impl.adminOverview
export const setUserSuspended = impl.setUserSuspended
export const setWorkspacePlan = impl.setWorkspacePlan
export type { AdminOverview, AdminUser } from './types'
export const adminOverviewAsync = impl.adminOverviewAsync as () => Promise<import('./types').AdminOverview>
export const setUserSuspendedAsync = impl.setUserSuspendedAsync
export const setWorkspacePlanAsync = impl.setWorkspacePlanAsync
export const paymentConfigAsync = impl.paymentConfigAsync as () => Promise<import('./types').PaymentConfig>
export const myPaymentRequestsAsync = impl.myPaymentRequestsAsync as () => Promise<import('./types').PaymentRequest[]>
export const createPaymentRequestAsync = impl.createPaymentRequestAsync
export const adminPaymentRequestsAsync = impl.adminPaymentRequestsAsync as () => Promise<import('./types').PaymentRequest[]>
export const reviewPaymentRequestAsync = impl.reviewPaymentRequestAsync
export const adminPaymentAlertsAsync = impl.adminPaymentAlertsAsync as () => Promise<import('./types').PaymentAlerts>
export type { PaymentAlerts, PaymentConfig, PaymentRequest, PaymentRequestInput } from './types'
export const changePlan = impl.changePlan
export const seedDemoData = impl.seedDemoData
export const log = impl.log
export const track = impl.track
export const readDb = impl.readDb

export const ready: Promise<void> = isSupabase ? ((supa as any).ready as Promise<void>) : Promise.resolve()
export const refreshAll: () => Promise<void> = isSupabase ? (supa as any).refreshAll : async () => {}
export const setErrorHandler = (fn: (m: string) => void) => { if (isSupabase) (supa as any).setErrorHandler(fn) }

export interface PortalBundle {
  project: any
  client: { name: string; company: string }
  workspace: { brand_name: string; brand_color: string }
  files: any[]; versions: any[]; feedback: any[]; approvals: any[]
}

export async function loadPortal(token: string): Promise<PortalBundle | null> {
  if (isSupabase) return (supa as any).loadPortal(token)
  const inv = (local as any).inviteByToken(token)
  if (!inv) return null
  const project = local.getProject(inv.project_id)
  if (!project) return null
  const ws = local.currentWorkspace()
  const client = local.listClients(true).find((c) => c.id === inv.client_id)
  return {
    project,
    client: { name: client?.name || '', company: client?.company || '' },
    workspace: { brand_name: ws?.brand_name || 'ClientFlow', brand_color: ws?.brand_color || '#4f46e5' },
    files: local.listFiles(project.id), versions: local.listVersions(project.id),
    feedback: local.listFeedback(project.id), approvals: local.listApprovals(project.id),
  }
}

export async function portalAddFeedback(token: string, body: string, versionId: string | null, seconds: number | null, fallbackName: string) {
  if (isSupabase) return (supa as any).portalAddFeedback(token, body, versionId, seconds)
  const inv = (local as any).inviteByToken(token)
  if (!inv) throw new Error('This link is no longer valid.')
  return local.addFeedback({ projectId: inv.project_id, fileVersionId: versionId, authorName: fallbackName, authorType: 'client', body, timestampSeconds: seconds })
}

export async function portalApprove(token: string, versionId: string, name: string, note: string, projectId: string, fileName: string, versionNumber: number) {
  if (isSupabase) return (supa as any).portalApprove(token, versionId, name, note)
  const versions = local.listVersions(projectId)
  const v = versions.find((x) => x.id === versionId)
  if (!v) throw new Error('Version not found.')
  return local.approveVersion({ projectId, version: v, fileName, approvedByName: name, note })
}

export async function portalFileUrl(token: string, version: { id: string; storage_path?: string }): Promise<string | null> {
  return (impl as any).portalFileUrl(token, version)
}

export function recordPortalVisit(token: string) { if (!isSupabase) local.recordPortalVisit(token) }
