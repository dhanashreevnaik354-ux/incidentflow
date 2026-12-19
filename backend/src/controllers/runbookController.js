const Runbook = require('../models/Runbook');
const { AppError } = require('../services/stateMachine');

exports.listRunbooks = async (req, res, next) => {
  try {
    const runbooks = await Runbook.find().sort({ createdAt: -1 });
    res.json({ success: true, data: runbooks });
  } catch (err) {
    next(err);
  }
};

exports.createRunbook = async (req, res, next) => {
  try {
    const { title, service, recommendedSeverity, description, steps } = req.body;
    const normalizedSteps = steps.map((label, idx) => ({
      stepId: `step-${Date.now()}-${idx + 1}`,
      label: label.trim(),
    }));

    const runbook = await Runbook.create({
      title,
      service,
      recommendedSeverity,
      description,
      steps: normalizedSteps,
    });

    res.status(201).json({ success: true, data: runbook });
  } catch (err) {
    next(err);
  }
};

exports.deleteRunbook = async (req, res, next) => {
  try {
    const deleted = await Runbook.findByIdAndDelete(req.params.id);
    if (!deleted) {
      throw new AppError('Runbook not found.', 404);
    }
    res.json({ success: true, data: { deletedId: req.params.id } });
  } catch (err) {
    next(err);
  }
};

