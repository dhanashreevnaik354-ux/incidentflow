const express = require('express');
const controller = require('../controllers/analyticsController');

const router = express.Router();

router.get('/', controller.getReliabilityAnalytics);

module.exports = router;

