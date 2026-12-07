import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Check, Copy, X } from 'lucide-react'
import { locale, t } from '../lib/i18n'

type Toast = { id: number; msg: string; tone: 'ok' | 'error' | 'info' }
const ToastCtx = createContext<{ push: (msg: string, tone?: Toast['tone']) => void }>({ push: () => {} })
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((msg: string, tone: Toast['tone'] = 'info') => {
    const id = Date.now() + Math.random()
    setItems((prev) => [...prev, { id, msg, tone }])
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 4200)
  }, [])
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className={`toast ${item.tone === 'error' ? 'error' : item.tone === 'ok' ? 'ok' : ''}`}>
            {item.tone === 'error' ? <AlertTriangle size={16} /> : <Check size={16} />}
            <span>{item.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

export function Badge({ children, tone = '' }: { children: React.ReactNode; tone?: string }) {
  return <span className={`badge dot ${tone}`}>{children}</span>
}

export function Empty({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      {icon && <div className="ico">{icon}</div>}
      <h4>{title}</h4>
      {body && <p className="small" style={{ maxWidth: '46ch' }}>{body}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  )
}

export function Spinner({ dark }: { dark?: boolean }) {
  return <span className={`spinner ${dark ? 'dark' : ''}`} />
}

export function Modal({ title, onClose, children, footer, wide }: {
  title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label={t('Close dialog')}><X size={16} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      {children}
      {error ? <span className="error-text">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </label>
  )
}

export function CopyButton({ value, label }: { value: string; label?: string }) {
  const [done, setDone] = useState(false)
  const toast = useToast()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setDone(true); toast.push(t('Copied to clipboard'), 'ok')
      setTimeout(() => setDone(false), 1800)
    } catch {
      toast.push(t('Copy failed. Select the text and copy it manually.'), 'error')
    }
  }
  return (
    <button type="button" className="btn secondary sm" onClick={copy}>
      {done ? <Check size={14} /> : <Copy size={14} />}{done ? t('Copied') : (label ? t(label) : t('Copy'))}
    </button>
  )
}

export function Stat({ label, value, detail, alert, icon }: { label: string; value: React.ReactNode; detail?: string; alert?: boolean; icon?: React.ReactNode }) {
  return (
    <div className={`stat ${alert ? 'alert' : ''}`}>
      <div className="k">{icon}{label}</div>
      <div className="v">{value}</div>
      {detail && <div className="d">{detail}</div>}
    </div>
  )
}

export function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <button key={tab.id} role="tab" aria-selected={active === tab.id} className={`tab ${active === tab.id ? 'active' : ''}`} onClick={() => onChange(tab.id)}>
          {tab.label}
        </button>
      ))}
    </div>
  )
}

export function useConfirm() {
  const [state, setState] = useState<{ title: string; body: string; onConfirm: () => void } | null>(null)
  const node = state ? (
    <Modal title={state.title} onClose={() => setState(null)}
      footer={<>
        <button className="btn secondary" onClick={() => setState(null)}>{t('Cancel')}</button>
        <button className="btn danger" onClick={() => { state.onConfirm(); setState(null) }}>{t('Confirm')}</button>
      </>}>
      <p className="small">{state.body}</p>
    </Modal>
  ) : null
  return useMemo(() => ({ confirm: (title: string, body: string, onConfirm: () => void) => setState({ title, body, onConfirm }), node }), [node])
}

export function fmtDate(iso?: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(locale(), { day: '2-digit', month: 'short', year: 'numeric' })
}

export function fmtDateTime(iso?: string | null) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.round(diff / 60000)
  if (mins < 1) return t('just now')
  if (mins < 60) return t('{n}m ago', { n: mins })
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return t('{n}h ago', { n: hrs })
  const days = Math.round(hrs / 24)
  if (days < 30) return t('{n}d ago', { n: days })
  return fmtDate(iso)
}

export function bytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

export function clock(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
