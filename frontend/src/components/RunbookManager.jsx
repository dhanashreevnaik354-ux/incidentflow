import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

export function RunbookManager({ runbooks, onCreate, onDelete }) {
  const [title, setTitle] = useState('');
  const [service, setService] = useState('');
  const [recommendedSeverity, setRecommendedSeverity] = useState('SEV2');
  const [description, setDescription] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const steps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (steps.length === 0) {
      setError('Add at least one runbook step (one per line).');
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        title,
        service,
        recommendedSeverity,
        description,
        steps,
      });
      setTitle('');
      setService('');
      setDescription('');
      setStepsText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: '1.25rem' }}>
      <section className="panel" style={{ padding: '1.1rem' }}>
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Create Runbook Template</h2>
        {error && (
          <div className="error-banner" style={{ marginBottom: '0.85rem' }}>
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="rb-title">Title *</label>
            <input
              id="rb-title"
              className="input"
              required
              minLength={3}
              placeholder="e.g., Kubernetes Pod CrashLoopBackOff"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="rb-service">Service *</label>
              <input
                id="rb-service"
                className="input"
                required
                placeholder="e.g., checkout-api"
                value={service}
                onChange={(e) => setService(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="rb-sev">Default Severity</label>
              <select
                id="rb-sev"
                className="select"
                value={recommendedSeverity}
                onChange={(e) => setRecommendedSeverity(e.target.value)}
              >
                <option value="SEV1">SEV1</option>
                <option value="SEV2">SEV2</option>
                <option value="SEV3">SEV3</option>
                <option value="SEV4">SEV4</option>
              </select>
            </div>
          </div>
          <div className="form-field">
            <label htmlFor="rb-desc">Description</label>
            <input
              id="rb-desc"
              className="input"
              placeholder="When should responders use this runbook?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="rb-steps">Checklist Steps (one per line) *</label>
            <textarea
              id="rb-steps"
              className="textarea"
              rows={4}
              required
              placeholder={'Inspect pod logs with kubectl logs\nCheck memory limits & OOMKilled events'}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <Plus size={16} />
            {submitting ? 'Saving...' : 'Save Runbook'}
          </button>
        </form>
      </section>

      <section className="panel" style={{ padding: '1.1rem' }}>
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>
          Runbook Library ({runbooks.length})
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {runbooks.map((rb) => (
            <div key={rb._id} className="section-box">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                    <strong>{rb.title}</strong>
                    <span className={`badge badge-${rb.recommendedSeverity}`}>
                      {rb.recommendedSeverity}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: '0.8rem', marginTop: '0.2rem' }}>
                    Service: {rb.service} &middot; {rb.steps.length} step(s)
                  </div>
                  {rb.description && (
                    <div style={{ fontSize: '0.84rem', marginTop: '0.4rem' }}>{rb.description}</div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onDelete(rb._id)}
                  aria-label={`Delete ${rb.title}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <ol style={{ margin: '0.6rem 0 0', paddingLeft: '1.2rem', fontSize: '0.84rem' }}>
                {rb.steps.map((s) => (
                  <li key={s.stepId} style={{ marginBottom: '0.2rem' }}>
                    {s.label}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

