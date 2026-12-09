import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell, CreditCard, FolderKanban, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, Users, X, ChartNoAxesColumn,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { LangToggle, t } from '../lib/i18n'
import * as db from '../lib/api'
import { useToast } from './ui'

const NAV = [
  { to: '/app', label: 'Dashboard', icon: <LayoutDashboard size={17} />, end: true },
  { to: '/app/clients', label: 'Clients', icon: <Users size={17} /> },
  { to: '/app/projects', label: 'Projects', icon: <FolderKanban size={17} /> },
  { to: '/app/analytics', label: 'Analytics', icon: <ChartNoAxesColumn size={17} /> },
]

const SECONDARY = [
  { to: '/app/notifications', label: 'Notifications', icon: <Bell size={17} /> },
  { to: '/app/billing', label: 'Billing & plan', icon: <CreditCard size={17} /> },
  { to: '/app/settings', label: 'Settings', icon: <Settings size={17} /> },
]

export function AppShell() {
  const { profile, workspace, signOut, isDemo } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const unread = db.listNotifications().filter((n) => !n.read).length
  const admin = db.isAdmin()

  // Admin only: how many wallet transfers are waiting. This is the panel's own
  // notification, since no email provider is connected. Counts only, and it
  // polls a small server function rather than the request rows.
  const [waiting, setWaiting] = useState<number | null>(null)
  const seenAt = useRef<number | null>(null)
  useEffect(() => {
    if (!admin) { setWaiting(null); seenAt.current = null; return }
    let alive = true
    const tick = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const a = await db.adminPaymentAlertsAsync()
        if (!alive) return
        setWaiting(a.pending)
        const at = a.newest_at ? Date.parse(a.newest_at) : 0
        if (seenAt.current === null) seenAt.current = at
        else if (at > seenAt.current) {
          seenAt.current = at
          toast.push(t('New payment request from {workspace}', { workspace: a.newest_workspace || '—' }), 'info')
        }
      } catch { /* next check retries */ }
    }
    void tick()
    const id = window.setInterval(() => void tick(), 45000)
    const onVisible = () => { if (document.visibilityState === 'visible') void tick() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { alive = false; window.clearInterval(id); document.removeEventListener('visibilitychange', onVisible) }
  }, [admin]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setOpen(false) }, [loc.pathname])

  const doSignOut = () => { signOut(); toast.push(t('Signed out'), 'ok'); nav('/') }

  return (
    <div className="shell">
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="row-between" style={{ paddingInlineEnd: 4 }}>
          <Link to="/app" className="brand"><span className="brand-mark">CF</span><span>ClientFlow</span></Link>
          <button className="icon-btn mobile-only" onClick={() => setOpen(false)} aria-label={t('Close menu')}><X size={16} /></button>
        </div>
        <nav aria-label={t('Workspace')}>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              {n.icon}{t(n.label)}
            </NavLink>
          ))}
          <div className="nav-label">{t('Account')}</div>
          {SECONDARY.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              {n.icon}{t(n.label)}
              {n.label === 'Notifications' && unread > 0 && <span className="count">{unread}</span>}
            </NavLink>
          ))}
          {admin && (
            <NavLink to="/app/admin" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <ShieldCheck size={17} />{t('Admin panel')}
              {waiting !== null && waiting > 0 && <span className="count">{waiting}</span>}
            </NavLink>
          )}
        </nav>
        <div className="sidebar-foot">
          <div className="ws-chip">
            <span className="avatar">{(profile?.full_name || 'U').slice(0, 1).toUpperCase()}</span>
            <div className="grow truncate">
              <div style={{ fontSize: '.84rem', fontWeight: 600 }} className="truncate">{profile?.full_name}</div>
              <div className="tiny muted truncate">{t(workspace?.plan || 'plan')}</div>
            </div>
          </div>
          <button className="nav-item" onClick={doSignOut}><LogOut size={17} />{t('Sign out')}</button>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setOpen(true)} aria-label={t('Open menu')}><Menu size={17} /></button>
          <div className="grow truncate">
            <div className="tiny muted truncate">{workspace?.name}{isDemo ? ` · ${t('local demo mode')}` : ''}</div>
          </div>
          <LangToggle compact />
          <Link to="/app/notifications" className="icon-btn" aria-label={`${t('Notifications')} (${unread})`} style={{ position: 'relative' }}>
            <Bell size={16} />
            {unread > 0 && <span style={{ position: 'absolute', top: 5, insetInlineEnd: 6, width: 7, height: 7, borderRadius: '50%', background: 'var(--accent)' }} />}
          </Link>
          <Link to="/app/projects" className="btn sm">{t('New project')}</Link>
        </div>
        <div className="content"><Outlet /></div>
      </div>
    </div>
  )
}
