import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, Bell, Check, FileStack, FolderKanban, Globe2, LayoutDashboard,
  Link2, Lock, MessageSquare, ShieldCheck, Sparkles, Users, Wallet,
} from 'lucide-react'
import { PLANS } from '../lib/types'
import { LangToggle, t } from '../lib/i18n'
import * as db from '../lib/api'

export function Brand({ to = '/' }: { to?: string }) {
  return (
    <Link to={to} className="brand">
      <span className="brand-mark">CF</span>
      <span>ClientFlow</span>
    </Link>
  )
}

function MktNav() {
  return (
    <header className="mkt-nav">
      <div className="mkt-nav-inner">
        <Brand />
        <nav className="mkt-links" aria-label={t('Features')}>
          <Link to="/features">{t('Features')}</Link>
          <Link to="/pricing">{t('Pricing')}</Link>
          <Link to="/faq">{t('FAQ')}</Link>
          <a href="#how">{t('How it works')}</a>
        </nav>
        <div className="mkt-cta">
          <LangToggle />
          <Link className="btn ghost" to="/login">{t('Sign in')}</Link>
          <Link className="btn" to="/register">{t('Start free')} <ArrowRight size={15} className="flip-rtl" /></Link>
        </div>
      </div>
    </header>
  )
}

function MktFooter() {
  return (
    <footer className="mkt-footer">
      <div className="mkt-footer-inner">
        <div>
          <Brand />
          <p className="small" style={{ marginTop: 8, maxWidth: '36ch' }}>{t('Client collaboration, delivery, feedback and approvals for creative freelancers and small agencies.')}</p>
        </div>
        <div className="footer-links">
          <Link to="/features">{t('Features')}</Link>
          <Link to="/pricing">{t('Pricing')}</Link>
          <Link to="/faq">{t('FAQ')}</Link>
          <Link to="/legal/terms">{t('Terms')}</Link>
          <Link to="/legal/privacy">{t('Privacy')}</Link>
          <Link to="/legal/refund">{t('Refund policy')}</Link>
        </div>
      </div>
      <div className="mkt-footer-inner" style={{ marginTop: 18 }}>
        <span className="tiny">{t('© {year} ClientFlow. Built as a production-oriented MVP.', { year: new Date().getFullYear() })}</span>
      </div>
    </footer>
  )
}

export function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <MktNav />
      <main>{children}</main>
      <MktFooter />
      <MobileCta />
    </div>
  )
}

const FEATURES = [
  { icon: <Users size={19} />, title: 'Client management', body: 'Every client, their contact details, history and archived work in one list with search and filters.' },
  { icon: <FolderKanban size={19} />, title: 'Project delivery', body: 'Draft, Active, In review, Approved, Completed. Start and due dates, timeline, and who can see what.' },
  { icon: <Link2 size={19} />, title: 'Secure client portal', body: 'A unique invitation link per client. They see only their own project — no account to create, no data crossover.' },
  { icon: <FileStack size={19} />, title: 'File versions', body: 'Upload, organise and re-upload. Every version is kept so nobody argues about which cut they approved.' },
  { icon: <MessageSquare size={19} />, title: 'Structured feedback', body: 'Comments with video timestamps, revision requests, and a resolved flag so nothing gets lost in WhatsApp.' },
  { icon: <BadgeCheck size={19} />, title: 'Approvals with a record', body: 'Clients approve a specific version. ClientFlow records who approved it and when. Locked after approval.' },
  { icon: <Bell size={19} />, title: 'Notifications', body: 'New feedback, approvals, status changes and deadline reminders land in your inbox inside the app.' },
  { icon: <LayoutDashboard size={19} />, title: 'Dashboard & analytics', body: 'Active projects, pending approvals, overdue work, portal visits and free-to-paid conversion in one view.' },
  { icon: <ShieldCheck size={19} />, title: 'Built to be safe', body: 'Row level security on every record, server-side validation, rate limits and audit logs.' },
]

// Wallet prices in Egyptian pounds. These mirror app_settings in the database;
// the billing page inside the app reads the live value, so a price change has to
// be made in both places.
const EGP: Record<string, number> = { starter: 450, pro: 950, agency: 1950 }

function MobileCta() {
  return (
    <div className="mobile-cta">
      <Link className="btn" to="/register">{t('Start free — no card')}</Link>
      <Link className="btn secondary" to="/pricing">{t('Pricing')}</Link>
    </div>
  )
}

export function Landing() {
  return (
    <MarketingLayout>
      <section className="hero">
        <div className="hero-inner">
          <div>
            <span className="eyebrow"><Sparkles size={14} /> {t('For video editors, designers and social managers')}</span>
            <h1>{t('Deliver the work. Collect the feedback. Get the approval.')}</h1>
            <p className="lead">{t('ClientFlow gives every client one clean portal link for their project — files, versions, timestamped comments and a final approval that is recorded, so the "which version did you approve?" message never happens again.')}</p>
            <div className="hero-actions">
              <Link className="btn lg" to="/register">{t('Start free — no card')} <ArrowRight size={16} className="flip-rtl" /></Link>
              <Link className="btn secondary lg" to="/login">{t('Sign in')}</Link>
            </div>
            <p className="hero-note">{t('Free plan: 3 clients, 3 active projects, unlimited feedback. Paid plans from {price} EGP per month, paid by wallet transfer — no card.', { price: EGP.starter })}</p>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hv-bar"><span className="hv-dot" /><span className="hv-dot" /><span className="hv-dot" /><span className="tiny muted" style={{ marginInlineStart: 8 }}>northwind.clientflow.app</span></div>
            <div className="hv-body">
              <div className="row-between">
                <strong style={{ fontSize: '.95rem' }}>{t('Northwind launch film')}</strong>
                <span className="badge review">{t('In review')}</span>
              </div>
              <div>
                <div className="tiny muted">{t('Progress')}</div>
                <div className="hv-track"><span style={{ width: '72%' }} /></div>
              </div>
              {[
                ['v3', 'launch-film-v3.mp4', '2 comments'],
                ['v2', 'launch-film-v2.mp4', 'approved cut'],
                ['PDF', 'storyboard.pdf', 'v1'],
              ].map(([tag, name, meta]) => (
                <div className="hv-row" key={name}>
                  <span className="hv-thumb">{tag}</span>
                  <div className="grow">
                    <div style={{ fontSize: '.85rem', fontWeight: 600 }}>{name}</div>
                    <div className="tiny muted">{t(meta)}</div>
                  </div>
                  <Check size={15} color="#0f766e" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mkt-section alt" id="how">
        <div className="mkt-inner">
          <div className="section-head">
            <h2>{t('Three steps from brief to sign-off')}</h2>
            <p>{t('No client training, no shared drives, no screenshots of timelines.')}</p>
          </div>
          <div className="grid-3">
            {[
              { n: '01', t: 'Create the project', b: 'Pick a client, add the brief, set the due date. The project appears on your dashboard with its status.' },
              { n: '02', t: 'Send the portal link', b: 'One unique link per client. They open it, see only their project, and can comment on the exact second of the video.' },
              { n: '03', t: 'Get the approval', b: 'They approve a specific version. ClientFlow stores who approved it and when, and moves the project to Approved.' },
            ].map((s) => (
              <div className="feature" key={s.n}>
                <div className="k mono tiny" style={{ color: 'var(--accent)', fontWeight: 700 }}>{s.n}</div>
                <h3 style={{ marginTop: 6 }}>{t(s.t)}</h3>
                <p>{t(s.b)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mkt-section">
        <div className="mkt-inner">
          <div className="section-head">
            <h2>{t('Everything a delivery workflow needs')}</h2>
            <p>{t('Built as a real application with a database, not a landing page with pretty buttons.')}</p>
          </div>
          <div className="grid-3">
            {FEATURES.slice(0, 6).map((f) => (
              <div className="feature" key={f.title}>
                <div className="ico">{f.icon}</div>
                <h3>{t(f.title)}</h3>
                <p>{t(f.body)}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 22 }}>
            <Link className="btn secondary" to="/features">{t('See all features')} <ArrowRight size={15} className="flip-rtl" /></Link>
          </div>
        </div>
      </section>

      <section className="mkt-section" id="compare">
        <div className="mkt-inner">
          <div className="section-head">
            <h2>{t('Why not just WhatsApp and Drive?')}</h2>
            <p>{t('They are free and everyone has them. The cost shows up later, when nobody can find which version the client approved.')}</p>
          </div>
          <div className="table-wrap">
            <table className="table compare">
              <thead>
                <tr><th>{t('The thing that goes wrong')}</th><th>{t('WhatsApp + Drive')}</th><th>{t('ClientFlow')}</th></tr>
              </thead>
              <tbody>
                {[
                  ['Which version did they approve?', 'Scroll the chat until you find it', 'One approved version, stored with the name and the time'],
                  ['Client feedback', 'Voice notes and screenshots of the timeline', 'A comment pinned to the exact second of the video'],
                  ['Client access', 'A shared folder with everything in it', 'One private link per client, showing only their project'],
                  ['Proof of approval', 'A thumbs up somewhere in the chat', 'A record you can open months later'],
                ].map(([a, b, c]) => (
                  <tr key={a}>
                    <td style={{ fontWeight: 600 }}>{t(a)}</td>
                    <td className="small muted">{t(b)}</td>
                    <td className="small"><span className="ok-mark"><Check size={13} /></span>{t(c)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mkt-section alt" id="portal">
        <div className="mkt-inner hero-inner" style={{ alignItems: 'center' }}>
          <div>
            <h2>{t('What your client actually sees')}</h2>
            <p className="muted" style={{ marginTop: 10 }}>{t('No account, no app to install, no password. One link opens on any phone.')}</p>
            <ul className="tick-list">
              {[
                'The project, its files and every version, side by side',
                'A comment box pinned to the second they mean',
                'One approve button, and the record is written',
                'Only their project — nothing else in the workspace',
              ].map((x) => <li key={x}><Check size={15} />{t(x)}</li>)}
            </ul>
            <div className="hero-actions">
              <Link className="btn" to="/register">{t('Start free — no card')} <ArrowRight size={15} className="flip-rtl" /></Link>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hv-bar"><span className="hv-dot" /><span className="hv-dot" /><span className="hv-dot" /><span className="tiny muted" style={{ marginInlineStart: 8 }}>clientflow.app/p/9f2c</span></div>
            <div className="hv-body">
              <div className="row-between"><strong style={{ fontSize: '.95rem' }}>{t('Northwind launch film')}</strong><span className="badge review">{t('In review')}</span></div>
              <div className="tiny muted">{t('For Layla at Northwind Studio')}</div>
              <div className="hv-row">
                <span className="hv-thumb">v3</span>
                <div className="grow"><div style={{ fontSize: '.85rem', fontWeight: 600 }}>launch-film-v3.mp4</div><div className="tiny muted">{t('Uploaded today')}</div></div>
                <span className="btn sm">{t('Approve v3')}</span>
              </div>
              <div className="hv-row" style={{ alignItems: 'flex-start' }}>
                <span className="hv-thumb">14s</span>
                <div className="grow"><div style={{ fontSize: '.85rem', fontWeight: 600 }}>{t('Can we hold the logo two seconds longer?')}</div><div className="tiny muted">{t('Layla · pinned to 00:14')}</div></div>
              </div>
              <div className="hv-row">
                <span className="hv-thumb">✓</span>
                <div className="grow"><div style={{ fontSize: '.85rem', fontWeight: 600 }}>{t('v2 approved')}</div><div className="tiny muted">{t('By Layla, 3 Dec 2026')}</div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mkt-section">
        <div className="mkt-inner">
          <div className="section-head">
            <h2>{t('Pricing that starts at zero')}</h2>
            <p>{t('Start on Free, upgrade when the client list grows. Paid plans are paid by wallet transfer, confirmed by hand, usually within a few hours.')}</p>
          </div>
          <div className="price-grid">
            {PLANS.map((p) => (
              <div className={`price ${p.id === 'pro' ? 'featured' : ''}`} key={p.id}>
                {p.id === 'pro' && <span className="tag">{t('Most popular')}</span>}
                <h3>{t(p.name)}</h3>
                <div className="amt">{p.price === 0 ? t('Free') : <>{EGP[p.id]} <span>EGP {t('/month')}</span></>}</div>
                <ul>{p.features.map((f) => <li key={f}><Check size={14} />{t(f)}</li>)}</ul>
                <Link className={`btn ${p.id === 'pro' ? '' : 'secondary'} block`} to="/register">{t('Start with {plan}', { plan: t(p.name) })}</Link>
              </div>
            ))}
          </div>
          <p className="tiny muted" style={{ marginTop: 16 }}>
            {t('Prices are in Egyptian pounds. Payment is a wallet transfer confirmed by hand, and cancelling is free — the plan drops to Free at the end of the period you paid for.')}{' '}
            <Link to="/legal/refund">{t('Refund & cancellation policy')}</Link>
          </p>
        </div>
      </section>

      <section className="mkt-section">
        <div className="mkt-inner" style={{ maxWidth: 760 }}>
          <div className="section-head">
            <h2>{t('Questions people ask before signing up')}</h2>
          </div>
          {[
            ['Do my clients need an account?', 'No. Each client gets a private link. They open it and see only their own project — files, feedback and the approve button.'],
            ['Can I still use WeTransfer or Drive?', 'You can, but you lose the version history and the approval record. ClientFlow keeps both attached to the project.'],
            ['What happens when a project is approved?', 'The approval is stored against that exact file version with the client name and the time. The project status moves to Approved.'],
            ['Is my data isolated from other workspaces?', 'Yes. Every record carries a workspace and row level security policies restrict access to it.'],
          ].map(([q, a]) => (
            <details className="faq-item" key={q}>
              <summary>{t(q)}<span className="muted">+</span></summary>
              <p>{t(a)}</p>
            </details>
          ))}
          <div style={{ marginTop: 20 }}><Link className="btn secondary" to="/faq">{t('All questions')} <ArrowRight size={15} className="flip-rtl" /></Link></div>
        </div>
      </section>

      <section className="mkt-section alt">
        <div className="mkt-inner center" style={{ maxWidth: 640 }}>
          <h2>{t('Your next client deserves a link, not a folder')}</h2>
          <p className="muted" style={{ marginTop: 10 }}>{t('Create the workspace in under a minute. Free plan, no card.')}</p>
          <div className="hero-actions" style={{ justifyContent: 'center' }}>
            <Link className="btn lg" to="/register">{t('Create my workspace')} <ArrowRight size={16} className="flip-rtl" /></Link>
          </div>
        </div>
      </section>
    </MarketingLayout>
  )
}

export function Features() {
  return (
    <MarketingLayout>
      <section className="mkt-section">
        <div className="mkt-inner">
          <div className="section-head">
            <h1 style={{ fontSize: '2.2rem' }}>{t('Features')}</h1>
            <p>{t('Everything that ships in the application today, and what is still waiting on external configuration.')}</p>
          </div>
          <div className="grid-3">
            {FEATURES.map((f) => (
              <div className="feature" key={f.title}>
                <div className="ico">{f.icon}</div>
                <h3>{t(f.title)}</h3>
                <p>{t(f.body)}</p>
              </div>
            ))}
          </div>
          <div className="card card-pad" style={{ marginTop: 26 }}>
            <h3>{t('Before you pay, three straight answers')}</h3>
            <div className="stack" style={{ marginTop: 10 }}>
              <div className="banner info"><Wallet size={16} /><div><b>{t('Payment is a wallet transfer')}</b> {t('— you send the amount to the wallet number on your billing page, submit the transfer reference, and the plan moves when it is confirmed by hand, usually within a few hours. No card is stored and nothing is charged automatically.')}</div></div>
              <div className="banner info"><Bell size={16} /><div><b>{t('Notifications live inside the app')}</b> {t('— new feedback, approvals and status changes appear in the app and on the dashboard. No email is sent yet.')}</div></div>
              <div className="banner ok"><Globe2 size={16} /><div><b>{t('Arabic and English')}</b> {t('— the whole interface is translated, right to left in Arabic, and the switch sits in the header of every page.')}</div></div>
            </div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  )
}

export function Pricing() {
  return (
    <MarketingLayout>
      <section className="mkt-section">
        <div className="mkt-inner">
          <div className="section-head">
            <h1 style={{ fontSize: '2.2rem' }}>{t('Pricing')}</h1>
            <p>{t('Start on Free. Paid plans are paid by wallet transfer and confirmed by hand, usually within a few hours.')}</p>
          </div>
          <div className="price-grid">
            {PLANS.map((p) => (
              <div className={`price ${p.id === 'pro' ? 'featured' : ''}`} key={p.id}>
                {p.id === 'pro' && <span className="tag">{t('Most popular')}</span>}
                <h3>{t(p.name)}</h3>
                <div className="amt">{p.price === 0 ? t('Free') : <>{EGP[p.id]} <span>EGP {t('/month')}</span></>}</div>
                <ul>{p.features.map((f) => <li key={f}><Check size={14} />{t(f)}</li>)}</ul>
                <Link className={`btn ${p.id === 'pro' ? '' : 'secondary'} block`} to="/register">{t('Start with {plan}', { plan: t(p.name) })}</Link>
              </div>
            ))}
          </div>
          <div className="banner info" style={{ marginTop: 24 }}>
            <Lock size={16} />
            <div><b>{t('No card, and no automatic charge.')}</b> {t('You send the amount to the wallet number, submit the transfer reference, and the plan moves as soon as it is confirmed by hand. Cancelling is free: the plan drops to Free at the end of the period you paid for.')}</div>
          </div>
        </div>
      </section>
    </MarketingLayout>
  )
}

const FAQS: [string, string][] = [
  ['Do clients need an account?', 'No. Each project has a unique invitation link. The client opens it and sees only their own project, files, feedback thread and approve button.'],
  ['What stops one client seeing another client’s work?', 'Every project belongs to one workspace and one client, and the portal only resolves the project tied to that invitation token. In the database, row level security policies enforce the same rule.'],
  ['Can clients approve a version and then change their mind?', 'An approval is recorded against a specific file version with the name and time. If they want changes afterwards, a new version is uploaded and approved separately, so the history stays honest.'],
  ['How are revisions tracked?', 'Feedback is a thread on the project, optionally pinned to a timestamp in the video. Marking it resolved keeps the open list short.'],
  ['What file types and sizes are supported?', 'Video, image, PDF, audio and zip. Uploads are validated by type and size; the demo caps a single file at 50 MB and the workspace at its plan storage limit.'],
  ['Is there a free plan?', 'Yes — 3 clients and 3 active projects with the full feedback and approval workflow.'],
  ['How does billing work?', 'Pay by wallet transfer: send the amount to the number shown on your billing page, submit the transfer reference, and the plan moves when it is confirmed by hand. Cancelling is free, and the first payment can be refunded within 7 days.'],
  ['What about Arabic?', 'The interface is fully translated into Arabic with right-to-left layout. Switch languages from the header of any page.'],
]

export function FAQ() {
  return (
    <MarketingLayout>
      <section className="mkt-section">
        <div className="mkt-inner" style={{ maxWidth: 800 }}>
          <div className="section-head"><h1 style={{ fontSize: '2.2rem' }}>{t('FAQ')}</h1></div>
          {FAQS.map(([q, a]) => (
            <details className="faq-item" key={q}>
              <summary>{t(q)}<span className="muted">+</span></summary>
              <p>{t(a)}</p>
            </details>
          ))}
        </div>
      </section>
    </MarketingLayout>
  )
}

export function Legal({ kind }: { kind: 'terms' | 'privacy' }) {
  const isTerms = kind === 'terms'
  return (
    <MarketingLayout>
      <section className="mkt-section">
        <div className="mkt-inner" style={{ maxWidth: 760 }}>
          <span className="badge danger">{t('Placeholder — requires legal review')}</span>
          <h1 style={{ fontSize: '2rem', margin: '14px 0 6px' }}>{isTerms ? t('Terms of Service') : t('Privacy Policy')}</h1>
          <p className="muted small">{t('Draft for the MVP. Not legal advice and not reviewed by a lawyer. Replace before taking paying customers.')}</p>
          <div className="card card-pad" style={{ marginTop: 18 }}>
            {isTerms ? (
              <div className="stack" style={{ gap: 14 }}>
                <div><h4>{t('1. The service')}</h4><p className="small muted">{t('ClientFlow provides a client portal for project delivery, feedback and approvals. You are responsible for the content you upload and for having the rights to share it.')}</p></div>
                <div><h4>{t('2. Accounts')}</h4><p className="small muted">{t('You must provide accurate details and keep your password safe. You are responsible for activity under your account.')}</p></div>
                <div><h4>{t('3. Plans and payment')}</h4><p className="small muted">{t('Plan limits are enforced in the application. Payment is by manual wallet transfer: a plan changes only after an admin confirms your transfer. No card is charged automatically. See the refund and cancellation policy.')}</p></div>
                <div><h4>{t('4. Acceptable use')}</h4><p className="small muted">{t('No unlawful content, no attempts to access another workspace, no automated abuse of the service.')}</p></div>
                <div><h4>{t('5. Termination')}</h4><p className="small muted">{t('You may delete your projects at any time. We may suspend accounts that abuse the service.')}</p></div>
              </div>
            ) : (
              <div className="stack" style={{ gap: 14 }}>
                <div><h4>{t('What we store')}</h4><p className="small muted">{t('Account details (name, email), workspace and client records, project files you upload, feedback and approvals.')}</p></div>
                <div><h4>{t('Where it lives')}</h4><p className="small muted">{t('Data lives in a Supabase Postgres database with row level security, and files in object storage.')}</p></div>
                <div><h4>{t('Who can see it')}</h4><p className="small muted">{t('You, and the client you invite through a portal link — limited to their own project.')}</p></div>
                <div><h4>{t('Deletion')}</h4><p className="small muted">{t('Deleting a project removes its files, feedback and approvals. Deleting your account removes your workspace.')}</p></div>
                <div><h4>{t('Third parties')}</h4><p className="small muted">{t('Supabase for database, auth and storage; the hosting provider for the site. No advertising trackers are included.')}</p></div>
              </div>
            )}
          </div>
        </div>
      </section>
    </MarketingLayout>
  )
}

export function Refund() {
  const [cfg, setCfg] = useState<db.PaymentConfig | null>(null)
  useEffect(() => { db.paymentConfigAsync().then(setCfg).catch(() => setCfg(null)) }, [])
  const open = Boolean(cfg?.enabled && cfg?.wallet_number)
  return (
    <MarketingLayout>
      <section className="mkt-section">
        <div className="mkt-inner" style={{ maxWidth: 760 }}>
          <span className="badge danger">{t('Placeholder — requires legal review')}</span>
          <h1 style={{ fontSize: '2rem', margin: '14px 0 6px' }}>{t('Refund & cancellation policy')}</h1>
          <p className="muted small">{t('Draft for the MVP. Not legal advice and not reviewed by a lawyer. Replace before taking paying customers.')}</p>
          <div className="card card-pad" style={{ marginTop: 18 }}>
            <div className="stack" style={{ gap: 14 }}>
              <div><h4>{t('1. What you pay for')}</h4><p className="small muted">{t('Paid plans are billed in Egyptian pounds for the period you choose: one month or several months in advance. The plan limits and the price for each plan are shown on the pricing page and on the billing page before you pay.')}</p></div>
              <div><h4>{t('2. How a wallet payment works')}</h4><p className="small muted">{t('You send the amount to the wallet number shown on your billing page, then submit the transfer reference. We match the transfer by hand and switch your plan when it is confirmed, usually within a few hours and at most two working days. No card is stored and nothing is charged automatically.')}</p></div>
              <div><h4>{t('3. Cancelling')}</h4><p className="small muted">{t('You can cancel at any time and it costs nothing. The paid plan stays active until the end of the period you already paid for, then the workspace drops to the Free plan. Your data stays, and the Free plan limits apply.')}</p></div>
              <div><h4>{t('4. Refunds')}</h4><p className="small muted">{t('First payment: ask within 7 days of activation and you get a full refund, no questions asked. After 7 days there is no refund for the current month. If you paid for several months in advance, the remaining full months are refunded when you ask before they start.')}</p></div>
              <div><h4>{t('5. Wrong or duplicate transfers')}</h4><p className="small muted">{t('A transfer sent to a different number than the one shown on the billing page cannot be matched and cannot be recovered by us. If you send twice for the same period, the extra amount is refunded in full.')}</p></div>
              <div><h4>{t('6. How long a refund takes')}</h4><p className="small muted">{t('Refunds go back to the wallet number the money came from, normally within 14 days of approval.')}</p></div>
              <div>
                <h4>{t('7. How to ask')}</h4>
                <p className="small muted">
                  {open
                    ? t('Send your request to the same wallet number you paid ({number}) from the phone you used, and include the workspace email and the transfer reference.', { number: cfg?.wallet_number || '' })
                    : t('Payments are not open yet. This policy takes effect on the day wallet payments open, and the contact details will be shown here and on the billing page at that point.')}
                </p>
              </div>
            </div>
          </div>
          <p className="tiny muted" style={{ marginTop: 14 }}><Link to="/legal/terms">{t('Terms of Service')}</Link></p>
        </div>
      </section>
    </MarketingLayout>
  )
}
