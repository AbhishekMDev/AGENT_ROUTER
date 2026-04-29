const { ValidationError } = require('../utils/errorHandler');

const cookieValidator = {
  validateTrackEvent(req, res, next) {
    const { event } = req.body;
    if (!event) {
      throw new ValidationError('Event name is required');
    }
    next();
  }
};

module.exports = cookieValidator;
