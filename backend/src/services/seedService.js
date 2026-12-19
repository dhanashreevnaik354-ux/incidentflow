const Incident = require('../models/Incident');
const TimelineEvent = require('../models/TimelineEvent');
const Runbook = require('../models/Runbook');
const { computeSlaDeadline, getSlaMinutesForSeverity } = require('./slaService');

async function seedInitialData() {
  const existingRunbooks = await Runbook.countDocuments();
  let runbooks = [];

  if (existingRunbooks === 0) {
    runbooks = await Runbook.insertMany([
      {
        title: 'API Gateway 5xx Spike Triage',
        service: 'api-gateway',
        recommendedSeverity: 'SEV1',
        description:
          'Standard operating checklist for elevated 502/503/504 responses at the edge.',
        steps: [
          { stepId: 'gw-1', label: 'Check upstream pod readiness & recent deployment SHA' },
          { stepId: 'gw-2', label: 'Inspect Redis connection pool saturation & timeout logs' },
          { stepId: 'gw-3', label: 'Enable circuit breaker / roll back canary traffic if error rate > 5%' },
          { stepId: 'gw-4', label: 'Verify p99 latency & 5xx drop below 0.5% for 10 minutes' },
        ],
      },
      {
        title: 'MongoDB Primary Replica Failover',
        service: 'core-database',
        recommendedSeverity: 'SEV1',
        description: 'Recovery steps when primary replica election or high lock contention occurs.',
        steps: [
          { stepId: 'db-1', label: 'Verify replica set election status and current PRIMARY node' },
          { stepId: 'db-2', label: 'Identify long-running unindexed queries via currentOp()' },
          { stepId: 'db-3', label: 'Confirm application connection strings reconverged without pool exhaustion' },
        ],
      },
      {
        title: 'Webhook Delivery Queue Backlog',
        service: 'notification-worker',
        recommendedSeverity: 'SEV2',
        description: 'Mitigate delayed outbound webhooks and dead-letter queue spikes.',
        steps: [
          { stepId: 'wh-1', label: 'Check worker consumer lag and dead-letter queue depth' },
          { stepId: 'wh-2', label: 'Identify failing tenant endpoints causing retry storms' },
          { stepId: 'wh-3', label: 'Scale worker replicas and pause noisy endpoint retries' },
        ],
      },
    ]);
  } else {
    runbooks = await Runbook.find();
  }

  const existingIncidents = await Incident.countDocuments();
  if (existingIncidents > 0) return;

  const now = new Date();
  const minutesAgo = (m) => new Date(now.getTime() - m * 60 * 1000);
  const gwRunbook = runbooks[0];

  const inc1Created = minutesAgo(18);
  const inc1 = await Incident.create({
    incidentKey: 'INC-1001',
    title: 'Production API Gateway returning 504 timeouts on /checkout',
    description:
      'Edge load balancer reports 14% 504 Gateway Timeout errors in ap-south-1 following release v2.14.0.',
    service: 'api-gateway',
    severity: 'SEV1',
    status: 'INVESTIGATING',
    commander: 'Dhanashree Naik',
    slaTargetMinutes: getSlaMinutesForSeverity('SEV1'),
    slaDeadline: computeSlaDeadline(inc1Created, 'SEV1'),
    acknowledgedAt: minutesAgo(15),
    attachedRunbookId: gwRunbook._id,
    attachedRunbookTitle: gwRunbook.title,
    runbookChecklist: gwRunbook.steps.map((s, idx) => ({
      stepId: s.stepId,
      label: s.label,
      completed: idx === 0,
      completedBy: idx === 0 ? 'Dhanashree Naik' : null,
      completedAt: idx === 0 ? minutesAgo(12) : null,
    })),
    createdAt: inc1Created,
    updatedAt: minutesAgo(10),
  });

  const inc2Created = minutesAgo(150);
  const inc2 = await Incident.create({
    incidentKey: 'INC-1002',
    title: 'Webhook worker retry storm saturating outbound NAT',
    description:
      'Dead-letter queue grew past 12,000 events due to an unreachable downstream partner endpoint.',
    service: 'notification-worker',
    severity: 'SEV2',
    status: 'OPEN',
    commander: 'Aarav Kulkarni',
    slaTargetMinutes: getSlaMinutesForSeverity('SEV2'),
    slaDeadline: computeSlaDeadline(inc2Created, 'SEV2'),
    createdAt: inc2Created,
    updatedAt: inc2Created,
  });

  const inc3Created = minutesAgo(320);
  const inc3 = await Incident.create({
    incidentKey: 'INC-1003',
    title: 'Elevated p95 query latency on billing ledger collection',
    description:
      'Missing compound index on (tenantId, billedAt) caused collection scans during monthly invoicing.',
    service: 'core-database',
    severity: 'SEV3',
    status: 'RESOLVED',
    commander: 'Meera Iyer',
    slaTargetMinutes: getSlaMinutesForSeverity('SEV3'),
    slaDeadline: computeSlaDeadline(inc3Created, 'SEV3'),
    acknowledgedAt: minutesAgo(310),
    resolvedAt: minutesAgo(245),
    postmortem: {
      summary: 'Monthly invoicing job triggered full collection scans on unindexed billing records.',
      rootCause: 'Compound index { tenantId: 1, billedAt: -1 } was omitted in migration script 042.',
      impact: 'Invoicing API p95 latency rose from 45ms to 3.8s for 65 minutes; zero data loss.',
      actionItems: [
        'Add index-creation verification step to CI migration checks',
        'Enable slow-query profiler alert above 250ms',
      ],
    },
    createdAt: inc3Created,
    updatedAt: minutesAgo(245),
  });

  await TimelineEvent.insertMany([
    {
      incidentId: inc1._id,
      type: 'CREATED',
      author: 'Dhanashree Naik',
      message: 'Incident INC-1001 opened with severity SEV1 (SLA: 30m).',
      createdAt: inc1Created,
    },
    {
      incidentId: inc1._id,
      type: 'STATUS_CHANGE',
      author: 'Dhanashree Naik',
      message: 'Transitioned status from OPEN to INVESTIGATING.',
      metadata: { from: 'OPEN', to: 'INVESTIGATING' },
      createdAt: minutesAgo(15),
    },
    {
      incidentId: inc1._id,
      type: 'RUNBOOK_ATTACHED',
      author: 'Dhanashree Naik',
      message: `Attached runbook "${gwRunbook.title}".`,
      createdAt: minutesAgo(14),
    },
    {
      incidentId: inc2._id,
      type: 'CREATED',
      author: 'Aarav Kulkarni',
      message: 'Incident INC-1002 opened with severity SEV2 (SLA: 120m).',
      createdAt: inc2Created,
    },
    {
      incidentId: inc3._id,
      type: 'CREATED',
      author: 'Meera Iyer',
      message: 'Incident INC-1003 opened with severity SEV3 (SLA: 480m).',
      createdAt: inc3Created,
    },
    {
      incidentId: inc3._id,
      type: 'STATUS_CHANGE',
      author: 'Meera Iyer',
      message: 'Transitioned status from INVESTIGATING to RESOLVED after index creation.',
      metadata: { from: 'INVESTIGATING', to: 'RESOLVED' },
      createdAt: minutesAgo(245),
    },
  ]);
}

module.exports = { seedInitialData };

