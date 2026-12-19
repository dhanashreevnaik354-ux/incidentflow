const {
  getSlaMinutesForSeverity,
  computeSlaDeadline,
  evaluateSlaStatus,
  computeReliabilityMetrics,
} = require('../src/services/slaService');
const { AppError, validateStateTransition } = require('../src/services/stateMachine');

describe('SLA Service & State Machine Unit Tests', () => {
  test('computes SLA deadlines accurately per severity', () => {
    const start = new Date('2026-01-01T10:00:00.000Z');
    expect(getSlaMinutesForSeverity('SEV1')).toBe(30);
    expect(computeSlaDeadline(start, 'SEV1').toISOString()).toBe(
      '2026-01-01T10:30:00.000Z'
    );
    expect(computeSlaDeadline(start, 'SEV2').toISOString()).toBe(
      '2026-01-01T12:00:00.000Z'
    );
  });

  test('detects SLA breach for open incidents past deadline and freezes for resolved incidents', () => {
    const deadline = new Date('2026-01-01T10:30:00.000Z');
    const openPastDue = {
      slaDeadline: deadline,
      resolvedAt: null,
    };
    const now = new Date('2026-01-01T10:45:00.000Z');
    const openEval = evaluateSlaStatus(openPastDue, now);
    expect(openEval.breached).toBe(true);
    expect(openEval.remainingMinutes).toBe(-15);

    const resolvedOnTime = {
      slaDeadline: deadline,
      resolvedAt: new Date('2026-01-01T10:20:00.000Z'),
    };
    const resolvedEval = evaluateSlaStatus(resolvedOnTime, now);
    expect(resolvedEval.breached).toBe(false);
    expect(resolvedEval.remainingMinutes).toBe(10);
  });

  test('computes MTTA, MTTR, and SLA compliance rate', () => {
    const base = new Date('2026-01-01T10:00:00.000Z');
    const incidents = [
      {
        status: 'RESOLVED',
        createdAt: base,
        acknowledgedAt: new Date('2026-01-01T10:05:00.000Z'),
        resolvedAt: new Date('2026-01-01T10:25:00.000Z'),
        slaDeadline: new Date('2026-01-01T10:30:00.000Z'),
      },
      {
        status: 'OPEN',
        createdAt: base,
        acknowledgedAt: null,
        resolvedAt: null,
        slaDeadline: new Date('2026-01-01T10:30:00.000Z'),
      },
    ];

    const metrics = computeReliabilityMetrics(
      incidents,
      new Date('2026-01-01T10:40:00.000Z')
    );
    expect(metrics.totalIncidents).toBe(2);
    expect(metrics.activeCount).toBe(1);
    expect(metrics.resolvedCount).toBe(1);
    expect(metrics.breachedCount).toBe(1);
    expect(metrics.slaComplianceRate).toBe(50);
    expect(metrics.avgMttaMinutes).toBe(5);
    expect(metrics.avgMttrMinutes).toBe(25);
  });

  test('enforces valid state transitions and requires postmortem before POSTMORTEM_COMPLETE', () => {
    expect(() => validateStateTransition('OPEN', 'INVESTIGATING', {})).not.toThrow();
    expect(() => validateStateTransition('OPEN', 'MITIGATED', {})).toThrow(AppError);
    expect(() =>
      validateStateTransition('RESOLVED', 'POSTMORTEM_COMPLETE', { postmortem: {} })
    ).toThrow(AppError);
    expect(() =>
      validateStateTransition('RESOLVED', 'POSTMORTEM_COMPLETE', {
        postmortem: { summary: 'Done', rootCause: 'Timeout bug' },
      })
    ).not.toThrow();
  });
});

