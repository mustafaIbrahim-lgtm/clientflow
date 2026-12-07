import { useEffect, useState } from 'react'
import { Bell, Check, CreditCard, Lock, ShieldCheck, Users } from 'lucide-react'
import * as db from '../../lib/api'
import { Badge, Empty, Field, Spinner, Stat, fmtDateTime, timeAgo, useToast } from '../../components/ui'
import { PLANS, planOf, type PlanId } from '../../lib/types'
import { useAuth } from '../../lib/auth'
import { t } from '../../lib/i18n'

export function Notifications() {
  const toast = useToast()
  const [, force] = useState(0)
  const rows = db.listNotifications()
  return (
    <>
      <div className="page-head">
        <div><h1 style={{ fontSize: '1.4rem' }}>{t('Notifications')}</h1><p>{t('{n} unread.', { n: rows.filter((n) => !n.read).length })}</p></div>
        <button className="btn secondary" onClick={() => { db.markAllNotificationsRead(); force((n) => n + 1); toast.push(t('All marked read'), 'ok') }}>{t('Mark all read')}</button>
      </div>
      <div className="card">
        <div className="card-body tight">
          {rows.length === 0 ? <Empty icon={<Bell size={20} />} title={t('Nothing here yet')} body={t('Feedback, approvals and status changes land here.')} /> : rows.map((n) => (
            <div className="file-row" key={n.id}>
              <span className="file-ico" style={{ background: n.read ? '#f1f5f9' : 'var(--accent-soft)', color: n.read ? 'var(--muted)' : 'var(--accent-ink)' }}><Bell size={14} /></span>
              <div className="grow">
                <div style={{ fontWeight: n.read ? 500 : 650 }}>{n.title}</div>
                <div className="tiny muted">{n.body}</div>
              </div>
              <span className="tiny muted nowrap">{timeAgo(n.created_at)}</span>
              {!n.read && <button className="btn ghost sm" onClick={() => { db.markNotificationRead(n.id); force((x) => x + 1) }}>{t('Mark read')}</button>}
            </div>
          ))}
        </div>
      </div>
      <div className="banner info" style={{ marginTop: 16 }}>
        <Bell size={15} />
        <div>{t('Email notifications are not sending yet: no SMTP provider is configured, so nothing here is duplicated by email.')}</div>
      </div>
    </>
  )
}

export function Settings() {
  const { profile, workspace, refresh } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(profile?.full_name || '')
  const [wsName, setWsName] = useState(workspace?.name || '')
  const [brand, setBrand] = useState(workspace?.brand_name || '')
  const [color, setColor] = useState(workspace?.brand_color || '#4f46e5')

  return (
    <>
      <div className="page-head"><div><h1 style={{ fontSize: '1.4rem' }}>{t('Settings')}</h1><p>{t('Your profile and workspace branding.')}</p></div></div>
      <div className="section-gap" style={{ maxWidth: 720 }}>
        <div className="card">
          <div className="card-head"><h3>{t('Profile')}</h3></div>
          <div className="card-body stack">
            <Field label={t('Full name')}><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label={t('Email')}><input className="input" value={profile?.email || ''} disabled dir="ltr" /></Field>
            <div><button className="btn" onClick={() => { db.updateProfile({ full_name: name }); refresh(); toast.push(t('Profile saved'), 'ok') }}>{t('Save profile')}</button></div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>{t('Workspace')}</h3></div>
          <div className="card-body stack">
            <Field label={t('Workspace name')}><input className="input" value={wsName} onChange={(e) => setWsName(e.target.value)} /></Field>
            <Field label={t('Portal brand name')} hint={t('Shown at the top of the client portal.')}><input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} /></Field>
            <Field label={t('Brand colour')} hint={t('Used on the portal header.')}><input className="input" type="color" style={{ padding: 4, height: 40 }} value={color} onChange={(e) => setColor(e.target.value)} /></Field>
            <div><button className="btn" onClick={() => { db.updateWorkspace({ name: wsName, brand_name: brand, brand_color: color }); refresh(); toast.push(t('Workspace saved'), 'ok') }}>{t('Save workspace')}</button></div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>{t('Security')}</h3></div>
          <div className="card-body stack">
            <p className="small muted">{t('Supabase Auth owns credentials and sessions in the hosted build. Passwords are never stored by the app itself.')}</p>
            <div className="banner info"><Lock size={15} /><div>{t('Two-factor authentication is not implemented yet.')}</div></div>
          </div>
        </div>
      </div>
    </>
  )
}

export function Billing() {
  const { workspace, refresh } = useAuth()
  const toast = useToast()
  const plan = planOf(workspace?.plan || 'free')
  const stats = db.analytics()
  return (
    <>
      <div className="page-head"><div><h1 style={{ fontSize: '1.4rem' }}>{t('Billing & plan')}</h1><p>{t('You are on the {plan} plan.', { plan: t(plan.name) })}</p></div></div>
      <div className="stat-grid">
        <Stat label={t('Clients')} value={`${stats.clients} / ${plan.clients}`} />
        <Stat label={t('Projects')} value={`${stats.projects} / ${plan.projects}`} />
        <Stat label={t('Storage')} value={`${stats.storageMb} / ${plan.storage_mb} MB`} />
        <Stat label={t('Monthly cost')} value={`$${plan.price}`} detail={t('payment provider not connected')} />
      </div>
      <div className="banner warn" style={{ margin: '18px 0' }}>
        <CreditCard size={16} />
        <div><b>{t('Checkout is disabled.')}</b> {t('Plans, limits and usage tracking are real, but no payment provider is connected, so nothing can be charged and no upgrade takes effect until webhooks are verified.')}</div>
      </div>
      <div className="price-grid">
        {PLANS.map((p) => (
          <div className={`price ${p.id === workspace?.plan ? 'featured' : ''}`} key={p.id}>
            <h3>{t(p.name)}</h3>
            <div className="amt">${p.price}<span> {t('/month')}</span></div>
            <ul>{p.features.map((f) => <li key={f}><Check size={14} />{t(f)}</li>)}</ul>
            {p.id === workspace?.plan ? <button className="btn secondary block" disabled>{t('Current plan')}</button> : (
              <button className="btn secondary block" onClick={() => { db.changePlan(p.id as PlanId); refresh(); toast.push(t('Plan recorded as pending payment — no charge made'), 'ok') }}>{t('Switch to {plan}', { plan: t(p.name) })}</button>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

export function Admin() {
  const toast = useToast()
  const [data, setData] = useState<db.AdminOverview | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const admin = db.isAdmin()

  const load = () => {
    setErr('')
    db.adminOverviewAsync().then(setData).catch((e: Error) => setErr(e.message))
  }
  useEffect(() => { if (admin) load() }, [admin]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!admin) return <Empty icon={<ShieldCheck size={20} />} title={t('Admins only')} body={t('This panel is limited to the platform administrator.')} />

  const setPlan = async (wsId: string, plan: string) => {
    setBusy(true)
    try { await db.setWorkspacePlanAsync(wsId, plan as PlanId); toast.push(t('Plan updated'), 'ok'); load() }
    catch (e) { toast.push((e as Error).message, 'error') } finally { setBusy(false) }
  }
  const setSuspended = async (id: string, suspended: boolean) => {
    setBusy(true)
    try { await db.setUserSuspendedAsync(id, suspended); toast.push(suspended ? t('Account suspended') : t('Account restored'), 'ok'); load() }
    catch (e) { toast.push((e as Error).message, 'error') } finally { setBusy(false) }
  }

  return (
    <>
      <div className="page-head">
        <div><h1 style={{ fontSize: '1.4rem' }}>{t('Admin panel')}</h1><p>{t('Platform-wide view: users, workspaces, plans and usage.')}</p></div>
        <div className="row"><Badge tone="approved">{t('Administrator')}</Badge>{busy && <Spinner dark />}</div>
      </div>
      {err && <div className="banner danger" style={{ marginBottom: 16 }}><ShieldCheck size={16} /><div>{err}</div></div>}
      {!data ? <div className="center" style={{ padding: 40 }}><Spinner dark /></div> : (
        <>
          <div className="stat-grid">
            <Stat label={t('Users')} value={data.users.length} icon={<Users size={14} />} />
            <Stat label={t('Workspaces')} value={data.workspaces.length} />
            <Stat label={t('Projects')} value={data.projects} />
            <Stat label={t('MRR')} value={`$${data.mrr}`} detail={t('active subscriptions')} />
            <Stat label={t('Portal visits')} value={data.portalVisits} />
            <Stat label={t('Approvals')} value={data.approvals} />
          </div>
          <div className="card" style={{ marginTop: 18 }}>
            <div className="card-head"><h3>{t('Users')}</h3><span className="tiny muted">{t('Suspend abusive accounts or move a plan')}</span></div>
            <div className="card-body tight">
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>{t('User')}</th><th>{t('Workspace')}</th><th>{t('Plan')}</th><th>{t('Status')}</th><th /></tr></thead>
                  <tbody>
                    {data.users.map((u) => {
                      const ws = data.workspaces.find((w) => w.owner_id === u.id)
                      return (
                        <tr key={u.id}>
                          <td><div style={{ fontWeight: 600 }}>{u.full_name || u.email}</div><div className="tiny muted" dir="ltr">{u.email}</div></td>
                          <td className="small">{ws?.name || '—'}</td>
                          <td>
                            <select className="select" style={{ height: 32, width: 120 }} value={ws?.plan || 'free'} disabled={!ws || busy} onChange={(e) => { if (ws) void setPlan(ws.id, e.target.value) }}>
                              {PLANS.map((p) => <option key={p.id} value={p.id}>{t(p.name)}</option>)}
                            </select>
                          </td>
                          <td>{u.suspended ? <span className="badge danger">{t('Suspended')}</span> : <span className="badge approved">{t('Active')}</span>}</td>
                          <td style={{ textAlign: 'end' }}>
                            <button className="btn ghost sm" disabled={busy} onClick={() => void setSuspended(u.id, !u.suspended)}>
                              {u.suspended ? t('Restore') : t('Suspend')}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <p className="tiny muted" style={{ marginTop: 14 }}>{t('Private client files are not listed here on purpose. Admin sees counts and account state only.')}</p>
          <p className="tiny muted" style={{ marginTop: 4 }}>{t('This panel reads accounts server-side; the service key never reaches the browser.')}</p>
        </>
      )}
    </>
  )
}
