import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Clock, Download, FileText, Link2, ShieldCheck } from 'lucide-react'
import * as db from '../lib/local'
import { Badge, Empty, Field, bytes, clock, fmtDate, fmtDateTime, timeAgo, useToast } from '../components/ui'
import { STATUS_LABEL } from '../lib/types'
import { FeedbackTab } from './app/project'

export function Portal() {
  const { token = '' } = useParams()
  const toast = useToast()
  const [, force] = useState(0)
  const refresh = () => force((n) => n + 1)
  const invite = db.inviteByToken(token)
  const project = invite ? db.getProject(invite.project_id) : null
  const workspace = useMemo(() => db.currentWorkspace(), [])
  const client = invite ? db.listClients(true).find((c) => c.id === invite.client_id) : null
  const [approveOpen, setApproveOpen] = useState(false)
  const [name, setName] = useState(client?.name || '')
  const [note, setNote] = useState('')
  const [visited, setVisited] = useState(false)

  useEffect(() => {
    if (invite && !visited) { db.recordPortalVisit(token); setVisited(true) }
  }, [invite, token, visited])

  if (!invite || !project) {
    return (
      <div className="portal-page">
        <div className="portal-wrap">
          <Empty icon={<Link2 size={20} />} title="This link is not valid" body="It may have been revoked, or the project was deleted. Ask the studio for a fresh link." />
        </div>
      </div>
    )
  }

  const files = db.listFiles(project.id)
  const versions = db.listVersions(project.id)
  const approvals = db.listApprovals(project.id)
  const approved = approvals.length > 0
  const brand = workspace?.brand_name || 'ClientFlow'
  const color = workspace?.brand_color || '#4f46e5'
  const latest = versions[0]

  return (
    <div className="portal-page">
      <div className="portal-wrap">
        <div className="portal-brand">
          <span className="brand-mark" style={{ background: color }}>{(brand || 'C').slice(0, 1).toUpperCase()}</span>
          <div>
            <div style={{ fontWeight: 700 }}>{brand}</div>
            <div className="tiny muted">Client portal · private link</div>
          </div>
        </div>

        <div className="portal-head" style={{ borderTop: `3px solid ${color}` }}>
          <div className="row-between wrap">
            <div>
              <div className="tiny muted">{client?.company || client?.name}</div>
              <h1>{project.title}</h1>
              <p className="small muted">{project.description}</p>
            </div>
            <Badge tone={project.status}>{STATUS_LABEL[project.status]}</Badge>
          </div>
          <div className="row wrap" style={{ marginTop: 14, gap: 18 }}>
            <span className="tiny muted">Due {fmtDate(project.due_date)}</span>
            <span className="tiny muted">{files.length} files · {versions.length} versions</span>
            {approved && <span className="badge approved"><CheckCircle2 size={12} /> Approved v{approvals[0].version}</span>}
          </div>
        </div>

        <div className="portal-grid">
          <div className="section-gap">
            <div className="card">
              <div className="card-head"><h3>Files</h3></div>
              <div className="card-body tight">
                {files.length === 0 && <Empty icon={<FileText size={18} />} title="No files yet" body="The studio has not uploaded anything for this project yet." />}
                {files.map((f) => {
                  const fvs = db.versionsOfFile(f.id)
                  return (
                    <div key={f.id} style={{ borderBottom: '1px solid var(--line-2)' }}>
                      <div className="file-row" style={{ borderBottom: 'none' }}>
                        <span className="file-ico">{f.name.split('.').pop()?.slice(0, 3).toUpperCase()}</span>
                        <div className="grow">
                          <div style={{ fontWeight: 600 }}>{f.name}</div>
                          <div className="tiny muted">latest v{f.current_version} · {bytes(fvs[0]?.size || 0)}</div>
                        </div>
                        {fvs[0] && (
                          <button className="btn secondary sm" onClick={async () => {
                            const blob = await db.downloadVersion(fvs[0])
                            if (!blob) { toast.push('This file is not stored in this browser.', 'error'); return }
                            const url = URL.createObjectURL(blob)
                            const a = document.createElement('a'); a.href = url; a.download = `${f.name}-v${fvs[0].version}`; a.click()
                            setTimeout(() => URL.revokeObjectURL(url), 4000)
                          }}><Download size={13} /> Download</button>
                        )}
                      </div>
                      {fvs.slice(1).map((v) => (
                        <div key={v.id} className="row" style={{ padding: '6px 16px 8px 60px', fontSize: '.82rem' }}>
                          <span className="badge">v{v.version}</span>
                          <span className="muted grow truncate">{v.note || 'earlier version'}</span>
                          <span className="tiny muted">{timeAgo(v.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            </div>

            <FeedbackTab projectId={project.id} onChange={refresh} portalMode authorName={name || client?.name || 'Client'} />
          </div>

          <div className="section-gap">
            <div className="card">
              <div className="card-head"><h3>Approve the work</h3></div>
              <div className="card-body stack">
                {approved ? (
                  <>
                    <div className="banner ok"><ShieldCheck size={16} /><div><b>Approved.</b> {approvals[0].approved_by_name} approved {approvals[0].file_name} v{approvals[0].version} on {fmtDateTime(approvals[0].created_at)}.</div></div>
                    <p className="tiny muted">This approval is locked to that version. If the studio uploads a new version, a new approval is needed.</p>
                  </>
                ) : latest ? (
                  <>
                    <p className="small">You are approving <b>{files.find((f) => f.id === latest.file_id)?.name}</b> <span className="badge">v{latest.version}</span>{latest.note ? <span className="muted"> — {latest.note}</span> : null}.</p>
                    <Field label="Your name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Who is approving?" /></Field>
                    <Field label="Note (optional)"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything to add?" /></Field>
                    <button className="btn block" onClick={() => {
                      if (!name.trim()) { toast.push('Add your name so the approval is recorded properly.', 'error'); return }
                      try {
                        db.approveVersion({ projectId: project.id, version: latest, fileName: files.find((f) => f.id === latest.file_id)?.name || 'file', approvedByName: name, note })
                        toast.push('Approved — thank you', 'ok'); refresh()
                      } catch (e) { toast.push((e as Error).message, 'error') }
                    }}><CheckCircle2 size={16} /> Approve v{latest.version}</button>
                    <p className="tiny muted">Approving records your name and the time against this exact version.</p>
                  </>
                ) : <p className="small muted">Nothing to approve until the studio uploads a file.</p>}
              </div>
            </div>
            <div className="card">
              <div className="card-head"><h3>This portal</h3></div>
              <div className="card-body">
                <dl className="kv">
                  <dt>Studio</dt><dd>{brand}</dd>
                  <dt>Client</dt><dd>{client?.name}</dd>
                  <dt>Project</dt><dd>{project.title}</dd>
                  <dt>Status</dt><dd>{STATUS_LABEL[project.status]}</dd>
                </dl>
                <p className="tiny muted" style={{ marginTop: 10 }}>You are seeing this project only. Nothing else in the studio's workspace is reachable from this link.</p>
              </div>
            </div>
          </div>
        </div>
        <p className="tiny muted center" style={{ marginTop: 26 }}>Powered by ClientFlow</p>
      </div>
    </div>
  )
}
