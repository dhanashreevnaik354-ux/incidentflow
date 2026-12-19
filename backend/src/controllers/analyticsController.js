const Incident = require('../models/Incident');
const { computeReliabilityMetrics } = require('../services/slaService');

exports.getReliabilityAnalytics = async (req, res, next) => {
  try {
    const incidents = await Incident.find().lean();
    const summary = computeReliabilityMetrics(incidents);

    const bySeverity = await Incident.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const byService = await Incident.aggregate([
      { $group: { _id: '$service', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]);

    res.json({
      success: true,
      data: {
        summary,
        bySeverity,
        byService,
      },
    });
  } catch (err) {
    next(err);
  }
};

