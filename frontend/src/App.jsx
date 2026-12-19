import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { useCountdown } from './hooks/useCountdown';
import { Navbar } from './components/Navbar';
import { MetricsStrip } from './components/MetricsStrip';
import { IncidentTable } from './components/IncidentTable';
import { CreateIncidentModal } from './components/CreateIncidentModal';
import { IncidentDetailDrawer } from './components/IncidentDetailDrawer';
import { RunbookManager } from './components/RunbookManager';

export default function App() {
  const [activeView, setActiveView] = useState('incidents');
  const [incidents, setIncidents] = useState([]);
  const [runbooks, setRunbooks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    severity: 'ALL',
    status: 'ALL',
  });

  const nowMs = useCountdown(1000);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, rbData, analyticsData] = await Promise.all([
        api.getIncidents(filters),
        api.getRunbooks(),
        api.getAnalytics(),
      ]);
      setIncidents(incData);
      setRunbooks(rbData);
      setAnalytics(analyticsData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const refreshSelected = async (id) => {
    const detail = await api.getIncidentById(id);
    setSelectedIncident(detail);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectIncident = async (id) => {
    try {
      await refreshSelected(id);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateIncident = async (payload) => {
    await api.createIncident(payload);
    await loadDashboard();
  };

  const handleTransition = async (id, status, actor) => {
    await api.transitionStatus(id, { status, actor });
    await Promise.all([refreshSelected(id), loadDashboard()]);
  };

  const handleAddTimeline = async (id, body) => {
    await api.addTimelineEvent(id, body);
    await refreshSelected(id);
  };

  const handleAttachRunbook = async (id, runbookId, actor) => {
    await api.attachRunbook(id, { runbookId, actor });
    await Promise.all([refreshSelected(id), loadDashboard()]);
  };

  const handleToggleStep = async (id, stepId, completed, actor) => {
    await api.toggleRunbookStep(id, stepId, { completed, actor });
    await refreshSelected(id);
  };

  const handleSavePostmortem = async (id, body) => {
    await api.savePostmortem(id, body);
    await Promise.all([refreshSelected(id), loadDashboard()]);
  };

  const handleDeleteIncident = async (id) => {
    await api.deleteIncident(id);
    setSelectedIncident(null);
    await loadDashboard();
  };

  const handleCreateRunbook = async (body) => {
    await api.createRunbook(body);
    await loadDashboard();
  };

  const handleDeleteRunbook = async (id) => {
    await api.deleteRunbook(id);
    await loadDashboard();
  };

  return (
    <div className="app-shell">
      <Navbar
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenCreate={() => setShowCreateModal(true)}
      />

      <main className="main-content">
        {error && <div className="error-banner">{error}</div>}

        <MetricsStrip analytics={analytics} />

        {activeView === 'incidents' ? (
          <IncidentTable
            incidents={incidents}
            nowMs={nowMs}
            filters={filters}
            onFilterChange={handleFilterChange}
            onSelectIncident={handleSelectIncident}
            loading={loading}
          />
        ) : (
          <RunbookManager
            runbooks={runbooks}
            onCreate={handleCreateRunbook}
            onDelete={handleDeleteRunbook}
          />
        )}
      </main>

      {showCreateModal && (
        <CreateIncidentModal
          runbooks={runbooks}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateIncident}
        />
      )}

      {selectedIncident && (
        <IncidentDetailDrawer
          incident={selectedIncident}
          runbooks={runbooks}
          nowMs={nowMs}
          onClose={() => setSelectedIncident(null)}
          onTransition={handleTransition}
          onAddTimeline={handleAddTimeline}
          onAttachRunbook={handleAttachRunbook}
          onToggleStep={handleToggleStep}
          onSavePostmortem={handleSavePostmortem}
          onDelete={handleDeleteIncident}
        />
      )}
    </div>
  );
}

