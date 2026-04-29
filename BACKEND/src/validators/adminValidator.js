const { ValidationError } = require('../utils/errorHandler');

const adminValidator = {
  validateBlockIP(req, res, next) {
    const { ip } = req.body;
    if (!ip) {
      throw new ValidationError('IP address is required');
    }
    next();
  },

  validateUnlockUser(req, res, next) {
    const { userId } = req.body;
    if (!userId) {
      throw new ValidationError('User ID is required');
    }
    next();
  },

  validateLockUser(req, res, next) {
    const { userId } = req.body;
    if (!userId) {
      throw new ValidationError('User ID is required');
    }
    next();
  }
};

module.exports = adminValidator;
