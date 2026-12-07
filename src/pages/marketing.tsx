import { Link } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, Bell, Check, Clock, FileStack, FolderKanban, Globe2, LayoutDashboard,
  Link2, Lock, MessageSquare, ShieldCheck, Sparkles, Users, Wallet,
} from 'lucide-react'
import { PLANS } from '../lib/types'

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
        <nav className="mkt-links" aria-label="Main">
          <Link to="/features">Features</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/faq">FAQ</Link>
          <a href="#how">How it works</a>
        </nav>
        <div className="mkt-cta">
          <Link className="btn ghost" to="/login">Sign in</Link>
          <Link className="btn" to="/register">Start free <ArrowRight size={15} /></Link>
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
          <p className="small" style={{ marginTop: 8, maxWidth: '36ch' }}>Client collaboration, delivery, feedback and approvals for creative freelancers and small agencies.</p>
        </div>
        <div className="footer-links">
          <Link to="/features">Features</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/legal/terms">Terms</Link>
          <Link to="/legal/privacy">Privacy</Link>
        </div>
      </div>
      <div className="mkt-footer-inner" style={{ marginTop: 18 }}>
        <span className="tiny">© {new Date().getFullYear()} ClientFlow. Built as a production-oriented MVP.</span>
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

export function Landing() {
  return (
    <MarketingLayout>
      <section className="hero">
        <div className="hero-inner">
          <div>
            <span className="eyebrow"><Sparkles size={14} /> For video editors, designers and social managers</span>
            <h1>Deliver the work. Collect the feedback. Get the approval.</h1>
            <p className="lead">ClientFlow gives every client one clean portal link for their project — files, versions, timestamped comments and a final approval that is recorded, so the "which version did you approve?" message never happens again.</p>
            <div className="hero-actions">
              <Link className="btn lg" to="/register">Start free — no card <ArrowRight size={16} /></Link>
              <Link className="btn secondary lg" to="/login">Sign in</Link>
            </div>
            <p className="hero-note">Free plan: 3 clients, 3 active projects, unlimited feedback. Paid plans from $9/month.</p>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hv-bar"><span className="hv-dot" /><span className="hv-dot" /><span className="hv-dot" /><span className="tiny muted" style={{ marginLeft: 8 }}>northwind.clientflow.app</span></div>
            <div className="hv-body">
              <div className="row-between">
                <strong style={{ fontSize: '.95rem' }}>Northwind launch film</strong>
                <span className="badge review">In review</span>
              </div>
              <div>
                <div className="tiny muted">Progress</div>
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
                    <div className="tiny muted">{meta}</div>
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
            <h2>Three steps from brief to sign-off</h2>
            <p>No client training, no shared drives, no screenshots of timelines.</p>
          </div>
          <div className="grid-3">
            {[
              { n: '01', t: 'Create the project', b: 'Pick a client, add the brief, set the due date. The project appears on your dashboard with its status.' },
              { n: '02', t: 'Send the portal link', b: 'One unique link per client. They open it, see only their project, and can comment on the exact second of the video.' },
              { n: '03', t: 'Get the approval', b: 'They approve a specific version. ClientFlow stores who approved it and when, and moves the project to Approved.' },
            ].map((s) => (
              <div className="feature" key={s.n}>
                <div className="k mono tiny" style={{ color: 'var(--accent)', fontWeight: 700 }}>{s.n}</div>
                <h3 style={{ marginTop: 6 }}>{s.t}</h3>
                <p>{s.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mkt-section">
        <div className="mkt-inner">
          <div className="section-head">
            <h2>Everything a delivery workflow needs</h2>
            <p>Built as a real application with a database, not a landing page with pretty buttons.</p>
          </div>
          <div className="grid-3">
            {FEATURES.slice(0, 6).map((f) => (
              <div className="feature" key={f.title}>
                <div className="ico">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 22 }}>
            <Link className="btn secondary" to="/features">See all features <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      <section className="mkt-section alt">
        <div className="mkt-inner">
          <div className="section-head">
            <h2>Pricing that starts at zero</h2>
            <p>Start on Free, upgrade when the client list grows. Prices are placeholders for testing, not market-validated.</p>
          </div>
          <div className="price-grid">
            {PLANS.map((p) => (
              <div className={`price ${p.id === 'pro' ? 'featured' : ''}`} key={p.id}>
                {p.id === 'pro' && <span className="tag">Most popular</span>}
                <h3>{p.name}</h3>
                <div className="amt">${p.price}<span> /month</span></div>
                <ul>{p.features.map((f) => <li key={f}><Check size={14} />{f}</li>)}</ul>
                <Link className={`btn ${p.id === 'pro' ? '' : 'secondary'} block`} to="/register">Start with {p.name}</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mkt-section">
        <div className="mkt-inner" style={{ maxWidth: 760 }}>
          <div className="section-head">
            <h2>Questions people ask before signing up</h2>
          </div>
          {[
            ['Do my clients need an account?', 'No. Each client gets a private link. They open it and see only their own project — files, feedback and the approve button.'],
            ['Can I still use WeTransfer or Drive?', 'You can, but you lose the version history and the approval record. ClientFlow keeps both attached to the project.'],
            ['What happens when a project is approved?', 'The approval is stored against that exact file version with the client name and the time. The project status moves to Approved.'],
            ['Is my data isolated from other workspaces?', 'Yes. Every record carries a workspace and row level security policies restrict access to it.'],
          ].map(([q, a]) => (
            <details className="faq-item" key={q}>
              <summary>{q}<span className="muted">+</span></summary>
              <p>{a}</p>
            </details>
          ))}
          <div style={{ marginTop: 20 }}><Link className="btn secondary" to="/faq">All questions <ArrowRight size={15} /></Link></div>
        </div>
      </section>

      <section className="mkt-section alt">
        <div className="mkt-inner center" style={{ maxWidth: 640 }}>
          <h2>Your next client deserves a link, not a folder</h2>
          <p className="muted" style={{ marginTop: 10 }}>Create the workspace in under a minute. Free plan, no card.</p>
          <div className="hero-actions" style={{ justifyContent: 'center' }}>
            <Link className="btn lg" to="/register">Create my workspace <ArrowRight size={16} /></Link>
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
            <h1 style={{ fontSize: '2.2rem' }}>Features</h1>
            <p>Everything that ships in the application today, and what is still waiting on external configuration.</p>
          </div>
          <div className="grid-3">
            {FEATURES.map((f) => (
              <div className="feature" key={f.title}>
                <div className="ico">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </div>
            ))}
          </div>
          <div className="card card-pad" style={{ marginTop: 26 }}>
            <h3>What is not live yet</h3>
            <div className="stack" style={{ marginTop: 10 }}>
              <div className="banner warn"><Wallet size={16} /><div><b>Paid subscriptions</b> — the billing architecture, plans, limits and usage tracking are built. No payment provider is connected, so nothing is ever charged and no plan upgrades itself.</div></div>
              <div className="banner info"><Bell size={16} /><div><b>Email notifications</b> — in-app notifications work. Outbound email is prepared but not sending until an SMTP provider is configured.</div></div>
              <div className="banner info"><Globe2 size={16} /><div><b>Arabic RTL</b> — the layout is prepared for right-to-left, but the translation layer is not written yet. English first.</div></div>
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
            <h1 style={{ fontSize: '2.2rem' }}>Pricing</h1>
            <p>Plans, limits and usage tracking are real inside the app. Checkout stays disabled until a payment provider is connected.</p>
          </div>
          <div className="price-grid">
            {PLANS.map((p) => (
              <div className={`price ${p.id === 'pro' ? 'featured' : ''}`} key={p.id}>
                {p.id === 'pro' && <span className="tag">Most popular</span>}
                <h3>{p.name}</h3>
                <div className="amt">${p.price}<span> /month</span></div>
                <ul>{p.features.map((f) => <li key={f}><Check size={14} />{f}</li>)}</ul>
                <Link className={`btn ${p.id === 'pro' ? '' : 'secondary'} block`} to="/register">Start with {p.name}</Link>
              </div>
            ))}
          </div>
          <div className="banner warn" style={{ marginTop: 24 }}>
            <Lock size={16} />
            <div><b>No card required and no charge possible yet.</b> Plan changes inside the app are recorded as “pending payment” until Stripe, Paddle or Polar is connected and webhooks are verified. The prices above are proposals for testing.</div>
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
  ['How does billing work?', 'Plans, limits and usage tracking are built, but no payment provider is connected yet. Nothing is charged, and upgrades show as pending payment.'],
  ['What about Arabic?', 'The interface is English first. The architecture is prepared for right-to-left and additional languages; the Arabic translation is not written yet.'],
]

export function FAQ() {
  return (
    <MarketingLayout>
      <section className="mkt-section">
        <div className="mkt-inner" style={{ maxWidth: 800 }}>
          <div className="section-head"><h1 style={{ fontSize: '2.2rem' }}>FAQ</h1></div>
          {FAQS.map(([q, a]) => (
            <details className="faq-item" key={q}>
              <summary>{q}<span className="muted">+</span></summary>
              <p>{a}</p>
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
          <span className="badge danger">Placeholder — requires legal review</span>
          <h1 style={{ fontSize: '2rem', margin: '14px 0 6px' }}>{isTerms ? 'Terms of Service' : 'Privacy Policy'}</h1>
          <p className="muted small">Draft for the MVP. Not legal advice and not reviewed by a lawyer. Replace before taking paying customers.</p>
          <div className="card card-pad" style={{ marginTop: 18 }}>
            {isTerms ? (
              <div className="stack" style={{ gap: 14 }}>
                <div><h4>1. The service</h4><p className="small muted">ClientFlow provides a client portal for project delivery, feedback and approvals. You are responsible for the content you upload and for having the rights to share it.</p></div>
                <div><h4>2. Accounts</h4><p className="small muted">You must provide accurate details and keep your password safe. You are responsible for activity under your account.</p></div>
                <div><h4>3. Plans and payment</h4><p className="small muted">Plan limits are enforced in the application. No payment provider is connected in this version, so no charge can be made.</p></div>
                <div><h4>4. Acceptable use</h4><p className="small muted">No unlawful content, no attempts to access another workspace, no automated abuse of the service.</p></div>
                <div><h4>5. Termination</h4><p className="small muted">You may delete your projects at any time. We may suspend accounts that abuse the service.</p></div>
              </div>
            ) : (
              <div className="stack" style={{ gap: 14 }}>
                <div><h4>What we store</h4><p className="small muted">Account details (name, email), workspace and client records, project files you upload, feedback and approvals.</p></div>
                <div><h4>Where it lives</h4><p className="small muted">In the demo build, data stays in your own browser. In the hosted build it lives in a Supabase Postgres database with row level security, and files in object storage.</p></div>
                <div><h4>Who can see it</h4><p className="small muted">You, and the client you invite through a portal link — limited to their own project.</p></div>
                <div><h4>Deletion</h4><p className="small muted">Deleting a project removes its files, feedback and approvals. Deleting your account removes your workspace.</p></div>
                <div><h4>Third parties</h4><p className="small muted">Supabase for database, auth and storage; the hosting provider for the site. No advertising trackers are included.</p></div>
              </div>
            )}
          </div>
        </div>
      </section>
    </MarketingLayout>
  )
}
