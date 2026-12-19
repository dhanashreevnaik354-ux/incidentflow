const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('IncidentFlow REST API Integration Tests', () => {
  let runbookId;
  let incidentId;

  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('POST /api/runbooks creates a runbook and validates input', async () => {
    const invalidRes = await request(app).post('/api/runbooks').send({
      title: 'A',
      service: 'api',
      steps: [],
    });
    expect(invalidRes.status).toBe(400);

    const validRes = await request(app)
      .post('/api/runbooks')
      .send({
        title: 'Redis Cache Eviction Spike',
        service: 'cache-cluster',
        recommendedSeverity: 'SEV2',
        steps: ['Check memory fragmentation', 'Verify eviction policy'],
      });

    expect(validRes.status).toBe(201);
    expect(validRes.body.data.steps).toHaveLength(2);
    runbookId = validRes.body.data._id;
  });

  test('Full incident lifecycle: create -> investigate -> runbook step -> resolve -> postmortem', async () => {
    const createRes = await request(app).post('/api/incidents').send({
      title: 'Cache eviction causing session drops',
      description: 'Users are logged out every 5 minutes in eu-west-1.',
      service: 'cache-cluster',
      severity: 'SEV2',
      commander: 'Dhanashree Naik',
      runbookId,
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.incidentKey).toBe('INC-1001');
    expect(createRes.body.data.runbookChecklist).toHaveLength(2);
    incidentId = createRes.body.data._id;

    // Invalid transition OPEN -> MITIGATED should fail with 409
    const badTransition = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: 'MITIGATED', actor: 'Dhanashree Naik' });
    expect(badTransition.status).toBe(409);

    // Valid transition OPEN -> INVESTIGATING
    const invRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: 'INVESTIGATING', actor: 'Dhanashree Naik' });
    expect(invRes.status).toBe(200);
    expect(invRes.body.data.acknowledgedAt).toBeTruthy();

    // Toggle first runbook step
    const stepId = createRes.body.data.runbookChecklist[0].stepId;
    const stepRes = await request(app)
      .patch(`/api/incidents/${incidentId}/runbook/steps/${stepId}`)
      .send({ completed: true, actor: 'Dhanashree Naik' });
    expect(stepRes.status).toBe(200);
    expect(stepRes.body.data.runbookChecklist[0].completed).toBe(true);

    // Resolve incident
    const resolveRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: 'RESOLVED', actor: 'Dhanashree Naik' });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.resolvedAt).toBeTruthy();

    // Save postmortem & complete
    const pmRes = await request(app)
      .put(`/api/incidents/${incidentId}/postmortem`)
      .send({
        summary: 'Cache cluster hit 100% memory due to unbounded session keys.',
        rootCause: 'Missing TTL on anonymous cart keys.',
        impact: '12% of active sessions dropped for 18 minutes.',
        actionItems: ['Add 24h TTL to anonymous cart keys'],
        actor: 'Dhanashree Naik',
      });
    expect(pmRes.status).toBe(200);

    const completeRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: 'POSTMORTEM_COMPLETE', actor: 'Dhanashree Naik' });
    expect(completeRes.status).toBe(200);

    // Verify timeline and analytics
    const detailRes = await request(app).get(`/api/incidents/${incidentId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.timeline.length).toBeGreaterThanOrEqual(5);

    const analyticsRes = await request(app).get('/api/analytics');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.summary.totalIncidents).toBe(1);
    expect(analyticsRes.body.data.summary.resolvedCount).toBe(1);
  });
});

