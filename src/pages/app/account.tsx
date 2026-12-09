import { useEffect, useRef, useState } from 'react'
import { Bell, Check, CreditCard, Clock, Lock, ShieldCheck, Users, Wallet } from 'lucide-react'
import * as db from '../../lib/api'
import { Badge, CopyButton, Empty, Field, Modal, Spinner, Stat, fmtDateTime, timeAgo, useToast } from '../../components/ui'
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
  const [cfg, setCfg] = useState<db.PaymentConfig | null>(null)
  const [reqs, setReqs] = useState<db.PaymentRequest[]>([])
  const [asking, setAsking] = useState<PlanId | null>(null)

  const load = () => {
    db.paymentConfigAsync().then(setCfg).catch(() => setCfg(null))
    db.myPaymentRequestsAsync().then(setReqs).catch(() => setReqs([]))
  }
  useEffect(load, []) // eslint-disable-line react-hooks/exhaustive-deps

  const walletPrice = (id: PlanId) => cfg?.prices?.[id]
  const pending = reqs.find((r) => r.status === 'pending')

  // While a transfer is waiting, the confirmation lands server-side with no
  // push channel behind it (no email provider connected), so the page checks
  // again on its own instead of asking the client to reload.
  //
  // The pending id is read from a ref, not from the effect's dependencies: the
  // first check that sees "approved" also clears the pending state, and an
  // effect keyed on it would be torn down before it could reload the plan.
  const pendingRef = useRef<string | null>(null)
  pendingRef.current = pending?.id || null
  useEffect(() => {
    let busy = false
    const tick = async () => {
      const pendingId = pendingRef.current
      if (!pendingId || busy || document.visibilityState === 'hidden') return
      busy = true
      try {
        const rows = await db.myPaymentRequestsAsync()
        const row = rows.find((r) => r.id === pendingId)
        setReqs(rows)
        if (row && row.status !== 'pending') {
          await db.refreshAll()
          refresh()
          toast.push(
            row.status === 'approved'
              ? t('Transfer confirmed. You are now on the {plan} plan.', { plan: t(planOf(row.plan).name) })
              : t('Your payment request was rejected. The note is in your requests list below.'),
            row.status === 'approved' ? 'ok' : 'error',
          )
        }
      } catch { /* keep the page as it is; the next check retries */ }
      finally { busy = false }
    }
    const id = window.setInterval(() => void tick(), 15000)
    const onVisible = () => { if (document.visibilityState === 'visible') void tick() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', onVisible) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="page-head"><div><h1 style={{ fontSize: '1.4rem' }}>{t('Billing & plan')}</h1><p>{t('You are on the {plan} plan.', { plan: t(plan.name) })}</p></div></div>
      <div className="stat-grid">
        <Stat label={t('Clients')} value={`${stats.clients} / ${plan.clients}`} />
        <Stat label={t('Projects')} value={`${stats.projects} / ${plan.projects}`} />
        <Stat label={t('Storage')} value={`${stats.storageMb} / ${plan.storage_mb} MB`} />
        <Stat label={t('Monthly cost')} value={plan.price ? `$${plan.price}` : t('Free')} detail={cfg?.enabled ? t('wallet payment') : t('payment provider not connected')} />
      </div>

      {cfg?.enabled ? (
        <div className="banner info" style={{ margin: '18px 0' }}>
          <Wallet size={16} />
          <div>
            <b>{t('Wallet payment is open.')}</b>{' '}
            {t('Send the amount to {number} ({name}), then submit the transfer reference below. We confirm it by hand, usually within a few hours, and your plan switches as soon as it is confirmed.', { number: cfg.wallet_number, name: cfg.wallet_name })}
          </div>
        </div>
      ) : (
        <div className="banner warn" style={{ margin: '18px 0' }}>
          <CreditCard size={16} />
          <div><b>{t('Checkout is closed for now.')}</b> {t('Card checkout needs a payment provider account. Wallet transfer is built and waiting to be switched on, so no upgrade can be charged or granted yet.')}</div>
        </div>
      )}

      {pending && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-body row wrap" style={{ gap: 12 }}>
            <span className="file-ico"><Clock size={15} /></span>
            <div className="grow">
              <div style={{ fontWeight: 650 }}>{t('Payment request under review')}</div>
              <div className="tiny muted">{t('{plan} · {amount} EGP · reference {ref}', { plan: t(planOf(pending.plan).name), amount: pending.amount_egp, ref: pending.reference })}</div>
              <div className="tiny muted">{t('This page refreshes by itself until the confirmation arrives.')}</div>
            </div>
            <span className="badge review">{t('Pending')}</span>
          </div>
        </div>
      )}

      <div className="price-grid">
        {PLANS.map((p) => {
          const isCurrent = p.id === workspace?.plan
          const egp = walletPrice(p.id)
          return (
            <div className={`price ${isCurrent ? 'featured' : ''}`} key={p.id}>
              <h3>{t(p.name)}</h3>
              <div className="amt">
                {p.price === 0 ? t('Free') : cfg?.enabled && egp ? <>{egp} <span>EGP {t('/month')}</span></> : <>${p.price}<span> {t('/month')}</span></>}
              </div>
              <ul>{p.features.map((f) => <li key={f}><Check size={14} />{t(f)}</li>)}</ul>
              {isCurrent ? <button className="btn secondary block" disabled>{t('Current plan')}</button>
                : p.id === 'free' ? <button className="btn secondary block" onClick={() => { db.changePlan('free'); refresh(); toast.push(t('Moved to the Free plan'), 'ok') }}>{t('Switch to {plan}', { plan: t(p.name) })}</button>
                : cfg?.enabled ? <button className="btn block" disabled={!!pending} onClick={() => setAsking(p.id)}>{pending ? t('A request is already waiting') : t('Pay by wallet')}</button>
                : <button className="btn secondary block" disabled>{t('Checkout closed')}</button>}
            </div>
          )
        })}
      </div>

      {reqs.length > 0 && (
        <div className="card" style={{ marginTop: 18 }}>
          <div className="card-head"><h3>{t('Your payment requests')}</h3></div>
          <div className="card-body tight">
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>{t('Plan')}</th><th>{t('Amount')}</th><th>{t('Reference')}</th><th>{t('Sent')}</th><th>{t('Status')}</th></tr></thead>
                <tbody>
                  {reqs.map((r) => (
                    <tr key={r.id}>
                      <td>{t(planOf(r.plan).name)}<span className="tiny muted"> · {t('{n} months', { n: r.months })}</span></td>
                      <td className="nowrap">{r.amount_egp} EGP</td>
                      <td className="small" dir="ltr">{r.reference}</td>
                      <td className="tiny muted nowrap">{fmtDateTime(r.created_at)}</td>
                      <td>
                        {r.status === 'approved' ? <span className="badge approved">{t('Confirmed')}</span>
                          : r.status === 'rejected' ? <span className="badge danger">{t('Rejected')}</span>
                          : <span className="badge review">{t('Pending')}</span>}
                        {r.review_note ? <div className="tiny muted">{r.review_note}</div> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <p className="tiny muted" style={{ marginTop: 14 }}>{t('Prices are shown in Egyptian pounds for wallet transfer. Cancelling is free: tell us before the next period and the plan drops to Free at the end of it.')} <a href="#/legal/refund">{t('Refund & cancellation policy')}</a></p>

      {asking && cfg && (
        <WalletCheckout
          planId={asking}
          cfg={cfg}
          onClose={() => setAsking(null)}
          onDone={() => { setAsking(null); load(); refresh() }}
        />
      )}
    </>
  )
}

function WalletCheckout({ planId, cfg, onClose, onDone }: {
  planId: PlanId; cfg: db.PaymentConfig; onClose: () => void; onDone: () => void
}) {
  const { profile } = useAuth()
  const toast = useToast()
  const plan = planOf(planId)
  const unit = cfg.prices?.[planId] || 0
  const [months, setMonths] = useState(1)
  const [senderName, setSenderName] = useState(profile?.full_name || '')
  const [senderPhone, setSenderPhone] = useState('')
  const [reference, setReference] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const total = unit * months
  const instructions = document.documentElement.lang === 'ar' && cfg.instructions_ar ? cfg.instructions_ar : cfg.instructions_en

  const submit = async () => {
    setBusy(true); setErr('')
    try {
      await db.createPaymentRequestAsync({ plan: planId, months, sender_name: senderName, sender_phone: senderPhone, reference, note })
      toast.push(t('Request sent. We will confirm your transfer.'), 'ok')
      onDone()
    } catch (e) {
      const msg = (e as Error).message
      setErr(msg === 'manual_payments_closed' ? t('Wallet payment is not open yet.') : msg)
    } finally { setBusy(false) }
  }

  return (
    <Modal
      title={t('Pay by wallet — {plan}', { plan: t(plan.name) })}
      onClose={onClose}
      footer={<>
        <button className="btn ghost" onClick={onClose} disabled={busy}>{t('Cancel')}</button>
        <button className="btn" onClick={() => void submit()} disabled={busy || reference.trim().length < 3}>{busy ? <Spinner /> : t('I sent the transfer')}</button>
      </>}
    >
      <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="tiny muted">{t('1. Send this amount')}</div>
        <div style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-.02em' }}>{total} <span className="small muted">EGP</span></div>
        <div className="tiny muted">{t('2. To this wallet number')}</div>
        <div className="copy-row">
          <input className="input" readOnly value={cfg.wallet_number} dir="ltr" />
          <CopyButton value={cfg.wallet_number} />
        </div>
        <div className="small">{cfg.wallet_name}</div>
        {instructions ? <div className="tiny muted">{instructions}</div> : null}
      </div>
      <Field label={t('Months')} hint={t('Pay for several months at once if you prefer.')}>
        <select className="select" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
          {[1, 3, 6, 12].map((m) => <option key={m} value={m}>{t('{n} months', { n: m })}</option>)}
        </select>
      </Field>
      <Field label={t('Name on the transfer')}><input className="input" value={senderName} onChange={(e) => setSenderName(e.target.value)} /></Field>
      <Field label={t('Phone you sent from')} hint={t('The wallet number the money left from.')}><input className="input" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} placeholder="+20 ..." dir="ltr" /></Field>
      <Field label={t('Transfer reference')} hint={t('The transaction number from the wallet message. We match on this.')}><input className="input" value={reference} onChange={(e) => setReference(e.target.value)} dir="ltr" /></Field>
      <Field label={t('Note (optional)')}><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {err && <div className="banner danger"><CreditCard size={15} /><div>{err}</div></div>}
    </Modal>
  )
}

export function Admin() {
  const toast = useToast()
  const [data, setData] = useState<db.AdminOverview | null>(null)
  const [pays, setPays] = useState<db.PaymentRequest[]>([])
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const admin = db.isAdmin()

  const load = () => {
    setErr('')
    db.adminOverviewAsync().then(setData).catch((e: Error) => setErr(e.message))
    db.adminPaymentRequestsAsync().then(setPays).catch(() => setPays([]))
  }
  useEffect(() => { if (admin) load() }, [admin]) // eslint-disable-line react-hooks/exhaustive-deps

  // Requests arrive while the panel is open, so the list keeps itself current.
  // Nothing pushes to the browser (no email or realtime channel is wired), so a
  // short poll is the whole mechanism.
  useEffect(() => {
    if (!admin) return
    let alive = true
    let busy = false
    const tick = async () => {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      try {
        const rows = await db.adminPaymentRequestsAsync()
        if (alive) setPays(rows)
      } catch { /* next check retries */ }
      finally { busy = false }
    }
    const id = window.setInterval(() => void tick(), 20000)
    const onVisible = () => { if (document.visibilityState === 'visible') void tick() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { alive = false; window.clearInterval(id); document.removeEventListener('visibilitychange', onVisible) }
  }, [admin]) // eslint-disable-line react-hooks/exhaustive-deps

  const pendingCount = pays.filter((r) => r.status === 'pending').length

  if (!admin) return <Empty icon={<ShieldCheck size={20} />} title={t('Admins only')} body={t('This panel is limited to the platform administrator.')} />

  const setPlan = async (wsId: string, plan: string) => {
    setBusy(true)
    try { await db.setWorkspacePlanAsync(wsId, plan as PlanId); toast.push(t('Plan updated'), 'ok'); load() }
    catch (e) { toast.push((e as Error).message, 'error') } finally { setBusy(false) }
  }
  const review = async (id: string, approve: boolean) => {
    setBusy(true)
    try { await db.reviewPaymentRequestAsync(id, approve); toast.push(approve ? t('Payment confirmed') : t('Request rejected'), 'ok'); load() }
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
      {pendingCount > 0 && (
        <div className="banner warn" style={{ marginBottom: 16 }}>
          <Wallet size={16} />
          <div><b>{t('{n} waiting for confirmation', { n: pendingCount })}</b> {t('Confirm a wallet transfer below and the workspace plan moves at once.')}</div>
        </div>
      )}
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
          <div className="card" style={{ marginTop: 18 }}>
            <div className="card-head">
              <h3>{t('Payment requests')}</h3>
              <span className="tiny muted">{t('Confirm wallet transfers by hand. Approving moves the plan.')} {t('This list refreshes by itself every few seconds.')}</span>
            </div>
            <div className="card-body tight">
              {pays.length === 0 ? (
                <Empty icon={<Wallet size={18} />} title={t('No payment requests')} body={t('Requests sent from the billing page land here.')} />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead><tr><th>{t('Workspace')}</th><th>{t('Plan')}</th><th>{t('Amount')}</th><th>{t('Sender')}</th><th>{t('Reference')}</th><th>{t('Sent')}</th><th>{t('Status')}</th><th /></tr></thead>
                    <tbody>
                      {pays.map((r) => (
                        <tr key={r.id}>
                          <td><div style={{ fontWeight: 600 }}>{r.workspace || '—'}</div><div className="tiny muted" dir="ltr">{r.email}</div></td>
                          <td>{t(planOf(r.plan).name)}<span className="tiny muted"> · {t('{n} months', { n: r.months })}</span></td>
                          <td className="nowrap">{r.amount_egp} EGP</td>
                          <td className="small"><div>{r.sender_name}</div><div className="tiny muted" dir="ltr">{r.sender_phone}</div></td>
                          <td className="small" dir="ltr">{r.reference}{r.note ? <div className="tiny muted">{r.note}</div> : null}</td>
                          <td className="tiny muted nowrap">{fmtDateTime(r.created_at)}</td>
                          <td>
                            {r.status === 'approved' ? <span className="badge approved">{t('Confirmed')}</span>
                              : r.status === 'rejected' ? <span className="badge danger">{t('Rejected')}</span>
                              : <span className="badge review">{t('Pending')}</span>}
                          </td>
                          <td style={{ textAlign: 'end' }}>
                            {r.status === 'pending' && (
                              <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                                <button className="btn sm" disabled={busy} onClick={() => void review(r.id, true)}>{t('Confirm')}</button>
                                <button className="btn ghost sm" disabled={busy} onClick={() => void review(r.id, false)}>{t('Reject')}</button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
          <p className="tiny muted" style={{ marginTop: 14 }}>{t('Private client files are not listed here on purpose. Admin sees counts and account state only.')}</p>
          <p className="tiny muted" style={{ marginTop: 4 }}>{t('This panel reads accounts server-side; the service key never reaches the browser.')}</p>
        </>
      )}
    </>
  )
}
