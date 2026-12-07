import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Field, Spinner, useToast } from '../components/ui'
import * as db from '../lib/api'
import { LangToggle, t } from '../lib/i18n'
import { Brand } from './marketing'

function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-wrap">
      <aside className="auth-aside">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: '1.05rem' }}>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: '#4f46e5', display: 'grid', placeItems: 'center', fontSize: '.85rem' }}>CF</span>
            ClientFlow
          </div>
        </div>
        <div>
          <h2>{t('One link. One project. One recorded approval.')}</h2>
          <p>{t('Stop hunting through WhatsApp for the version the client approved.')}</p>
          <ul>
            {['Private portal link per client', 'File versions kept side by side', 'Timestamped feedback on video', 'Approval stored with name and time'].map((item) => (
              <li key={item}><Check size={16} style={{ marginTop: 2, flex: 'none' }} />{t(item)}</li>
            ))}
          </ul>
        </div>
        <p className="tiny" style={{ color: '#a5b4fc' }}><ShieldCheck size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> {t('Workspace isolation on every record.')}</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <div className="row-between">
            <Link to="/" className="row tiny muted" style={{ textDecoration: 'none' }}><ArrowLeft size={14} className="flip-rtl" /> {t('Back to site')}</Link>
            <LangToggle compact />
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}

export function Login() {
  const { signIn } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await signIn(email, password)
      toast.push(t('Signed in'), 'ok')
      nav('/app')
    } catch (e2) {
      setErr((e2 as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <AuthShell>
      <h1>{t('Welcome back')}</h1>
      <p className="muted small">{t('Sign in to your workspace.')}</p>
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <Field label={t('Email')}><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com" dir="ltr" /></Field>
        <Field label={t('Password')}><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" dir="ltr" /></Field>
        {err && <div className="banner danger small">{err}</div>}
        <button className="btn block" disabled={busy}>{busy ? <Spinner /> : <>{t('Sign in')} <ArrowRight size={15} className="flip-rtl" /></>}</button>
      </form>
      <p className="auth-alt">{t('No account yet?')} <Link to="/register">{t('Create a workspace')}</Link></p>
      <p className="auth-alt"><Link to="/reset">{t('Forgot your password?')}</Link></p>
    </AuthShell>
  )
}

export function Register() {
  const { signUp } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await signUp(email, password, name)
      toast.push(t('Workspace created'), 'ok')
      nav('/app')
    } catch (e2) {
      setErr((e2 as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <AuthShell>
      <h1>{t('Create your workspace')}</h1>
      <p className="muted small">{t('Free plan. No card. Your clients never need an account.')}</p>
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <Field label={t('Your name')}><input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Mustafa Ibrahim" /></Field>
        <Field label={t('Email')}><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com" dir="ltr" /></Field>
        <Field label={t('Password')} hint={t('At least 8 characters.')}><input className="input" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" dir="ltr" /></Field>
        {err && <div className="banner danger small">{err}</div>}
        <button className="btn block" disabled={busy}>{busy ? <Spinner /> : <>{t('Create workspace')} <ArrowRight size={15} className="flip-rtl" /></>}</button>
      </form>
      <p className="auth-alt">{t('Already have an account?')} <Link to="/login">{t('Sign in')}</Link></p>
    </AuthShell>
  )
}

export function Reset() {
  const toast = useToast()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      await db.resetPassword(email, password)
      toast.push(t('Password updated. Sign in with the new one.'), 'ok')
      nav('/login')
    } catch (e2) { setErr((e2 as Error).message) } finally { setBusy(false) }
  }

  return (
    <AuthShell>
      <h1>{t('Reset your password')}</h1>
      <p className="muted small">{t('This build has no email delivery configured, so the reset happens right here: enter the account email and the new password.')}</p>
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <Field label={t('Account email')}><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" /></Field>
        <Field label={t('New password')} hint={t('At least 8 characters.')}><input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" /></Field>
        {err && <div className="banner danger small">{err}</div>}
        <button className="btn block" disabled={busy}>{busy ? <Spinner /> : t('Set new password')}</button>
      </form>
      <p className="auth-alt"><Link to="/login">{t('Back to sign in')}</Link></p>
    </AuthShell>
  )
}

export { Brand }
