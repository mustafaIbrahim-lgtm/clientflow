import { useState } from 'react'
import { Bell, Check, CreditCard, Lock, ShieldCheck, Trash2 } from 'lucide-react'
import * as db from '../../lib/local'
import { Badge, Empty, Field, Stat, fmtDateTime, timeAgo, useToast } from '../../components/ui'
import { PLANS, planOf, type PlanId } from '../../lib/types'
import { useAuth } from '../../lib/auth'

export function Notifications() {
  const toast = useToast()
  const [, force] = useState(0)
  const rows = db.listNotifications()
  return (
    <>
      <div className="page-head">
        <div><h1 style={{ fontSize: '1.4rem' }}>Notifications</h1><p>{rows.filter((n) => !n.read).length} unread.</p></div>
        <button className="btn secondary" onClick={() => { db.markAllNotificationsRead(); force((n) => n + 1); toast.push('All marked read', 'ok') }}>Mark all read</button>
      </div>
      <div className="card">
        <div className="card-body tight">
          {rows.length === 0 ? <Empty icon={<Bell size={20} />} title="Nothing here yet" body="Feedback, approvals and status changes land here." /> : rows.map((n) => (
            <div className="file-row" key={n.id}>
              <span className="file-ico" style={{ background: n.read ? '#f1f5f9' : 'var(--accent-soft)', color: n.read ? 'var(--muted)' : 'var(--accent-ink)' }}><Bell size={14} /></span>
              <div className="grow">
                <div style={{ fontWeight: n.read ? 500 : 650 }}>{n.title}</div>
                <div className="tiny muted">{n.body}</div>
              </div>
              <span className="tiny muted nowrap">{timeAgo(n.created_at)}</span>
              {!n.read && <button className="btn ghost sm" onClick={() => { db.markNotificationRead(n.id); force((x) => x + 1) }}>Mark read</button>}
            </div>
          ))}
        </div>
      </div>
      <div className="banner info" style={{ marginTop: 16 }}>
        <Bell size={15} />
        <div>Email notifications are not sending yet: no SMTP provider is configured, so nothing here is duplicated by email.</div>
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
      <div className="page-head"><div><h1 style={{ fontSize: '1.4rem' }}>Settings</h1><p>Your profile and workspace branding.</p></div></div>
      <div className="section-gap" style={{ maxWidth: 720 }}>
        <div className="card">
          <div className="card-head"><h3>Profile</h3></div>
          <div className="card-body stack">
            <Field label="Full name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Email"><input className="input" value={profile?.email || ''} disabled /></Field>
            <div><button className="btn" onClick={() => { db.updateProfile({ full_name: name }); refresh(); toast.push('Profile saved', 'ok') }}>Save profile</button></div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>Workspace</h3></div>
          <div className="card-body stack">
            <Field label="Workspace name"><input className="input" value={wsName} onChange={(e) => setWsName(e.target.value)} /></Field>
            <Field label="Portal brand name" hint="Shown at the top of the client portal."><input className="input" value={brand} onChange={(e) => setBrand(e.target.value)} /></Field>
            <Field label="Brand colour" hint="Used on the portal header."><input className="input" type="color" style={{ padding: 4, height: 40 }} value={color} onChange={(e) => setColor(e.target.value)} /></Field>
            <div><button className="btn" onClick={() => { db.updateWorkspace({ name: wsName, brand_name: brand, brand_color: color }); refresh(); toast.push('Workspace saved', 'ok') }}>Save workspace</button></div>
          </div>
        </div>
        <div className="card">
          <div className="card-head"><h3>Security</h3></div>
          <div className="card-body stack">
            <p className="small muted">Passwords are stored as PBKDF2 hashes (120,000 iterations) in this build. In the hosted build, Supabase Auth owns credentials and sessions.</p>
            <div className="banner info"><Lock size={15} /><div>Two-factor authentication is not implemented yet.</div></div>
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
      <div className="page-head"><div><h1 style={{ fontSize: '1.4rem' }}>Billing & plan</h1><p>You are on the {plan.name} plan.</p></div></div>
      <div className="stat-grid">
        <Stat label="Clients" value={`${stats.clients} / ${plan.clients}`} />
        <Stat label="Projects" value={`${stats.projects} / ${plan.projects}`} />
        <Stat label="Storage" value={`${stats.storageMb} / ${plan.storage_mb} MB`} />
        <Stat label="Monthly cost" value={`$${plan.price}`} detail="payment provider not connected" />
      </div>
      <div className="banner warn" style={{ margin: '18px 0' }}>
        <CreditCard size={16} />
        <div><b>Checkout is disabled.</b> Plans, limits and usage tracking are real, but no payment provider is connected, so nothing can be charged and no upgrade takes effect until webhooks are verified.</div>
      </div>
      <div className="price-grid">
        {PLANS.map((p) => (
          <div className={`price ${p.id === workspace?.plan ? 'featured' : ''}`} key={p.id}>
            <h3>{p.name}</h3>
            <div className="amt">${p.price}<span> /month</span></div>
            <ul>{p.features.map((f) => <li key={f}><Check size={14} />{f}</li>)}</ul>
            {p.id === workspace?.plan ? <button className="btn secondary block" disabled>Current plan</button> : (
              <button className="btn secondary block" onClick={() => { db.changePlan(p.id as PlanId); refresh(); toast.push('Plan recorded as pending payment — no charge made', 'ok') }}>Switch to {p.name}</button>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

export function Admin() {
  const toast = useToast()
  const [, force] = useState(0)
  const data = db.adminOverview()
  if (!db.isAdmin()) return <Empty icon={<ShieldCheck size={20} />} title="Admins only" body="This panel is limited to the platform administrator." />
  return (
    <>
      <div className="page-head"><div><h1 style={{ fontSize: '1.4rem' }}>Admin panel</h1><p>Platform-wide view: users, workspaces, plans and usage.</p></div><Badge tone="approved">Administrator</Badge></div>
      <div className="stat-grid">
        <Stat label="Users" value={data.users.length} />
        <Stat label="Workspaces" value={data.workspaces.length} />
        <Stat label="Projects" value={data.projects} />
        <Stat label="MRR" value={`$${data.mrr}`} detail="active subscriptions" />
        <Stat label="Portal visits" value={data.portalVisits} />
        <Stat label="Approvals" value={data.approvals} />
      </div>
      <div className="card" style={{ marginTop: 18 }}>
        <div className="card-head"><h3>Users</h3><span className="tiny muted">Suspend abusive accounts or move a plan</span></div>
        <div className="card-body tight">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>User</th><th>Workspace</th><th>Plan</th><th>Status</th><th /></tr></thead>
              <tbody>
                {data.users.map((u) => {
                  const ws = data.workspaces.find((w) => w.owner_id === u.id)
                  return (
                    <tr key={u.id}>
                      <td><div style={{ fontWeight: 600 }}>{u.full_name}</div><div className="tiny muted">{u.email}</div></td>
                      <td className="small">{ws?.name || '—'}</td>
                      <td>
                        <select className="select" style={{ height: 32, width: 120 }} value={ws?.plan || 'free'} onChange={(e) => { if (ws) { db.setWorkspacePlan(ws.id, e.target.value as PlanId); toast.push('Plan updated', 'ok'); force((n) => n + 1) } }}>
                          {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </td>
                      <td>{u.suspended ? <span className="badge danger">Suspended</span> : <span className="badge approved">Active</span>}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn ghost sm" onClick={() => { db.setUserSuspended(u.id, !u.suspended); toast.push(u.suspended ? 'Account restored' : 'Account suspended', 'ok'); force((n) => n + 1) }}>
                          {u.suspended ? 'Restore' : 'Suspend'}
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
      <p className="tiny muted" style={{ marginTop: 14 }}>Private client files are not listed here on purpose. Admin sees counts and account state only.</p>
    </>
  )
}
