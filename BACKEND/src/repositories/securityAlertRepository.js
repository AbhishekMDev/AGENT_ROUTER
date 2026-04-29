const SecurityAlert = require('../models/SecurityAlert');

class SecurityAlertRepository {
  static async findWithFilters(query = {}, limit = 50, skip = 0) {
    return SecurityAlert.find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip)
      .populate('userId', 'firstName lastName email role')
      .populate('resolvedBy', 'firstName lastName email');
  }

  static async countByQuery(query = {}) {
    return SecurityAlert.countDocuments(query);
  }

  static async countUnresolved() {
    return SecurityAlert.countDocuments({ isResolved: false });
  }

  static async countCritical() {
    return SecurityAlert.countDocuments({ severity: 'CRITICAL', isResolved: false });
  }

  static async findRecentUnresolved(limit = 10) {
    return SecurityAlert.find({ isResolved: false })
      .sort({ timestamp: -1 })
      .limit(limit)
      .populate('userId', 'firstName lastName email');
  }

  static async aggregate(pipeline) {
    return SecurityAlert.aggregate(pipeline);
  }
}

module.exports = SecurityAlertRepository;
