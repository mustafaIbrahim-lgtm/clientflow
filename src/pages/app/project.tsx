import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle2, Clock, Download, ExternalLink, FileUp, Link2, MessageSquare, RefreshCw, ShieldCheck, Trash2, Upload, X,
} from 'lucide-react'
import * as db from '../../lib/local'
import { Badge, CopyButton, Empty, Field, Modal, Tabs, bytes, clock, fmtDate, fmtDateTime, timeAgo, useConfirm, useToast } from '../../components/ui'
import { STATUS_LABEL, type ProjectStatus } from '../../lib/types'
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
    return <Empty title="Project not found" body="It may have been deleted." action={<Link className="btn" to="/app/projects">Back to projects</Link>} />
  }
  const client = db.listClients(true).find((c) => c.id === project.client_id)
  const files = db.listFiles(project.id)
  const versions = db.listVersions(project.id)
  const feedback = db.listFeedback(project.id)
  const approvals = db.listApprovals(project.id)
  const invite = db.getInviteForProject(project.id)
  const portalUrl = `${window.location.origin}${window.location.pathname}#/portal/${invite.token}`

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/app/projects" className="row tiny muted" style={{ textDecoration: 'none', marginBottom: 6 }}><ArrowLeft size={13} /> Projects</Link>
          <div className="row" style={{ gap: 10 }}>
            <h1 style={{ fontSize: '1.35rem' }}>{project.title}</h1>
            <Badge tone={project.status}>{STATUS_LABEL[project.status]}</Badge>
          </div>
          <p>{client?.name}{client?.company ? ` · ${client.company}` : ''} · due {fmtDate(project.due_date)}</p>
        </div>
        <div className="row wrap">
          <select className="select" style={{ width: 150 }} value={project.status} onChange={(e) => { db.updateProject(project.id, { status: e.target.value as ProjectStatus }); toast.push('Status updated', 'ok'); refresh() }}>
            {(['draft', 'active', 'review', 'approved', 'completed', 'archived'] as ProjectStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <button className="btn secondary" onClick={() => setEditing(true)}>Edit</button>
          <button className="btn" onClick={() => setUploadOpen(true)}><Upload size={15} /> Upload</button>
        </div>
      </div>

      <Tabs active={tab} onChange={setTab} tabs={[
        { id: 'overview', label: 'Overview' },
        { id: 'files', label: `Files (${files.length})` },
        { id: 'feedback', label: `Feedback (${feedback.filter((f) => !f.resolved).length})` },
        { id: 'approvals', label: `Approvals (${approvals.length})` },
        { id: 'portal', label: 'Client portal' },
      ]} />

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 18 }} className="dash-grid">
          <div className="section-gap">
            <div className="card">
              <div className="card-head"><h3>Brief</h3></div>
              <div className="card-body"><p className="small" style={{ whiteSpace: 'pre-wrap' }}>{project.description || 'No brief written yet.'}</p></div>
            </div>
            <div className="card">
              <div className="card-head"><h3>Activity</h3></div>
              <div className="card-body">
                <div className="timeline">
                  {db.activityFor(project.id).map((a) => (
                    <div className="tl-item" key={a.id}>
                      <span className="tl-dot"><Clock size={11} /></span>
                      <div className="tl-body"><b>{a.action}</b>{a.detail ? <span className="muted"> — {a.detail}</span> : null}<div className="tl-time">{a.actor} · {timeAgo(a.created_at)}</div></div>
                    </div>
                  ))}
                  {db.activityFor(project.id).length === 0 && <p className="small muted">No activity recorded yet.</p>}
                </div>
              </div>
            </div>
          </div>
          <div className="section-gap">
            <div className="card">
              <div className="card-head"><h3>Details</h3></div>
              <div className="card-body">
                <dl className="kv">
                  <dt>Client</dt><dd>{client?.name || '—'}</dd>
                  <dt>Email</dt><dd className="small">{client?.email || '—'}</dd>
                  <dt>Start</dt><dd>{fmtDate(project.start_date)}</dd>
                  <dt>Due</dt><dd>{fmtDate(project.due_date)}</dd>
                  <dt>Files</dt><dd>{files.length}</dd>
                  <dt>Versions</dt><dd>{versions.length}</dd>
                  <dt>Approved</dt><dd>{approvals.length ? `v${approvals[0].version}` : 'Not yet'}</dd>
                </dl>
              </div>
            </div>
            <div className="card">
              <div className="card-head"><h3>Portal access</h3></div>
              <div className="card-body stack">
                <p className="small muted">One private link for {client?.name}. They see only this project.</p>
                <div className="copy-row"><input className="input" readOnly value={portalUrl} /><CopyButton value={portalUrl} /></div>
                <a className="btn secondary sm" href={portalUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open as the client</a>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'files' && (
        <div className="card">
          <div className="card-head"><h3>Files & versions</h3><button className="btn sm" onClick={() => setUploadOpen(true)}><FileUp size={14} /> Upload version</button></div>
          <div className="card-body tight">
            {files.length === 0 ? (
              <Empty icon={<FileUp size={20} />} title="No files yet" body="Upload the first cut. Every later upload becomes a new version, so the client's approval always points at an exact file." action={<button className="btn" onClick={() => setUploadOpen(true)}><Upload size={15} /> Upload a file</button>} />
            ) : files.map((f) => {
              const fvs = db.versionsOfFile(f.id)
              return (
                <div key={f.id} style={{ borderBottom: '1px solid var(--line-2)' }}>
                  <div className="file-row" style={{ borderBottom: 'none' }}>
                    <span className="file-ico">{f.name.split('.').pop()?.slice(0, 3).toUpperCase()}</span>
                    <div className="grow">
                      <div style={{ fontWeight: 600 }}>{f.name}</div>
                      <div className="tiny muted">{fvs.length} version{fvs.length === 1 ? '' : 's'} · latest v{f.current_version} · {bytes(fvs[0]?.size || 0)}</div>
                    </div>
                    <button className="btn secondary sm" onClick={() => setUploadOpen(true)}><RefreshCw size={13} /> New version</button>
                  </div>
                  {fvs.map((v) => (
                    <div key={v.id} className="row" style={{ padding: '8px 16px 8px 60px', fontSize: '.85rem', gap: 10 }}>
                      <span className="badge">v{v.version}</span>
                      <span className="muted small grow truncate">{v.note || 'No note'} · {v.uploaded_by} · {fmtDateTime(v.created_at)}</span>
                      <button className="btn ghost sm" onClick={async () => {
                        const blob = await db.downloadVersion(v)
                        if (!blob) { toast.push('This version has no stored file in this browser.', 'error'); return }
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a'); a.href = url; a.download = `${f.name}-v${v.version}`; a.click()
                        setTimeout(() => URL.revokeObjectURL(url), 4000)
                      }}><Download size={13} /> Download</button>
                      <button className="icon-btn" title="Delete version" onClick={() => confirm.confirm('Delete this version?', `v${v.version} of ${f.name} will be removed.`, () => { db.deleteVersion(v); toast.push('Version deleted', 'ok'); refresh() })}><Trash2 size={13} /></button>
                    </div>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'feedback' && <FeedbackTab projectId={project.id} onChange={refresh} />}

      {tab === 'approvals' && (
        <div className="card">
          <div className="card-head"><h3>Approval record</h3><span className="tiny muted">Locked once given</span></div>
          <div className="card-body tight">
            {approvals.length === 0 ? (
              <Empty icon={<ShieldCheck size={20} />} title="Nothing approved yet" body="When the client approves a version in the portal, it is recorded here with their name and the exact time." />
            ) : approvals.map((a) => (
              <div className="file-row" key={a.id}>
                <span className="file-ico" style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}><CheckCircle2 size={15} /></span>
                <div className="grow">
                  <div style={{ fontWeight: 600 }}>{a.file_name} <span className="badge approved">v{a.version} approved</span></div>
                  <div className="tiny muted">Approved by {a.approved_by_name} · {fmtDateTime(a.created_at)}{a.note ? ` · “${a.note}”` : ''}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'portal' && (
        <div className="section-gap">
          <div className="card">
            <div className="card-head"><h3>Client portal link</h3><Badge tone="active">{invite.visits} visits</Badge></div>
            <div className="card-body stack">
              <p className="small muted">Send this to {client?.name}. Anyone with the link can open this one project only. Revoking it stops the link immediately.</p>
              <div className="copy-row"><input className="input" readOnly value={portalUrl} /><CopyButton value={portalUrl} label="Copy link" /></div>
              <div className="row wrap">
                <a className="btn secondary sm" href={portalUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Preview the portal</a>
                <button className="btn danger sm" onClick={() => confirm.confirm('Revoke this link?', 'The current link stops working. A new one can be created afterwards.', () => { db.revokeInvite(invite.id); toast.push('Link revoked', 'ok'); refresh() })}><X size={14} /> Revoke link</button>
              </div>
              <div className="banner info"><Link2 size={15} /><div>Last opened: {invite.last_visit ? fmtDateTime(invite.last_visit) : 'not yet'}. Created {fmtDate(invite.created_at)}.</div></div>
            </div>
          </div>
        </div>
      )}

      {uploadOpen && <UploadModal projectId={project.id} files={files.map((f) => ({ id: f.id, name: f.name }))} onClose={() => setUploadOpen(false)} onDone={() => { setUploadOpen(false); refresh() }} />}
      {editing && <ProjectModal project={project} clients={db.listClients(true)} onClose={() => setEditing(false)} onSave={(d) => { db.updateProject(project.id, d); setEditing(false); toast.push('Project saved', 'ok'); refresh() }} />}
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
    if (!file) { setErr('Choose a file first.'); return }
    setBusy(true); setErr('')
    try {
      await db.uploadVersion({ projectId, fileId: existing || undefined, fileName: existing ? (files.find((f) => f.id === existing)?.name || file.name) : (name || file.name), file, note, onProgress: setProgress })
      toast.push('Uploaded', 'ok')
      onDone()
    } catch (e) { setErr((e as Error).message); setBusy(false); setProgress(0) }
  }

  return (
    <Modal title="Upload a file" onClose={onClose}
      footer={<><button className="btn secondary" onClick={onClose}>Cancel</button><button className="btn" onClick={submit} disabled={busy || !file}>{busy ? 'Uploading…' : 'Upload'}</button></>}>
      <Field label="Upload to">
        <select className="select" value={existing} onChange={(e) => setExisting(e.target.value)}>
          <option value="">New file</option>
          {files.map((f) => <option key={f.id} value={f.id}>{f.name} (new version)</option>)}
        </select>
      </Field>
      {!existing && <Field label="File name" hint="Defaults to the uploaded file name."><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="launch-film.mp4" /></Field>}
      <div className={`upload-zone`} onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') inputRef.current?.click() }}>
        <input ref={inputRef} type="file" hidden onChange={(e) => { setFile(e.target.files?.[0] || null); setErr('') }} accept="video/*,image/*,application/pdf,application/zip,audio/*" />
        <Upload size={20} style={{ margin: '0 auto 8px', color: 'var(--accent)' }} />
        <div style={{ fontWeight: 600, fontSize: '.9rem' }}>{file ? file.name : 'Click to choose a file'}</div>
        <div className="tiny muted">{file ? bytes(file.size) : 'Video, image, PDF, audio or zip — up to 50 MB'}</div>
      </div>
      {busy && <div className="progress"><span style={{ width: `${progress}%` }} /></div>}
      <Field label="Version note"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What changed in this cut?" /></Field>
      {err && <div className="banner danger small">{err}</div>}
    </Modal>
  )
}

export function FeedbackTab({ projectId, onChange, portalMode = false, authorName = '' }: { projectId: string; onChange?: () => void; portalMode?: boolean; authorName?: string }) {
  const toast = useToast()
  const [body, setBody] = useState('')
  const [ts, setTs] = useState<number | null>(null)
  const [filter, setFilter] = useState<'open' | 'all'>('open')
  const feedback = db.listFeedback(projectId).filter((f) => filter === 'all' || !f.resolved)
  const versions = db.listVersions(projectId)
  const [playing, setPlaying] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const submit = () => {
    try {
      db.addFeedback({ projectId, fileVersionId: versions[0]?.id || null, authorName: authorName || 'Owner', authorType: portalMode ? 'client' : 'owner', body, timestampSeconds: ts })
      setBody(''); setTs(null); toast.push('Comment added', 'ok'); onChange?.()
    } catch (e) { toast.push((e as Error).message, 'error') }
  }

  return (
    <div className="section-gap">
      <div className="card">
        <div className="card-head"><h3>{portalMode ? 'Your feedback' : 'Feedback thread'}</h3>
          <div className="row">
            <button className={`btn sm ${filter === 'open' ? '' : 'secondary'}`} onClick={() => setFilter('open')}>Open</button>
            <button className={`btn sm ${filter === 'all' ? '' : 'secondary'}`} onClick={() => setFilter('all')}>All</button>
          </div>
        </div>
        <div className="card-body stack">
          {ts !== null && <div className="banner info"><Clock size={15} /><div>Comment will be pinned at <span className="ts-chip">{clock(ts)}</span>. <button className="btn ghost sm" onClick={() => setTs(null)}>Remove</button></div></div>}
          <textarea className="textarea" placeholder="Write a comment… use the video below to pin it to a moment." value={body} onChange={(e) => setBody(e.target.value)} />
          <div className="row-between">
            <span className="tiny muted">{portalMode ? 'Your comment is visible to the studio.' : 'Client comments appear here too.'}</span>
            <button className="btn sm" onClick={submit} disabled={!body.trim()}><MessageSquare size={14} /> {portalMode ? 'Send feedback' : 'Add comment'}</button>
          </div>
        </div>
      </div>

      {versions.length > 0 && versions[0].mime.startsWith('video') && <VideoWithTimestamp versionId={versions[0].id} onStamp={setTs} videoRef={videoRef} />}

      <div className="card">
        <div className="card-body stack">
          {feedback.length === 0 ? <Empty icon={<MessageSquare size={20} />} title="No comments" body={filter === 'open' ? 'Everything is resolved.' : 'Nothing has been written yet.'} /> : feedback.map((f) => (
            <div className="comment" key={f.id}>
              <div className="meta">
                <span className="avatar" style={{ width: 22, height: 22, fontSize: '.7rem' }}>{f.author_name.slice(0, 1).toUpperCase()}</span>
                <b style={{ color: 'var(--ink)' }}>{f.author_name}</b>
                <span className="badge">{f.author_type === 'client' ? 'Client' : 'Studio'}</span>
                {f.timestamp_seconds !== null && <span className="ts-chip"><Clock size={11} />{clock(f.timestamp_seconds)}</span>}
                <span className="grow" />
                <span>{timeAgo(f.created_at)}</span>
                {!portalMode && <button className="btn ghost sm" onClick={() => { db.resolveFeedback(f.id); onChange?.() }}>{f.resolved ? 'Reopen' : 'Resolve'}</button>}
                {portalMode && f.resolved && <span className="badge approved">Resolved</span>}
              </div>
              <div style={{ whiteSpace: 'pre-wrap' }}>{f.body}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function VideoWithTimestamp({ versionId, onStamp }: { versionId: string; onStamp: (n: number) => void; videoRef: any }) {
  const [url, setUrl] = useState<string | null>(null)
  const ref = useRef<HTMLVideoElement>(null)
  const load = async () => {
    const v = db.listVersions('').find(() => false)
    const version = (await import('../../lib/local')).readDb().versions.find((x) => x.id === versionId)
    if (!version) return
    const blob = await db.downloadVersion(version)
    if (blob) setUrl(URL.createObjectURL(blob))
  }
  return (
    <div className="card">
      <div className="card-head"><h3>Latest video</h3><button className="btn secondary sm" onClick={load}>Load preview</button></div>
      <div className="card-body stack">
        {url ? (
          <>
            <div className="video-box"><video ref={ref} src={url} controls /></div>
            <div className="row-between">
              <span className="tiny muted">Pause where the change is needed, then pin it.</span>
              <button className="btn sm" onClick={() => onStamp(Math.floor(ref.current?.currentTime || 0))}><Clock size={14} /> Pin at {clock(Math.floor(ref.current?.currentTime || 0))}</button>
            </div>
          </>
        ) : <p className="small muted">Load the latest version to pin comments to a timestamp.</p>}
      </div>
    </div>
  )
}
