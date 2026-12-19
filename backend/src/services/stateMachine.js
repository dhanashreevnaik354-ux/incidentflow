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
  if (currentStatus === nextStatus) {
    throw new AppError(`Incident is already in ${currentStatus} status.`, 400);
  }

  const allowedNext = VALID_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new AppError(
      `Invalid status transition from ${currentStatus} to ${nextStatus}. Allowed: ${
        allowedNext.length ? allowedNext.join(', ') : 'none (terminal state)'
      }.`,
      409
    );
  }

  if (nextStatus === 'POSTMORTEM_COMPLETE') {
    const pm = incident?.postmortem;
    if (!pm || !pm.summary?.trim() || !pm.rootCause?.trim()) {
      throw new AppError(
        'Cannot mark POSTMORTEM_COMPLETE without saving postmortem summary and root cause.',
        400
      );
    }
  }
}

module.exports = { AppError, validateStateTransition };

