import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle2, Clock, Download, ExternalLink, FileUp, Link2, MessageSquare, RefreshCw, ShieldCheck, Trash2, Upload, X,
} from 'lucide-react'
import * as db from '../../lib/api'
import { Badge, CopyButton, Empty, Field, Modal, Tabs, bytes, clock, fmtDate, fmtDateTime, timeAgo, useConfirm, useToast } from '../../components/ui'
import { STATUS_LABEL, type ProjectStatus } from '../../lib/types'
import { t } from '../../lib/i18n'
import { ProjectModal } from './pages'

export function ProjectDetail() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const [, force] = useState(0)
  const refresh = () => force((n) => n + 1)
  const project = db.getProject(id)
  const [tab, setTab] = useState('overview')
  const [editing, setEditing] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)

  if (!project) {
    return <Empty title={t('Project not found')} body={t('It may have been deleted.')} action={<Link className="btn" to="/app/projects">{t('Back to projects')}</Link>} />
  }
  const client = db.listClients(true).find((c) => c.id === project.client_id)
  const files = db.listFiles(project.id)
  const versions = db.listVersions(project.id)
  const feedback = db.listFeedback(project.id)
  const videoVersion = versions.filter((v) => String(v.mime || '').startsWith('video')).sort((a, b) => b.version - a.version)[0]
  const approvals = db.listApprovals(project.id)
  const invite = db.getInviteForProject(project.id)
  const portalUrl = `${window.location.origin}${window.location.pathname}#/portal/${invite.token}`

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/app/projects" className="row tiny muted" style={{ textDecoration: 'none', marginBottom: 6 }}><ArrowLeft size={13} className="flip-rtl" /> {t('Projects')}</Link>
          <div className="row" style={{ gap: 10 }}>
            <h1 style={{ fontSize: '1.35rem' }}>{project.title}</h1>
            <Badge tone={project.status}>{t(STATUS_LABEL[project.status])}</Badge>
          </div>
          <p>{client?.name}{client?.company ? ` · ${client.company}` : ''} · {t('due {date}', { date: fmtDate(project.due_date) })}</p>
        </div>
        <div className="row wrap">
          <select className="select" style={{ width: 150 }} value={project.status} onChange={(e) => { db.updateProject(project.id, { status: e.target.value as ProjectStatus }); toast.push(t('Status updated'), 'ok'); refresh() }}>
            {(['draft', 'active', 'review', 'approved', 'completed', 'archived'] as ProjectStatus[]).map((s) => <option key={s} value={s}>{t(STATUS_LABEL[s])}</option>)}
          </select>
          <button className="btn secondary" onClick={() => setEditing(true)}>{t('Edit')}</button>
          <button className="btn" onClick={() => setUploadOpen(true)}><Upload size={15} /> {t('Upload')}</button>
        </div>
      </div>

      <Tabs active={tab} onChange={setTab} tabs={[
        { id: 'overview', label: t('Overview') },
        { id: 'files', label: t('Files ({n})', { n: files.length }) },
        { id: 'feedback', label: t('Feedback ({n})', { n: feedback.filter((f) => !f.resolved).length }) },
        { id: 'approvals', label: t('Approvals ({n})', { n: approvals.length }) },
        { id: 'portal', label: t('Client portal') },
      ]} />

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 18 }} className="dash-grid">
          <div className="section-gap">
            <div className="card">
              <div className="card-head"><h3>{t('Brief')}</h3></div>
              <div className="card-body"><p className="small" style={{ whiteSpace: 'pre-wrap' }}>{project.description || t('No brief written yet.')}</p></div>
            </div>
            <div className="card">
              <div className="card-head"><h3>{t('Activity')}</h3></div>
              <div className="card-body">
                <div className="timeline">
                  {db.activityFor(project.id).map((a) => (
                    <div className="tl-item" key={a.id}>
                      <span className="tl-dot"><Clock size={11} /></span>
                      <div className="tl-body"><b>{t(a.action)}</b>{a.detail ? <span className="muted"> — {a.detail}</span> : null}<div className="tl-time">{a.actor} · {timeAgo(a.created_at)}</div></div>
                    </div>
                  ))}
                  {db.activityFor(project.id).length === 0 && <p className="small muted">{t('No activity recorded yet.')}</p>}
                </div>
              </div>
            </div>
          </div>
          <div className="section-gap">
            <div className="card">
              <div className="card-head"><h3>{t('Details')}</h3></div>
              <div className="card-body">
                <dl className="kv">
                  <dt>{t('Client')}</dt><dd>{client?.name || '—'}</dd>
                  <dt>{t('Email')}</dt><dd className="small">{client?.email || '—'}</dd>
                  <dt>{t('Start')}</dt><dd>{fmtDate(project.start_date)}</dd>
                  <dt>{t('Due')}</dt><dd>{fmtDate(project.due_date)}</dd>
                  <dt>{t('Files')}</dt><dd>{files.length}</dd>
                  <dt>{t('Versions')}</dt><dd>{versions.length}</dd>
                  <dt>{t('Approved')}</dt><dd>{approvals.length ? `v${approvals[0].version}` : t('Not yet')}</dd>
                </dl>
              </div>
            </div>
            <div className="card">
              <div className="card-head"><h3>{t('Portal access')}</h3></div>
              <div className="card-body stack">
                <p className="small muted">{t('One private link for {name}. They see only this project.', { name: client?.name || '' })}</p>
                <div className="copy-row"><input className="input" readOnly value={portalUrl} dir="ltr" /><CopyButton value={portalUrl} /></div>
                <a className="btn secondary sm" href={portalUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} /> {t('Open as the client')}</a>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'files' && (
        <div className="card">
          <div className="card-head"><h3>{t('Files & versions')}</h3><button className="btn sm" onClick={() => setUploadOpen(true)}><FileUp size={14} /> {t('Upload version')}</button></div>
          <div className="card-body tight">
            {files.length === 0 ? (
              <Empty icon={<FileUp size={20} />} title={t('No files yet')} body={t('Upload the first cut. Every later upload becomes a new version, so the client\'s approval always points at an exact file.')} action={<button className="btn" onClick={() => setUploadOpen(true)}><Upload size={15} /> {t('Upload a file')}</button>} />
            ) : files.map((f) => {
              const fvs = db.versionsOfFile(f.id)
              return (
                <div key={f.id} style={{ borderBottom: '1px solid var(--line-2)' }}>
                  <div className="file-row" style={{ borderBottom: 'none' }}>
                    <span className="file-ico">{f.name.split('.').pop()?.slice(0, 3).toUpperCase()}</span>
                    <div className="grow">
                      <div style={{ fontWeight: 600 }}>{f.name}</div>
                      <div className="tiny muted">{t('{n} versions · latest v{v} · {size}', { n: fvs.length, v: f.current_version, size: bytes(fvs[0]?.size || 0) })}</div>
                    </div>
                    <button className="btn secondary sm" onClick={() => setUploadOpen(true)}><RefreshCw size={13} /> {t('New version')}</button>
                  </div>
                  {fvs.map((v) => (
                    <div key={v.id} className="row" style={{ padding: '8px 16px', paddingInlineStart: 60, fontSize: '.85rem', gap: 10 }}>
                      <span className="badge">v{v.version}</span>
                      <span className="muted small grow truncate">{v.note || t('No note')} · {v.uploaded_by} · {fmtDateTime(v.created_at)}</span>
                      <button className="btn ghost sm" onClick={async () => {
                        const blob = await db.downloadVersion(v)
                        if (!blob) { toast.push(t('This version has no stored file in this browser.'), 'error'); return }
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a'); a.href = url; a.download = `${f.name}-v${v.version}`; a.click()
                        setTimeout(() => URL.revokeObjectURL(url), 4000)
                      }}><Download size={13} /> {t('Download')}</button>
                      <button className="icon-btn" title={t('Delete version')} onClick={() => confirm.confirm(t('Delete this version?'), t('v{n} of {file} will be removed.', { n: v.version, file: f.name }), () => { db.deleteVersion(v); toast.push(t('Version deleted'), 'ok'); refresh() })}><Trash2 size={13} /></button>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'feedback' && <FeedbackTab projectId={project.id} videoVersionId={videoVersion?.id} onChange={refresh} />}

      {tab === 'approvals' && (
        <div className="card">
          <div className="card-head"><h3>{t('Approval record')}</h3><span className="tiny muted">{t('Locked once given')}</span></div>
          <div className="card-body tight">
            {approvals.length === 0 ? (
              <Empty icon={<ShieldCheck size={20} />} title={t('Nothing approved yet')} body={t('When the client approves a version in the portal, it is recorded here with their name and the exact time.')} />
            ) : approvals.map((a) => (
              <div className="file-row" key={a.id}>
                <span className="file-ico" style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}><CheckCircle2 size={15} /></span>
                <div className="grow">
                  <div style={{ fontWeight: 600 }}>{a.file_name} <span className="badge approved">{t('v{n} approved', { n: a.version })}</span></div>
                  <div className="tiny muted">{t('Approved by {name} · {date}', { name: a.approved_by_name, date: fmtDateTime(a.created_at) })}{a.note ? ` · “${a.note}”` : ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'portal' && (
        <div className="section-gap">
          <div className="card">
            <div className="card-head"><h3>{t('Client portal link')}</h3><Badge tone="active">{t('{n} visits', { n: invite.visits })}</Badge></div>
            <div className="card-body stack">
              <p className="small muted">{t('Send this to {name}. Anyone with the link can open this one project only. Revoking it stops the link immediately.', { name: client?.name || '' })}</p>
              <div className="copy-row"><input className="input" readOnly value={portalUrl} dir="ltr" /><CopyButton value={portalUrl} label="Copy link" /></div>
              <div className="row wrap">
                <a className="btn secondary sm" href={portalUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} /> {t('Preview the portal')}</a>
                <button className="btn danger sm" onClick={() => confirm.confirm(t('Revoke this link?'), t('The current link stops working. A new one can be created afterwards.'), () => { db.revokeInvite(invite.id); toast.push(t('Link revoked'), 'ok'); refresh() })}><X size={14} /> {t('Revoke link')}</button>
              </div>
              <div className="banner info"><Link2 size={15} /><div>{t('Last opened: {date}. Created {date2}.', { date: invite.last_visit ? fmtDateTime(invite.last_visit) : t('Not yet'), date2: fmtDate(invite.created_at) })}</div></div>
            </div>
          </div>
        </div>
      )}

      {uploadOpen && <UploadModal projectId={project.id} files={files.map((f) => ({ id: f.id, name: f.name }))} onClose={() => setUploadOpen(false)} onDone={() => { setUploadOpen(false); refresh() }} />}
      {editing && <ProjectModal project={project} clients={db.listClients(true)} onClose={() => setEditing(false)} onSave={(d) => { db.updateProject(project.id, d); setEditing(false); toast.push(t('Project saved'), 'ok'); refresh() }} />}
      {confirm.node}
    </>
  )
}

function UploadModal({ projectId, files, onClose, onDone }: { projectId: string; files: { id: string; name: string }[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [existing, setExisting] = useState('')
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const [progress, setProgress] = useState(0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const submit = async () => {
    if (!file) { setErr(t('Choose a file first.')); return }
    setBusy(true); setErr('')
    try {
      await db.uploadVersion({ projectId, fileId: existing || undefined, fileName: existing ? (files.find((f) => f.id === existing)?.name || file.name) : (name || file.name), file, note, onProgress: setProgress })
      toast.push(t('Uploaded'), 'ok')
      onDone()
    } catch (e) { setErr((e as Error).message); setBusy(false); setProgress(0) }
  }

  return (
    <Modal title={t('Upload a file')} onClose={onClose}
      footer={<><button className="btn secondary" onClick={onClose}>{t('Cancel')}</button><button className="btn" onClick={submit} disabled={busy || !file}>{busy ? t('Uploading…') : t('Upload')}</button></>}>
      <Field label={t('Upload to')}>
        <select className="select" value={existing} onChange={(e) => setExisting(e.target.value)}>
          <option value="">{t('New file')}</option>
          {files.map((f) => <option key={f.id} value={f.id}>{t('{name} (new version)', { name: f.name })}</option>)}
        </select>
      </Field>
      {!existing && <Field label={t('File name')} hint={t('Defaults to the uploaded file name.')}><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="launch-film.mp4" dir="ltr" /></Field>}
      <div className={`upload-zone`} onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') inputRef.current?.click() }}>
        <input ref={inputRef} type="file" hidden onChange={(e) => { setFile(e.target.files?.[0] || null); setErr('') }} accept="video/*,image/*,application/pdf,application/zip,audio/*" />
        <Upload size={20} style={{ margin: '0 auto 8px', color: 'var(--accent)' }} />
        <div style={{ fontWeight: 600, fontSize: '.9rem' }}>{file ? file.name : t('Click to choose a file')}</div>
        <div className="tiny muted">{file ? bytes(file.size) : t('Video, image, PDF, audio or zip — up to 50 MB')}</div>
      </div>
      {busy && <div className="progress"><span style={{ width: `${progress}%` }} /></div>}
      <Field label={t('Version note')}><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('What changed in this cut?')} /></Field>
      {err && <div className="banner danger small">{err}</div>}
    </Modal>
  )
}

export function FeedbackTab({ projectId, videoVersionId, onChange, portalMode = false, authorName = '' }: { projectId: string; videoVersionId?: string; onChange?: () => void; portalMode?: boolean; authorName?: string }) {
  const toast = useToast()
  const [body, setBody] = useState('')
  const [ts, setTs] = useState<number | null>(null)
  const [filter, setFilter] = useState<'open' | 'all'>('open')
  const feedback = db.listFeedback(projectId).filter((f) => filter === 'all' || !f.resolved)
  const versions = db.listVersions(projectId)

  const submit = () => {
    try {
      db.addFeedback({ projectId, fileVersionId: versions[0]?.id || null, authorName: authorName || 'Owner', authorType: portalMode ? 'client' : 'owner', body, timestampSeconds: ts })
      setBody(''); setTs(null); toast.push(t('Comment added'), 'ok'); onChange?.()
    } catch (e) { toast.push((e as Error).message, 'error') }
  }

  return (
    <div className="section-gap">
      <div className="card">
        <div className="card-head"><h3>{portalMode ? t('Your feedback') : t('Feedback thread')}</h3>
          <div className="row">
            <button className={`btn sm ${filter === 'open' ? '' : 'secondary'}`} onClick={() => setFilter('open')}>{t('Open')}</button>
            <button className={`btn sm ${filter === 'all' ? '' : 'secondary'}`} onClick={() => setFilter('all')}>{t('All')}</button>
          </div>
        </div>
        <div className="card-body stack">
          {ts !== null && <div className="banner info"><Clock size={15} /><div>{t('Comment will be pinned at')} <span className="ts-chip">{clock(ts)}</span>. <button className="btn ghost sm" onClick={() => setTs(null)}>{t('Remove')}</button></div></div>}
          <textarea className="textarea" placeholder={t('Write a comment… use the video below to pin it to a moment.')} value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="row-between">
            <span className="tiny muted">{portalMode ? t('Your comment is visible to the studio.') : t('Client comments appear here too.')}</span>
            <button className="btn sm" onClick={submit} disabled={!body.trim()}><MessageSquare size={14} /> {portalMode ? t('Send feedback') : t('Add comment')}</button>
          </div>
        </div>
      </div>

      {videoVersionId && <VideoWithTimestamp versionId={videoVersionId} onStamp={setTs} />}

      <div className="card">
        <div className="card-body stack">
          {feedback.length === 0 ? <Empty icon={<MessageSquare size={20} />} title={t('No comments')} body={filter === 'open' ? t('Everything is resolved.') : t('Nothing has been written yet.')} /> : feedback.map((f) => (
            <div className="comment" key={f.id}>
              <div className="meta">
                <span className="avatar" style={{ width: 22, height: 22, fontSize: '.7rem' }}>{f.author_name.slice(0, 1).toUpperCase()}</span>
                <b style={{ color: 'var(--ink)' }}>{f.author_name}</b>
                <span className="badge">{f.author_type === 'client' ? t('Client') : t('Studio')}</span>
                {f.timestamp_seconds !== null && <span className="ts-chip"><Clock size={11} />{clock(f.timestamp_seconds)}</span>}
                <span className="grow" />
                <span>{timeAgo(f.created_at)}</span>
                {!portalMode && <button className="btn ghost sm" onClick={() => { db.resolveFeedback(f.id); onChange?.() }}>{f.resolved ? t('Reopen') : t('Resolve')}</button>}
                {portalMode && f.resolved && <span className="badge approved">{t('Resolved')}</span>}
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{f.body}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function VideoWithTimestamp({ versionId, onStamp }: { versionId: string; onStamp: (n: number) => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [at, setAt] = useState(0)
  const ref = useRef<HTMLVideoElement>(null)
  const load = async () => {
    const version = db.readDb().versions.find((x) => x.id === versionId)
    if (!version) return
    const blob = await db.downloadVersion(version)
    if (blob) setUrl(URL.createObjectURL(blob))
  }
  return (
    <div className="card">
      <div className="card-head"><h3>{t('Latest video')}</h3><button className="btn secondary sm" onClick={load}>{t('Load preview')}</button></div>
      <div className="card-body stack">
        {url ? (
          <>
            <div className="video-box"><video ref={ref} src={url} controls onTimeUpdate={() => setAt(Math.floor(ref.current?.currentTime || 0))} /></div>
            <div className="row-between">
              <span className="tiny muted">{t('Pause where the change is needed, then pin it.')}</span>
              <button className="btn sm" onClick={() => onStamp(Math.floor(ref.current?.currentTime || 0))}><Clock size={14} /> {t('Pin at {time}', { time: clock(at) })}</button>
            </div>
          </>
        ) : <p className="small muted">{t('Load the latest version to pin comments to a timestamp.')}</p>}
      </div>
    </div>
  )
}
