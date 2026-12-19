const express = require('express');
const { z } = require('zod');
const { SEVERITIES, INCIDENT_STATUSES } = require('../config/constants');
const { validateBody } = require('../middleware/validate');
const controller = require('../controllers/incidentController');

const router = express.Router();

const createIncidentSchema = z.object({
  title: z.string().trim().min(4).max(140),
  description: z.string().trim().min(10).max(3000),
  service: z.string().trim().min(2).max(80),
  severity: z.enum(SEVERITIES),
  commander: z.string().trim().min(2).max(80),
  runbookId: z.string().trim().optional().nullable(),
});

const statusTransitionSchema = z.object({
  status: z.enum(INCIDENT_STATUSES),
  actor: z.string().trim().min(2).max(80),
  note: z.string().trim().max(500).optional(),
});

const timelineEventSchema = z.object({
  type: z.enum(['COMMENT', 'ACTION_TAKEN']).optional(),
  author: z.string().trim().min(2).max(80),
  message: z.string().trim().min(2).max(1000),
});

const attachRunbookSchema = z.object({
  runbookId: z.string().trim().min(1),
  actor: z.string().trim().min(2).max(80),
});

const toggleStepSchema = z.object({
  completed: z.boolean(),
  actor: z.string().trim().min(2).max(80),
});

const postmortemSchema = z.object({
  summary: z.string().trim().min(5).max(2000),
  rootCause: z.string().trim().min(5).max(2000),
  impact: z.string().trim().max(1000).optional(),
  actionItems: z.array(z.string().trim().min(2).max(300)).max(20).optional(),
  actor: z.string().trim().min(2).max(80),
});

router.get('/', controller.listIncidents);
router.post('/', validateBody(createIncidentSchema), controller.createIncident);
router.get('/:id', controller.getIncidentById);
router.patch(
  '/:id/status',
  validateBody(statusTransitionSchema),
  controller.transitionIncidentStatus
);
router.post(
  '/:id/timeline',
  validateBody(timelineEventSchema),
  controller.addTimelineEvent
);
router.post(
  '/:id/runbook',
  validateBody(attachRunbookSchema),
  controller.attachRunbook
);
router.patch(
  '/:id/runbook/steps/:stepId',
  validateBody(toggleStepSchema),
  controller.toggleRunbookStep
);
router.put(
  '/:id/postmortem',
  validateBody(postmortemSchema),
  controller.savePostmortem
);
router.delete('/:id', controller.deleteIncident);

module.exports = router;

