import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Field, Spinner, useToast } from '../components/ui'
import * as db from '../lib/local'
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
          <h2>One link. One project. One recorded approval.</h2>
          <p>Stop hunting through WhatsApp for the version the client approved.</p>
          <ul>
            {['Private portal link per client', 'File versions kept side by side', 'Timestamped feedback on video', 'Approval stored with name and time'].map((t) => (
              <li key={t}><Check size={16} style={{ marginTop: 2, flex: 'none' }} />{t}</li>
            ))}
          </ul>
        </div>
        <p className="tiny" style={{ color: '#a5b4fc' }}><ShieldCheck size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Workspace isolation on every record.</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <Link to="/" className="row tiny muted" style={{ textDecoration: 'none' }}><ArrowLeft size={14} /> Back to site</Link>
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
      toast.push('Signed in', 'ok')
      nav('/app')
    } catch (e2) {
      setErr((e2 as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <AuthShell>
      <h1>Welcome back</h1>
      <p className="muted small">Sign in to your workspace.</p>
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <Field label="Email"><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com" /></Field>
        <Field label="Password"><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></Field>
        {err && <div className="banner danger small">{err}</div>}
        <button className="btn block" disabled={busy}>{busy ? <Spinner /> : <>Sign in <ArrowRight size={15} /></>}</button>
      </form>
      <p className="auth-alt">No account yet? <Link to="/register">Create a workspace</Link></p>
      <p className="auth-alt"><Link to="/reset">Forgot your password?</Link></p>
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
      toast.push('Workspace created', 'ok')
      nav('/app')
    } catch (e2) {
      setErr((e2 as Error).message)
    } finally { setBusy(false) }
  }

  return (
    <AuthShell>
      <h1>Create your workspace</h1>
      <p className="muted small">Free plan. No card. Your clients never need an account.</p>
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <Field label="Your name"><input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Mustafa Ibrahim" /></Field>
        <Field label="Email"><input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@studio.com" /></Field>
        <Field label="Password" hint="At least 8 characters."><input className="input" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></Field>
        {err && <div className="banner danger small">{err}</div>}
        <button className="btn block" disabled={busy}>{busy ? <Spinner /> : <>Create workspace <ArrowRight size={15} /></>}</button>
      </form>
      <p className="auth-alt">Already have an account? <Link to="/login">Sign in</Link></p>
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
      toast.push('Password updated. Sign in with the new one.', 'ok')
      nav('/login')
    } catch (e2) { setErr((e2 as Error).message) } finally { setBusy(false) }
  }

  return (
    <AuthShell>
      <h1>Reset your password</h1>
      <p className="muted small">This build has no email delivery configured, so the reset happens right here: enter the account email and the new password.</p>
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <Field label="Account email"><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="New password" hint="At least 8 characters."><input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {err && <div className="banner danger small">{err}</div>}
        <button className="btn block" disabled={busy}>{busy ? <Spinner /> : 'Set new password'}</button>
      </form>
      <p className="auth-alt"><Link to="/login">Back to sign in</Link></p>
    </AuthShell>
  )
}

export { Brand }
