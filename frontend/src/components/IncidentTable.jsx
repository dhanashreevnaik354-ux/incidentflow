import { Search } from 'lucide-react';
import { formatRemainingSla, formatTimestamp } from '../utils/formatters';

export function IncidentTable({
  incidents,
  nowMs,
  filters,
  onFilterChange,
  onSelectIncident,
  loading,
}) {
  return (
    <section className="panel" aria-label="Incident triage board">
      <div className="toolbar">
        <div className="filter-group">
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: '0.65rem', color: '#94a3b8' }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '2rem', minWidth: '230px' }}
              placeholder="Search key, title, service..."
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
            />
          </div>

          <select
            className="select"
            aria-label="Filter by severity"
            value={filters.severity}
            onChange={(e) => onFilterChange('severity', e.target.value)}
          >
            <option value="ALL">All Severities</option>
            <option value="SEV1">SEV1 (30m SLA)</option>
            <option value="SEV2">SEV2 (2h SLA)</option>
            <option value="SEV3">SEV3 (8h SLA)</option>
            <option value="SEV4">SEV4 (24h SLA)</option>
          </select>

          <select
            className="select"
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="INVESTIGATING">INVESTIGATING</option>
            <option value="MITIGATED">MITIGATED</option>
            <option value="RESOLVED">RESOLVED</option>
            <option value="POSTMORTEM_COMPLETE">POSTMORTEM_COMPLETE</option>
          </select>
        </div>

        <div className="muted" style={{ fontSize: '0.82rem' }}>
          {loading ? 'Refreshing...' : `${incidents.length} incident(s)`}
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Key</th>
              <th>Severity</th>
              <th>Title &amp; Service</th>
              <th>Status</th>
              <th>SLA Timer</th>
              <th>Commander</th>
              <th>Opened</th>
            </tr>
          </thead>
          <tbody>
            {incidents.length === 0 ? (
              <tr>
                <td colSpan={7} className="muted" style={{ textAlign: 'center', padding: '2rem' }}>
                  No incidents match your current filters.
                </td>
              </tr>
            ) : (
              incidents.map((inc) => {
                const sla = formatRemainingSla(inc.slaDeadline, inc.resolvedAt, nowMs);
                return (
                  <tr
                    key={inc._id}
                    className="clickable-row"
                    onClick={() => onSelectIncident(inc._id)}
                  >
                    <td style={{ fontWeight: 600, fontFamily: 'monospace' }}>{inc.incidentKey}</td>
                    <td>
                      <span className={`badge badge-${inc.severity}`}>{inc.severity}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{inc.title}</div>
                      <div className="muted" style={{ fontSize: '0.78rem' }}>
                        {inc.service}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-status">{inc.status}</span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          sla.breached ? 'badge-sla-breached' : 'badge-sla-ok'
                        }`}
                      >
                        {sla.label}
                      </span>
                    </td>
                    <td>{inc.commander}</td>
                    <td className="muted">{formatTimestamp(inc.createdAt)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

