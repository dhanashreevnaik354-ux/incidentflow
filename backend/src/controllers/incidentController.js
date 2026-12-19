const Incident = require('../models/Incident');
const TimelineEvent = require('../models/TimelineEvent');
const Runbook = require('../models/Runbook');
const {
  computeSlaDeadline,
  evaluateSlaStatus,
  getSlaMinutesForSeverity,
} = require('../services/slaService');
const { AppError, validateStateTransition } = require('../services/stateMachine');

function formatIncidentResponse(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    ...obj,
    sla: evaluateSlaStatus(obj),
  };
}

async function generateIncidentKey() {
  const latest = await Incident.findOne().sort({ createdAt: -1 }).select('incidentKey');
  if (!latest || !latest.incidentKey) {
    return 'INC-1001';
  }
  const match = latest.incidentKey.match(/INC-(\d+)/);
  const nextNum = match ? parseInt(match[1], 10) + 1 : 1001;
  return `INC-${nextNum}`;
}

exports.listIncidents = async (req, res, next) => {
  try {
    const { status, severity, service, search } = req.query;
    const filter = {};
    if (status && status !== 'ALL') filter.status = status;
    if (severity && severity !== 'ALL') filter.severity = severity;
    if (service && service !== 'ALL') filter.service = service;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { incidentKey: regex }, { service: regex }];
    }

    const incidents = await Incident.find(filter).sort({ createdAt: -1 });
    res.json({
      success: true,
      data: incidents.map(formatIncidentResponse),
    });
  } catch (err) {
    next(err);
  }
};

exports.getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found.', 404);
    }

    const timeline = await TimelineEvent.find({ incidentId: incident._id }).sort({
      createdAt: 1,
    });

    res.json({
      success: true,
      data: {
        ...formatIncidentResponse(incident),
        timeline,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.createIncident = async (req, res, next) => {
  try {
    const { title, description, service, severity, commander, runbookId } = req.body;
    const now = new Date();
    const slaTargetMinutes = getSlaMinutesForSeverity(severity);
    const slaDeadline = computeSlaDeadline(now, severity);
    const incidentKey = await generateIncidentKey();

    let attachedRunbookId = null;
    let attachedRunbookTitle = null;
    let runbookChecklist = [];

    if (runbookId) {
      const runbook = await Runbook.findById(runbookId);
      if (!runbook) {
        throw new AppError('Selected runbook not found.', 404);
      }
      attachedRunbookId = runbook._id;
      attachedRunbookTitle = runbook.title;
      runbookChecklist = runbook.steps.map((s) => ({
        stepId: s.stepId,
        label: s.label,
        completed: false,
      }));
    }

    const incident = await Incident.create({
      incidentKey,
      title,
      description,
      service,
      severity,
      status: 'OPEN',
      commander,
      slaTargetMinutes,
      slaDeadline,
      attachedRunbookId,
      attachedRunbookTitle,
      runbookChecklist,
    });

    await TimelineEvent.create({
      incidentId: incident._id,
      type: 'CREATED',
      author: commander,
      message: `Incident ${incidentKey} opened with severity ${severity} (SLA target: ${slaTargetMinutes}m).`,
    });

    if (attachedRunbookTitle) {
      await TimelineEvent.create({
        incidentId: incident._id,
        type: 'RUNBOOK_ATTACHED',
        author: commander,
        message: `Attached runbook "${attachedRunbookTitle}".`,
      });
    }

    res.status(201).json({
      success: true,
      data: formatIncidentResponse(incident),
    });
  } catch (err) {
    next(err);
  }
};

exports.transitionIncidentStatus = async (req, res, next) => {
  try {
    const { status: nextStatus, actor, note } = req.body;
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found.', 404);
    }

    const previousStatus = incident.status;
    validateStateTransition(previousStatus, nextStatus, incident);

    const now = new Date();
    incident.status = nextStatus;

    if (!incident.acknowledgedAt && nextStatus !== 'OPEN') {
      incident.acknowledgedAt = now;
    }

    if (nextStatus === 'RESOLVED') {
      incident.resolvedAt = now;
    } else if (previousStatus === 'RESOLVED' && nextStatus === 'INVESTIGATING') {
      incident.resolvedAt = null;
    }

    if (nextStatus === 'POSTMORTEM_COMPLETE') {
      incident.postmortem.completedAt = now;
    }

    await incident.save();

    await TimelineEvent.create({
      incidentId: incident._id,
      type: 'STATUS_CHANGE',
      author: actor,
      message: `Transitioned status from ${previousStatus} to ${nextStatus}.${
        note ? ` Note: ${note}` : ''
      }`,
      metadata: { from: previousStatus, to: nextStatus },
    });

    res.json({
      success: true,
      data: formatIncidentResponse(incident),
    });
  } catch (err) {
    next(err);
  }
};

exports.addTimelineEvent = async (req, res, next) => {
  try {
    const { type, author, message } = req.body;
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found.', 404);
    }

    const event = await TimelineEvent.create({
      incidentId: incident._id,
      type: type || 'COMMENT',
      author,
      message,
    });

    res.status(201).json({
      success: true,
      data: event,
    });
  } catch (err) {
    next(err);
  }
};

exports.attachRunbook = async (req, res, next) => {
  try {
    const { runbookId, actor } = req.body;
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found.', 404);
    }

    const runbook = await Runbook.findById(runbookId);
    if (!runbook) {
      throw new AppError('Runbook not found.', 404);
    }

    incident.attachedRunbookId = runbook._id;
    incident.attachedRunbookTitle = runbook.title;
    incident.runbookChecklist = runbook.steps.map((s) => ({
      stepId: s.stepId,
      label: s.label,
      completed: false,
    }));

    await incident.save();

    await TimelineEvent.create({
      incidentId: incident._id,
      type: 'RUNBOOK_ATTACHED',
      author: actor,
      message: `Attached runbook "${runbook.title}".`,
    });

    res.json({
      success: true,
      data: formatIncidentResponse(incident),
    });
  } catch (err) {
    next(err);
  }
};

exports.toggleRunbookStep = async (req, res, next) => {
  try {
    const { stepId } = req.params;
    const { completed, actor } = req.body;
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found.', 404);
    }

    const step = incident.runbookChecklist.find((s) => s.stepId === stepId);
    if (!step) {
      throw new AppError(`Runbook step "${stepId}" not found on this incident.`, 404);
    }

    step.completed = Boolean(completed);
    step.completedBy = completed ? actor : null;
    step.completedAt = completed ? new Date() : null;

    await incident.save();

    await TimelineEvent.create({
      incidentId: incident._id,
      type: 'RUNBOOK_STEP_TOGGLED',
      author: actor,
      message: `${completed ? 'Completed' : 'Reopened'} runbook step: "${step.label}".`,
    });

    res.json({
      success: true,
      data: formatIncidentResponse(incident),
    });
  } catch (err) {
    next(err);
  }
};

exports.savePostmortem = async (req, res, next) => {
  try {
    const { summary, rootCause, impact, actionItems, actor } = req.body;
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found.', 404);
    }

    incident.postmortem = {
      ...incident.postmortem.toObject(),
      summary,
      rootCause,
      impact: impact || '',
      actionItems: actionItems || [],
    };

    await incident.save();

    await TimelineEvent.create({
      incidentId: incident._id,
      type: 'POSTMORTEM_SAVED',
      author: actor,
      message: 'Updated incident postmortem analysis and action items.',
    });

    res.json({
      success: true,
      data: formatIncidentResponse(incident),
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      throw new AppError('Incident not found.', 404);
    }
    await TimelineEvent.deleteMany({ incidentId: incident._id });
    res.json({ success: true, data: { deletedId: req.params.id } });
  } catch (err) {
    next(err);
  }
};

