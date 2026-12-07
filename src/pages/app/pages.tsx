import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle, ArrowRight, CalendarClock, CheckCircle2, FolderKanban, MessageSquare, Plus, Search, Users, Archive, Pencil, Trash2,
} from 'lucide-react'
import * as db from '../../lib/api'
import { Badge, Empty, Field, Modal, Stat, fmtDate, timeAgo, useConfirm, useToast } from '../../components/ui'
import { STATUS_LABEL, type Client, type Project, type ProjectStatus } from '../../lib/types'
import { useAuth } from '../../lib/auth'
import { t } from '../../lib/i18n'

export function Dashboard() {
  const { profile, workspace } = useAuth()
  const stats = useMemo(() => db.analytics(), [])
  const projects = db.listProjects().filter((p) => p.status !== 'archived')
  const activity = db.activityFor()
  const today = new Date().toISOString().slice(0, 10)
  const upcoming = projects.filter((p) => p.due_date && p.due_date >= today && !['completed', 'archived'].includes(p.status)).slice(0, 5)
  const pendingApproval = projects.filter((p) => p.status === 'review')
  const clients = db.listClients(true)

  return (
    <>
      <div className="page-head">
        <div>
          <h1 style={{ fontSize: '1.4rem' }}>{t('Welcome back, {name}', { name: profile?.full_name?.split(' ')[0] || '' })}</h1>
          <p>{t('Where your delivery work stands today.')}</p>
        </div>
        <div className="row">
          <Link to="/app/clients" className="btn secondary">{t('Add client')}</Link>
          <Link to="/app/projects" className="btn">{t('New project')} <ArrowRight size={15} className="flip-rtl" /></Link>
        </div>
      </div>

      {workspace?.plan === 'free' && (
        <div className="banner info" style={{ marginBottom: 18 }}>
          <AlertCircle size={16} />
          <div className="grow">{t('Free plan in use: {clients}/3 clients and {projects}/3 active projects.', { clients: stats.clients, projects: stats.projects })} <Link to="/app/billing">{t('Compare plans')}</Link></div>
        </div>
      )}

      <div className="stat-grid">
        <Stat label={t('Active projects')} value={stats.projects} detail={t('{n} waiting on review', { n: pendingApproval.length })} icon={<FolderKanban size={14} />} />
        <Stat label={t('Clients')} value={stats.clients} detail={t('in this workspace')} icon={<Users size={14} />} />
        <Stat label={t('Pending approvals')} value={pendingApproval.length} detail={t('projects in review')} alert={pendingApproval.length > 0} icon={<CheckCircle2 size={14} />} />
        <Stat label={t('Overdue')} value={stats.overdue} detail={stats.overdue ? t('past the due date') : t('nothing overdue')} alert={stats.overdue > 0} icon={<CalendarClock size={14} />} />
      </div>

      {projects.length === 0 ? (
        <div className="card" style={{ marginTop: 18 }}>
          <Empty icon={<FolderKanban size={20} />} title={t('No projects yet')}
            body={t('Create a client, then a project, then send the portal link. Everything else follows.')}
            action={<div className="row wrap"><button className="btn secondary" onClick={() => { db.seedDemoData(); window.location.reload() }}>{t('Load sample data')}</button><Link to="/app/clients" className="btn secondary">{t('Add your first client')}</Link><Link to="/app/projects" className="btn">{t('Create a project')}</Link></div>} />
        </div>
      ) : (
        <div className="dash-grid" style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 18, marginTop: 18 }}>
          <div className="section-gap">
            <div className="card">
              <div className="card-head"><h3>{t('Upcoming deadlines')}</h3><Link className="small" to="/app/projects">{t('All projects')}</Link></div>
              <div className="card-body tight">
                {upcoming.length === 0 && <Empty title={t('Nothing scheduled')} body={t('Projects without a due date do not appear here.')} />}
                {upcoming.map((p) => {
                  const client = clients.find((c) => c.id === p.client_id)
                  return (
                    <div className="file-row" key={p.id}>
                      <span className="file-ico"><FolderKanban size={15} /></span>
                      <div className="grow">
                        <Link to={`/app/projects/${p.id}`} style={{ fontWeight: 600, color: 'var(--ink)' }}>{p.title}</Link>
                        <div className="tiny muted">{client?.name} · {t('due {date}', { date: fmtDate(p.due_date) })}</div>
                      </div>
                      <Badge tone={p.status}>{t(STATUS_LABEL[p.status])}</Badge>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="card">
              <div className="card-head"><h3>{t('Recent activity')}</h3></div>
              <div className="card-body">
                {activity.length === 0 && <Empty title={t('Nothing logged yet')} body={t('Client changes, uploads and approvals appear here.')} />}
                <div className="timeline">
                  {activity.slice(0, 8).map((a) => (
                    <div className="tl-item" key={a.id}>
                      <span className="tl-dot"><MessageSquare size={11} /></span>
                      <div className="tl-body">
                        <b>{t(a.action)}</b>{a.detail ? <span className="muted"> — {a.detail}</span> : null}
                        <div className="tl-time">{a.actor} · {timeAgo(a.created_at)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="section-gap">
            <div className="card">
              <div className="card-head"><h3>{t('Portal visits')}</h3></div>
              <div className="card-body">
                <div style={{ fontSize: '1.7rem', fontWeight: 680 }}>{stats.portalVisits}</div>
                <p className="small muted">{t('times a client opened a portal link.')}</p>
              </div>
            </div>
            <div className="card">
              <div className="card-head"><h3>{t('Storage')}</h3></div>
              <div className="card-body">
                <div className="row-between small"><span>{t('{n} MB used', { n: stats.storageMb })}</span><span className="muted">{stats.plan.storage_mb} MB</span></div>
                <div className="progress" style={{ marginTop: 8 }}><span style={{ width: `${Math.min(100, (stats.storageMb / stats.plan.storage_mb) * 100)}%` }} /></div>
                <p className="tiny muted" style={{ marginTop: 8 }}>{t('{plan} plan · {clients} clients · {projects} projects', { plan: t(stats.plan.name), clients: stats.plan.clients, projects: stats.plan.projects })}</p>
              </div>
            </div>
          </div>
        </div>
      )}
      <style>{`@media(max-width:900px){.dash-grid{grid-template-columns:1fr!important}}`}</style>
    </>
  )
}

export function Clients() {
  const toast = useToast()
  const confirm = useConfirm()
  const [q, setQ] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [editing, setEditing] = useState<Client | null>(null)
  const [creating, setCreating] = useState(false)
  const [, force] = useState(0)
  const rows = db.listClients(showArchived).filter((c) =>
    !q || `${c.name} ${c.company} ${c.email}`.toLowerCase().includes(q.toLowerCase()))

  const save = (data: { name: string; company: string; email: string; phone: string; notes: string }) => {
    try {
      if (editing) { db.updateClient(editing.id, data); toast.push(t('Client updated'), 'ok') }
      else { db.createClient(data); toast.push(t('Client created'), 'ok') }
      setCreating(false); setEditing(null); force((n) => n + 1)
    } catch (e) { toast.push((e as Error).message, 'error') }
  }

  return (
    <>
      <div className="page-head">
        <div><h1 style={{ fontSize: '1.4rem' }}>{t('Clients')}</h1><p>{t('{n} active clients in this workspace.', { n: db.listClients(false).length })}</p></div>
        <button className="btn" onClick={() => setCreating(true)}><Plus size={15} /> {t('New client')}</button>
      </div>

      <div className="card">
        <div className="card-head">
          <div className="row" style={{ flex: 1 }}>
            <div style={{ position: 'relative', flex: 1, maxWidth: 320 }}>
              <Search size={15} style={{ position: 'absolute', insetInlineStart: 11, top: 12, color: 'var(--muted-2)' }} />
              <input className="input" style={{ paddingInlineStart: 32 }} placeholder={t('Search clients')} value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <label className="row tiny muted" style={{ gap: 6 }}>
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> {t('Archived')}
            </label>
          </div>
        </div>
        <div className="card-body tight">
          {rows.length === 0 ? (
            <Empty icon={<Users size={20} />} title={q ? t('No matching clients') : t('No clients yet')}
              body={q ? t('Try a different search.') : t('Add the people you deliver work to.')}
              action={!q ? <button className="btn" onClick={() => setCreating(true)}><Plus size={15} /> {t('Add client')}</button> : undefined} />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('Client')}</th><th>{t('Company')}</th><th>{t('Contact')}</th><th>{t('Projects')}</th><th>{t('Added')}</th><th /></tr></thead>
                <tbody>
                  {rows.map((c) => {
                    const projects = db.listProjects().filter((p) => p.client_id === c.id)
                    return (
                      <tr key={c.id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{c.name} {c.archived && <span className="badge archived">{t('Archived')}</span>}</div>
                          {c.notes && <div className="tiny muted truncate" style={{ maxWidth: 280 }}>{c.notes}</div>}
                        </td>
                        <td>{c.company || '—'}</td>
                        <td className="small">{c.email}<div className="tiny muted">{c.phone}</div></td>
                        <td>{projects.length}</td>
                        <td className="small muted">{fmtDate(c.created_at)}</td>
                        <td>
                          <div className="row" style={{ justifyContent: 'flex-end' }}>
                            <button className="icon-btn" title={t('Edit')} onClick={() => setEditing(c)}><Pencil size={14} /></button>
                            <button className="icon-btn" title={c.archived ? t('Restore') : t('Archive')} onClick={() => { db.updateClient(c.id, { archived: !c.archived }); toast.push(c.archived ? t('Client restored') : t('Client archived'), 'ok'); force((n) => n + 1) }}><Archive size={14} /></button>
                            <button className="icon-btn" title={t('Delete')} onClick={() => confirm.confirm(t('Delete client?'), t('This removes {name} and {n} project(s) with their files, feedback and approvals. This cannot be undone.', { name: c.name, n: projects.length }), () => { db.deleteClient(c.id); toast.push(t('Client deleted'), 'ok'); force((n) => n + 1) })}><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {(creating || editing) && <ClientModal client={editing} onClose={() => { setCreating(false); setEditing(null) }} onSave={save} />}
      {confirm.node}
    </>
  )
}

function ClientModal({ client, onClose, onSave }: { client: Client | null; onClose: () => void; onSave: (d: any) => void }) {
  const [form, setForm] = useState({ name: client?.name || '', company: client?.company || '', email: client?.email || '', phone: client?.phone || '', notes: client?.notes || '' })
  return (
    <Modal title={client ? t('Edit client') : t('New client')} onClose={onClose}
      footer={<><button className="btn secondary" onClick={onClose}>{t('Cancel')}</button><button className="btn" form="client-form" type="submit">{client ? t('Save changes') : t('Create client')}</button></>}>
      <form id="client-form" className="form-grid" onSubmit={(e) => { e.preventDefault(); if (!form.name.trim()) return; onSave(form) }}>
        <div className="full"><Field label={t('Client name')}><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Layla Hassan" /></Field></div>
        <Field label={t('Company')}><input className="input" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Northwind Studio" /></Field>
        <Field label={t('Email')}><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="layla@northwind.example" dir="ltr" /></Field>
        <Field label={t('Phone')}><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+20 ..." dir="ltr" /></Field>
        <div className="full"><Field label={t('Notes')} hint={t('Internal only — never shown in the portal.')}><textarea className="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field></div>
      </form>
    </Modal>
  )
}

export function Projects() {
  const toast = useToast()
  const confirm = useConfirm()
  const nav = useNavigate()
  const [status, setStatus] = useState<'all' | ProjectStatus>('all')
  const [editing, setEditing] = useState<Project | null>(null)
  const [creating, setCreating] = useState(false)
  const [, force] = useState(0)
  const clients = db.listClients(true)
  const all = db.listProjects()
  const rows = all.filter((p) => status === 'all' ? p.status !== 'archived' : p.status === status)

  const save = (data: Omit<Project, 'id' | 'workspace_id' | 'created_at' | 'updated_at'>) => {
    try {
      if (editing) { db.updateProject(editing.id, data); toast.push(t('Project updated'), 'ok') }
      else { const p = db.createProject(data); toast.push(t('Project created'), 'ok'); nav(`/app/projects/${p.id}`); return }
      setCreating(false); setEditing(null); force((n) => n + 1)
    } catch (e) { toast.push((e as Error).message, 'error') }
  }

  return (
    <>
      <div className="page-head">
        <div><h1 style={{ fontSize: '1.4rem' }}>{t('Projects')}</h1><p>{t('{n} projects, {m} waiting on client review.', { n: all.filter((p) => p.status !== 'archived').length, m: all.filter((p) => p.status === 'review').length })}</p></div>
        <button className="btn" onClick={() => setCreating(true)} disabled={clients.length === 0}><Plus size={15} /> {t('New project')}</button>
      </div>

      {clients.length === 0 && <div className="banner warn" style={{ marginBottom: 16 }}><AlertCircle size={16} /><div>{t('Add a client first — a project has to belong to someone.')} <Link to="/app/clients">{t('Go to clients')}</Link></div></div>}

      <div className="tabs">
        {(['all', 'draft', 'active', 'review', 'approved', 'completed', 'archived'] as const).map((s) => (
          <button key={s} className={`tab ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>
            {s === 'all' ? t('All') : t(STATUS_LABEL[s])}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card-body tight">
          {rows.length === 0 ? (
            <Empty icon={<FolderKanban size={20} />} title={t('No projects here')} body={t('Create a project to start delivering work.')} action={<button className="btn" onClick={() => setCreating(true)} disabled={clients.length === 0}><Plus size={15} /> {t('New project')}</button>} />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('Project')}</th><th>{t('Client')}</th><th>{t('Status')}</th><th>{t('Due')}</th><th>{t('Files')}</th><th>{t('Feedback')}</th><th /></tr></thead>
                <tbody>
                  {rows.map((p) => {
                    const client = clients.find((c) => c.id === p.client_id)
                    const files = db.listFiles(p.id).length
                    const feedback = db.listFeedback(p.id)
                    return (
                      <tr key={p.id}>
                        <td><Link to={`/app/projects/${p.id}`} style={{ fontWeight: 600, color: 'var(--ink)' }}>{p.title}</Link><div className="tiny muted truncate" style={{ maxWidth: 320 }}>{p.description}</div></td>
                        <td className="small">{client?.name || '—'}</td>
                        <td><Badge tone={p.status}>{t(STATUS_LABEL[p.status])}</Badge></td>
                        <td className="small muted">{fmtDate(p.due_date)}</td>
                        <td>{files}</td>
                        <td>{feedback.filter((f) => !f.resolved).length}<span className="tiny muted"> {t('open')}</span></td>
                        <td>
                          <div className="row" style={{ justifyContent: 'flex-end' }}>
                            <button className="icon-btn" title={t('Edit')} onClick={() => setEditing(p)}><Pencil size={14} /></button>
                            <button className="icon-btn" title={t('Delete')} onClick={() => confirm.confirm(t('Delete project?'), t('This removes “{title}” with its files, feedback and approvals.', { title: p.title }), () => { db.deleteProject(p.id); toast.push(t('Project deleted'), 'ok'); force((n) => n + 1) })}><Trash2 size={14} /></button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {(creating || editing) && <ProjectModal project={editing} clients={clients} onClose={() => { setCreating(false); setEditing(null) }} onSave={save} />}
      {confirm.node}
    </>
  )
}

export function ProjectModal({ project, clients, onClose, onSave }: { project: Project | null; clients: Client[]; onClose: () => void; onSave: (d: any) => void }) {
  const [form, setForm] = useState({
    client_id: project?.client_id || clients[0]?.id || '',
    title: project?.title || '',
    description: project?.description || '',
    status: project?.status || 'draft' as ProjectStatus,
    start_date: project?.start_date || new Date().toISOString().slice(0, 10),
    due_date: project?.due_date || '',
  })
  return (
    <Modal title={project ? t('Edit project') : t('New project')} onClose={onClose}
      footer={<><button className="btn secondary" onClick={onClose}>{t('Cancel')}</button><button className="btn" type="submit" form="project-form">{project ? t('Save changes') : t('Create project')}</button></>}>
      <form id="project-form" className="form-grid" onSubmit={(e) => { e.preventDefault(); if (!form.title.trim()) return; onSave(form) }}>
        <div className="full"><Field label={t('Project title')}><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Northwind launch film" /></Field></div>
        <Field label={t('Client')}>
          <select className="select" value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.company ? ` — ${c.company}` : ''}</option>)}
          </select>
        </Field>
        <Field label={t('Status')}>
          <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}>
            {(['draft', 'active', 'review', 'approved', 'completed', 'archived'] as ProjectStatus[]).map((s) => <option key={s} value={s}>{t(STATUS_LABEL[s])}</option>)}
          </select>
        </Field>
        <Field label={t('Start date')}><input className="input" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
        <Field label={t('Due date')}><input className="input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></Field>
        <div className="full"><Field label={t('Brief')}><textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={t('What are we delivering?')} /></Field></div>
      </form>
    </Modal>
  )
}

export function Analytics() {
  const stats = db.analytics()
  const admin = db.adminOverview()
  const usage = db.activityFor()
  const rows = [
    [t('User registrations'), admin.registrations],
    [t('Active users (logged activity)'), admin.activeUsers],
    [t('Created projects'), admin.projects],
    [t('Client portal visits'), stats.portalVisits],
    [t('Approvals completed'), stats.approvals],
    [t('Free-to-paid conversions'), admin.subscriptions.filter((s) => s.plan !== 'free' && s.status === 'active').length],
    [t('MRR (USD)'), `$${admin.mrr}`],
  ] as const
  return (
    <>
      <div className="page-head"><div><h1 style={{ fontSize: '1.4rem' }}>{t('Analytics')}</h1><p>{t('Product metrics computed from this workspace\'s own records.')}</p></div></div>
      <div className="stat-grid">
        <Stat label={t('Projects')} value={stats.projects} detail={t('{n} in flight', { n: stats.pending })} />
        <Stat label={t('Approvals')} value={stats.approvals} detail={t('recorded sign-offs')} />
        <Stat label={t('Portal visits')} value={stats.portalVisits} detail={t('client opens')} />
        <Stat label={t('Storage')} value={`${stats.storageMb} MB`} detail={t('of {n} MB', { n: stats.plan.storage_mb })} />
      </div>
      <div className="card" style={{ marginTop: 18 }}>
        <div className="card-head"><h3>{t('Product analytics')}</h3><span className="tiny muted">{t('Live values, not simulated')}</span></div>
        <div className="card-body tight">
          <table className="table"><tbody>
            {rows.map(([k, v]) => <tr key={k}><td>{k}</td><td className="num" style={{ fontWeight: 600 }}>{v}</td></tr>)}
          </tbody></table>
        </div>
      </div>
      <div className="card" style={{ marginTop: 18 }}>
        <div className="card-head"><h3>{t('Usage log')}</h3></div>
        <div className="card-body tight">
          {usage.length === 0 ? <Empty title={t('No usage recorded yet')} /> : (
            <table className="table"><thead><tr><th>{t('Event')}</th><th>{t('Detail')}</th><th>{t('When')}</th></tr></thead>
              <tbody>{usage.slice(0, 20).map((u) => <tr key={u.id}><td>{t(u.action)}</td><td className="small muted">{u.detail}</td><td className="small muted">{timeAgo(u.created_at)}</td></tr>)}</tbody>
            </table>
          )}
        </div>
      </div>
    </>
  )
}
