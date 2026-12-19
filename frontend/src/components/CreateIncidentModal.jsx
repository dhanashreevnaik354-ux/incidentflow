import { useState } from 'react';
import { X } from 'lucide-react';

export function CreateIncidentModal({ runbooks, onClose, onCreate }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    service: 'api-gateway',
    severity: 'SEV2',
    commander: 'Dhanashree Naik',
    runbookId: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onCreate({
        ...form,
        runbookId: form.runbookId || null,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Report new incident">
      <div className="modal-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Report Production Incident</h2>
          <button type="button" className="btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="error-banner" style={{ marginBottom: '0.85rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="inc-title">Incident Title *</label>
            <input
              id="inc-title"
              className="input"
              required
              minLength={4}
              placeholder="e.g., Auth service returning 503 under peak load"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="inc-service">Affected Service *</label>
              <input
                id="inc-service"
                className="input"
                required
                value={form.service}
                onChange={(e) => setForm({ ...form, service: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="inc-severity">Severity *</label>
              <select
                id="inc-severity"
                className="select"
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
              >
                <option value="SEV1">SEV1 — Critical (30m SLA)</option>
                <option value="SEV2">SEV2 — High (2h SLA)</option>
                <option value="SEV3">SEV3 — Medium (8h SLA)</option>
                <option value="SEV4">SEV4 — Low (24h SLA)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="inc-commander">Incident Commander *</label>
              <input
                id="inc-commander"
                className="input"
                required
                value={form.commander}
                onChange={(e) => setForm({ ...form, commander: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label htmlFor="inc-runbook">Attach Runbook (Optional)</label>
              <select
                id="inc-runbook"
                className="select"
                value={form.runbookId}
                onChange={(e) => setForm({ ...form, runbookId: e.target.value })}
              >
                <option value="">None</option>
                {runbooks.map((rb) => (
                  <option key={rb._id} value={rb._id}>
                    {rb.title} ({rb.service})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="inc-desc">Impact &amp; Symptoms *</label>
            <textarea
              id="inc-desc"
              className="textarea"
              rows={3}
              required
              minLength={10}
              placeholder="Describe customer impact, error rates, and region..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Open Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

