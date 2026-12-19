export function formatRemainingSla(slaDeadline, resolvedAt, nowMs) {
  const refMs = resolvedAt ? new Date(resolvedAt).getTime() : nowMs;
  const deadlineMs = new Date(slaDeadline).getTime();
  const diffSec = Math.round((deadlineMs - refMs) / 1000);
  const breached = diffSec < 0;
  const absSec = Math.abs(diffSec);

  const hours = Math.floor(absSec / 3600);
  const mins = Math.floor((absSec % 3600) / 60);
  const secs = absSec % 60;

  const formatted =
    hours > 0
      ? `${hours}h ${String(mins).padStart(2, '0')}m`
      : `${mins}m ${String(secs).padStart(2, '0')}s`;

  return {
    breached,
    label: breached ? `Breached +${formatted}` : `${formatted} left`,
  };
}

export function formatTimestamp(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function buildPostmortemMarkdown(incident) {
  const pm = incident.postmortem || {};
  const actions = (pm.actionItems || []).map((a) => `- [ ] ${a}`).join('\n');
  return [
    `# Postmortem: ${incident.incidentKey} — ${incident.title}`,
    `**Service:** ${incident.service} | **Severity:** ${incident.severity} | **Commander:** ${incident.commander}`,
    `**Opened:** ${new Date(incident.createdAt).toISOString()}`,
    `**Resolved:** ${incident.resolvedAt ? new Date(incident.resolvedAt).toISOString() : 'Active'}`,
    '',
    '## Summary',
    pm.summary || '_Not provided_',
    '',
    '## Root Cause',
    pm.rootCause || '_Not provided_',
    '',
    '## Customer Impact',
    pm.impact || '_Not provided_',
    '',
    '## Follow-up Action Items',
    actions || '- None recorded',
  ].join('\n');
}

