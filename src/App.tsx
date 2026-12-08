import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { LangProvider, useLang } from './lib/i18n'
import { ToastProvider } from './components/ui'
import { AppShell } from './components/AppShell'
import { FAQ, Features, Landing, Legal, Pricing, Refund } from './pages/marketing'
import { Login, Register, Reset } from './pages/auth'
import { Analytics, Clients, Dashboard, Projects } from './pages/app/pages'
import { ProjectDetail } from './pages/app/project'
import { Admin, Billing, Notifications, Settings } from './pages/app/account'
import { Portal } from './pages/portal'

function Protected({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div style={{ padding: 60 }} className="center"><span className="spinner dark" /></div>
  if (!profile) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  return <>{children}</>
}

function PublicOnly({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (profile) return <Navigate to="/app" replace />
  return <>{children}</>
}

function Router() {
  const { lang } = useLang()
  return (
    <HashRouter key={lang}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/features" element={<Features />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/legal/terms" element={<Legal kind="terms" />} />
        <Route path="/legal/privacy" element={<Legal kind="privacy" />} />
        <Route path="/legal/refund" element={<Refund />} />
        <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
        <Route path="/register" element={<PublicOnly><Register /></PublicOnly>} />
        <Route path="/reset" element={<Reset />} />
        <Route path="/portal/:token" element={<Portal />} />
        <Route path="/app" element={<Protected><AppShell /></Protected>}>
          <Route index element={<Dashboard />} />
          <Route path="clients" element={<Clients />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:id" element={<ProjectDetail />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="billing" element={<Billing />} />
          <Route path="settings" element={<Settings />} />
          <Route path="admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}

export default function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <ToastProvider>
          <Router />
        </ToastProvider>
      </AuthProvider>
    </LangProvider>
  )
}
