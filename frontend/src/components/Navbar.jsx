import { AlertTriangle, BookOpen, Plus, ShieldAlert } from 'lucide-react';

export function Navbar({ activeView, onChangeView, onOpenCreate }) {
  return (
    <header className="navbar">
      <div className="brand">
        <ShieldAlert size={24} color="#38bdf8" />
        <div>
          <div className="brand-title">IncidentFlow</div>
          <div className="brand-sub">Incident Triage, SLA &amp; Postmortem Control Plane</div>
        </div>
      </div>

      <nav className="nav-actions" aria-label="Primary navigation">
        <button
          type="button"
          className={`btn ${activeView === 'incidents' ? 'btn-active' : ''}`}
          onClick={() => onChangeView('incidents')}
        >
          <AlertTriangle size={16} />
          Incidents
        </button>
        <button
          type="button"
          className={`btn ${activeView === 'runbooks' ? 'btn-active' : ''}`}
          onClick={() => onChangeView('runbooks')}
        >
          <BookOpen size={16} />
          Runbooks
        </button>
        <button type="button" className="btn btn-primary" onClick={onOpenCreate}>
          <Plus size={16} />
          Report Incident
        </button>
      </nav>
    </header>
  );
}

