const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = payload.error || `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.details = payload.details;
    throw err;
  }

  return payload.data;
}

export const api = {
  getIncidents: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value && value !== 'ALL') query.set(key, value);
    });
    const qs = query.toString();
    return request(`/incidents${qs ? `?${qs}` : ''}`);
  },
  getIncidentById: (id) => request(`/incidents/${id}`),
  createIncident: (body) =>
    request('/incidents', { method: 'POST', body: JSON.stringify(body) }),
  transitionStatus: (id, body) =>
    request(`/incidents/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  addTimelineEvent: (id, body) =>
    request(`/incidents/${id}/timeline`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  attachRunbook: (id, body) =>
    request(`/incidents/${id}/runbook`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  toggleRunbookStep: (id, stepId, body) =>
    request(`/incidents/${id}/runbook/steps/${stepId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  savePostmortem: (id, body) =>
    request(`/incidents/${id}/postmortem`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteIncident: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),
  getRunbooks: () => request('/runbooks'),
  createRunbook: (body) =>
    request('/runbooks', { method: 'POST', body: JSON.stringify(body) }),
  deleteRunbook: (id) => request(`/runbooks/${id}`, { method: 'DELETE' }),
  getAnalytics: () => request('/analytics'),
};

