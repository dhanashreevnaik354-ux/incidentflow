const { VALID_TRANSITIONS } = require('../config/constants');

class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

function validateStateTransition(currentStatus, nextStatus, incident) {
  const normalizedCurrent = String(currentStatus || '').trim().toUpperCase();
  const normalizedNext = String(nextStatus || '').trim().toUpperCase();

  if (normalizedCurrent === normalizedNext) {
    throw new AppError(`Incident is already in ${normalizedCurrent} status.`, 400);
  }

  const allowedNext = VALID_TRANSITIONS[normalizedCurrent] || [];
  if (!allowedNext.includes(normalizedNext)) {
    throw new AppError(
      `Invalid status transition from ${normalizedCurrent} to ${normalizedNext}. Allowed: ${
        allowedNext.length ? allowedNext.join(', ') : 'none (terminal state)'
      }.`,
      409
    );
  }

  if (normalizedNext === 'POSTMORTEM_COMPLETE') {
    if (!incident || !incident.postmortem) {
      throw new AppError(
        'Cannot mark POSTMORTEM_COMPLETE without saving postmortem summary and root cause.',
        400
      );
    }
    const pm = incident.postmortem;
    if (!pm.summary?.trim() || !pm.rootCause?.trim()) {
      throw new AppError(
        'Cannot mark POSTMORTEM_COMPLETE without saving postmortem summary and root cause.',
        400
      );
    }
  }
}

module.exports = { AppError, validateStateTransition };

