export function MetricsStrip({ analytics }) {
  const summary = analytics?.summary || {
    activeCount: 0,
    breachedCount: 0,
    slaComplianceRate: 100,
    avgMttaMinutes: 0,
    avgMttrMinutes: 0,
  };

  return (
    <section className="metrics-grid" aria-label="Reliability metrics">
      <div className="metric-card">
        <div className="metric-label">Active Incidents</div>
        <div className="metric-value">{summary.activeCount}</div>
      </div>
      <div className="metric-card">
        <div className="metric-label">SLA Breached</div>
        <div
          className="metric-value"
          style={{ color: summary.breachedCount > 0 ? '#fda4af' : '#86efac' }}
        >
          {summary.breachedCount}
        </div>
      </div>
      <div className="metric-card">
        <div className="metric-label">SLA Compliance</div>
        <div className="metric-value">{summary.slaComplianceRate}%</div>
      </div>
      <div className="metric-card">
        <div className="metric-label">Avg MTTA</div>
        <div className="metric-value">{summary.avgMttaMinutes}m</div>
      </div>
      <div className="metric-card">
        <div className="metric-label">Avg MTTR</div>
        <div className="metric-value">{summary.avgMttrMinutes}m</div>
      </div>
    </section>
  );
}

