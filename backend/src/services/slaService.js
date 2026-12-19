const { SLA_MINUTES_BY_SEVERITY } = require('../config/constants');

function getSlaMinutesForSeverity(severity) {
  const minutes = SLA_MINUTES_BY_SEVERITY[severity];
  if (!minutes) {
    throw new Error(`Unsupported severity: ${severity}`);
  }
  return minutes;
}

function computeSlaDeadline(createdAt, severity) {
  const baseDate = createdAt instanceof Date ? createdAt : new Date(createdAt);
  const minutes = getSlaMinutesForSeverity(severity);
  return new Date(baseDate.getTime() + minutes * 60 * 1000);
}

/**
 * Evaluates current SLA status for an incident.
 * Resolved/Postmortem incidents freeze evaluation at resolvedAt.
 */
function evaluateSlaStatus(incident, now = new Date()) {
  const referenceTime = incident.resolvedAt ? new Date(incident.resolvedAt) : now;
  const deadline = new Date(incident.slaDeadline);
  const remainingMs = deadline.getTime() - referenceTime.getTime();
  const breached = remainingMs < 0;

  return {
    breached,
    remainingMinutes: Math.round(remainingMs / 60000),
    remainingSeconds: Math.round(remainingMs / 1000),
    slaDeadline: deadline.toISOString(),
  };
}

/**
 * Computes Mean Time to Acknowledge (MTTA) and Mean Time to Resolve (MTTR)
 * in minutes across a list of incident records.
 */
function computeReliabilityMetrics(incidents, now = new Date()) {
  if (!Array.isArray(incidents) || incidents.length === 0) {
    return {
      totalIncidents: 0,
      activeCount: 0,
      resolvedCount: 0,
      breachedCount: 0,
      slaComplianceRate: 100,
      avgMttaMinutes: 0,
      avgMttrMinutes: 0,
    };
  }

  let activeCount = 0;
  let resolvedCount = 0;
  let breachedCount = 0;
  let mttaSum = 0;
  let mttaCount = 0;
  let mttrSum = 0;
  let mttrCount = 0;

  for (const inc of incidents) {
    const isResolved =
      inc.status === 'RESOLVED' || inc.status === 'POSTMORTEM_COMPLETE';
    if (isResolved) {
      resolvedCount += 1;
    } else {
      activeCount += 1;
    }

    const sla = evaluateSlaStatus(inc, now);
    if (sla.breached) {
      breachedCount += 1;
    }

    const createdMs = new Date(inc.createdAt).getTime();
    if (inc.acknowledgedAt) {
      mttaSum += (new Date(inc.acknowledgedAt).getTime() - createdMs) / 60000;
      mttaCount += 1;
    }
    if (inc.resolvedAt) {
      mttrSum += (new Date(inc.resolvedAt).getTime() - createdMs) / 60000;
      mttrCount += 1;
    }
  }

  const slaComplianceRate =
    Math.round(((incidents.length - breachedCount) / incidents.length) * 1000) / 10;

  return {
    totalIncidents: incidents.length,
    activeCount,
    resolvedCount,
    breachedCount,
    slaComplianceRate,
    avgMttaMinutes: mttaCount > 0 ? Math.round((mttaSum / mttaCount) * 10) / 10 : 0,
    avgMttrMinutes: mttrCount > 0 ? Math.round((mttrSum / mttrCount) * 10) / 10 : 0,
  };
}

module.exports = {
  getSlaMinutesForSeverity,
  computeSlaDeadline,
  evaluateSlaStatus,
  computeReliabilityMetrics,
};

