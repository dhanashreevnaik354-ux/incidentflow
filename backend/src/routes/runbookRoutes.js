const express = require('express');
const { z } = require('zod');
const { SEVERITIES } = require('../config/constants');
const { validateBody } = require('../middleware/validate');
const controller = require('../controllers/runbookController');

const router = express.Router();

const createRunbookSchema = z.object({
  title: z.string().trim().min(3).max(120),
  service: z.string().trim().min(2).max(80),
  recommendedSeverity: z.enum(SEVERITIES).optional(),
  description: z.string().trim().max(500).optional(),
  steps: z.array(z.string().trim().min(3).max(200)).min(1).max(20),
});

router.get('/', controller.listRunbooks);
router.post('/', validateBody(createRunbookSchema), controller.createRunbook);
router.delete('/:id', controller.deleteRunbook);

module.exports = router;

