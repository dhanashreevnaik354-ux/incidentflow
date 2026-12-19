import { useEffect, useRef, useState } from 'react';
import { CheckSquare, Copy, Download, Square, Trash2, X } from 'lucide-react';
import {
  buildPostmortemMarkdown,
  formatRemainingSla,
  formatTimestamp,
} from '../utils/formatters';

const TRANSITIONS = {
  OPEN: ['INVESTIGATING', 'RESOLVED'],
  INVESTIGATING: ['MITIGATED', 'RESOLVED'],
  MITIGATED: ['INVESTIGATING', 'RESOLVED'],
  RESOLVED: ['POSTMORTEM_COMPLETE', 'INVESTIGATING'],
  POSTMORTEM_COMPLETE: [],
};

export function IncidentDetailDrawer({
  incident,
  runbooks,
  nowMs,
  onClose,
  onTransition,
  onAddTimeline,
  onAttachRunbook,
  onToggleStep,
  onSavePostmortem,
  onDelete,
}) {
  const [actor, setActor] = useState(incident.commander || 'Dhanashree Naik');
  const [comment, setComment] = useState('');
  const [selectedRunbook, setSelectedRunbook] = useState('');
  const [pmForm, setPmForm] = useState({
    summary: '',
    rootCause: '',
    impact: '',
    actionItemsText: '',
  });
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const pm = incident.postmortem || {};
    setPmForm({
      summary: pm.summary || '',
      rootCause: pm.rootCause || '',
      impact: pm.impact || '',
      actionItemsText: (pm.actionItems || []).join('\n'),
    });
  }, [incident]);

  const sla = formatRemainingSla(incident.slaDeadline, incident.resolvedAt, nowMs);
  const nextStatuses = TRANSITIONS[incident.status] || [];

  const runAction = async (fn) => {
    setError('');
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    await runAction(async () => {
      await onAddTimeline(incident._id, {
        type: 'COMMENT',
        author: actor,
        message: comment.trim(),
      });
      setComment('');
    });
  };

  const handlePostmortemSubmit = async (e) => {
    e.preventDefault();
    const actionItems = pmForm.actionItemsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    await runAction(() =>
      onSavePostmortem(incident._id, {
        summary: pmForm.summary,
        rootCause: pmForm.rootCause,
        impact: pmForm.impact,
        actionItems,
        actor,
      })
    );
  };

  const handleCopyMarkdown = async () => {
    if (!navigator.clipboard?.writeText) {
      setError('Clipboard API is unavailable in this browser context. Use Export .md instead.');
      return;
    }
    const md = buildPostmortemMarkdown(incident);
    await navigator.clipboard.writeText(md);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadMarkdown = () => {
    const md = buildPostmortemMarkdown(incident);
    const safeKey = String(incident.incidentKey || 'incident').replace(/[^a-zA-Z0-9_-]/g, '_');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeKey}-postmortem.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Incident details">
      <div className="drawer-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#38bdf8' }}>
                {incident.incidentKey}
              </span>
              <span className={`badge badge-${incident.severity}`}>{incident.severity}</span>
              <span className="badge badge-status">{incident.status}</span>
              <span
                className={`badge ${sla.breached ? 'badge-sla-breached' : 'badge-sla-ok'}`}
              >
                {sla.label}
              </span>
            </div>
            <h2 style={{ margin: '0.45rem 0 0.25rem', fontSize: '1.15rem' }}>{incident.title}</h2>
            <div className="muted" style={{ fontSize: '0.82rem' }}>
              Service: <strong>{incident.service}</strong> &middot; Commander:{' '}
              <strong>{incident.commander}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'flex-start' }}>
            <button
              type="button"
              className="btn btn-danger"
              title="Delete incident"
              onClick={() => runAction(() => onDelete(incident._id))}
            >
              <Trash2 size={15} />
            </button>
            <button type="button" className="btn" onClick={onClose} aria-label="Close drawer">
              <X size={16} />
            </button>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <div className="section-box">
          <div style={{ fontSize: '0.88rem', marginBottom: '0.75rem' }}>{incident.description}</div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <label htmlFor="actor-input" className="muted" style={{ fontSize: '0.8rem' }}>
              Acting as:
            </label>
            <input
              id="actor-input"
              className="input"
              style={{ padding: '0.3rem 0.6rem', width: '180px' }}
              value={actor}
              onChange={(e) => setActor(e.target.value)}
            />
            {nextStatuses.map((status) => (
              <button
                key={status}
                type="button"
                className="btn btn-primary"
                onClick={() => runAction(() => onTransition(incident._id, status, actor))}
              >
                Move to {status}
              </button>
            ))}
          </div>
        </div>

        <div className="section-box">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <h3 className="section-title" style={{ margin: 0 }}>
              Runbook Checklist{' '}
              {incident.attachedRunbookTitle ? `(${incident.attachedRunbookTitle})` : ''}
            </h3>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <select
                className="select"
                value={selectedRunbook}
                onChange={(e) => setSelectedRunbook(e.target.value)}
              >
                <option value="">Select runbook...</option>
                {runbooks.map((rb) => (
                  <option key={rb._id} value={rb._id}>
                    {rb.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn"
                disabled={!selectedRunbook}
                onClick={() =>
                  runAction(() => onAttachRunbook(incident._id, selectedRunbook, actor))
                }
              >
                Attach
              </button>
            </div>
          </div>

          {incident.runbookChecklist?.length ? (
            <div>
              {incident.runbookChecklist.map((step) => (
                <div key={step.stepId} className="checklist-item">
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '0.2rem', border: 'none', background: 'transparent' }}
                    onClick={() =>
                      runAction(() =>
                        onToggleStep(incident._id, step.stepId, !step.completed, actor)
                      )
                    }
                    aria-label={`Toggle ${step.label}`}
                  >
                    {step.completed ? (
                      <CheckSquare size={18} color="#22c55e" />
                    ) : (
                      <Square size={18} color="#94a3b8" />
                    )}
                  </button>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: '0.88rem',
                        textDecoration: step.completed ? 'line-through' : 'none',
                        color: step.completed ? '#94a3b8' : '#f1f5f9',
                      }}
                    >
                      {step.label}
                    </div>
                    {step.completed && (
                      <div className="timeline-meta">
                        Checked by {step.completedBy} &middot; {formatTimestamp(step.completedAt)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="muted" style={{ fontSize: '0.85rem' }}>
              No runbook attached yet. Attach a template above to guide remediation.
            </div>
          )}
        </div>

        <div className="section-box">
          <h3 className="section-title">Audit Timeline</h3>
          <div className="timeline-list">
            {(incident.timeline || []).map((ev) => (
              <div key={ev._id} className="timeline-item">
                <div style={{ fontSize: '0.87rem' }}>{ev.message}</div>
                <div className="timeline-meta">
                  {ev.type} &middot; {ev.author} &middot; {formatTimestamp(ev.createdAt)}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCommentSubmit}
            style={{ display: 'flex', gap: '0.5rem', marginTop: '0.9rem' }}
          >
            <input
              className="input"
              style={{ flex: 1 }}
              placeholder="Log investigation finding or mitigation update..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Add Log
            </button>
          </form>
        </div>

        <div className="section-box">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.75rem',
            }}
          >
            <h3 className="section-title" style={{ margin: 0 }}>
              Postmortem Report
            </h3>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button type="button" className="btn" onClick={handleCopyMarkdown}>
                <Copy size={14} />
                {copied ? 'Copied!' : 'Copy MD'}
              </button>
              <button type="button" className="btn" onClick={handleDownloadMarkdown}>
                <Download size={14} />
                Export .md
              </button>
            </div>
          </div>

          <form onSubmit={handlePostmortemSubmit}>
            <div className="form-field">
              <label htmlFor="pm-summary">Executive Summary *</label>
              <textarea
                id="pm-summary"
                className="textarea"
                rows={2}
                required
                minLength={5}
                value={pmForm.summary}
                onChange={(e) => setPmForm({ ...pmForm, summary: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pm-root">Root Cause *</label>
              <textarea
                id="pm-root"
                className="textarea"
                rows={2}
                required
                minLength={5}
                value={pmForm.rootCause}
                onChange={(e) => setPmForm({ ...pmForm, rootCause: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pm-impact">Customer Impact</label>
              <input
                id="pm-impact"
                className="input"
                value={pmForm.impact}
                onChange={(e) => setPmForm({ ...pmForm, impact: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="pm-actions">Action Items (one per line)</label>
              <textarea
                id="pm-actions"
                className="textarea"
                rows={3}
                value={pmForm.actionItemsText}
                onChange={(e) => setPmForm({ ...pmForm, actionItemsText: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Save Postmortem
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

