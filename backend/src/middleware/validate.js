const { AppError } = require('../services/stateMachine');

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError('Input validation failed.', 400, details));
    }
    req.body = result.data;
    return next();
  };
}

module.exports = { validateBody };

