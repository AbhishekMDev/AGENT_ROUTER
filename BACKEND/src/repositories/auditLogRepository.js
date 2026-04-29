const AuditLog = require('../models/AuditLog');

class AuditLogRepository {
  static async findWithFilters(query = {}, sort = { timestamp: -1 }, limit = 100, skip = 0) {
    return AuditLog.find(query)
      .sort(sort)
      .limit(limit)
      .skip(skip);
  }

  static async countByQuery(query = {}) {
    return AuditLog.countDocuments(query);
  }

  static async aggregate(pipeline) {
    return AuditLog.aggregate(pipeline);
  }

  static async countDocuments(query = {}) {
    return AuditLog.countDocuments(query);
  }

  static async findByUserId(userId, limit = 100) {
    return AuditLog.find({ userId })
      .sort({ timestamp: -1 })
      .limit(limit);
  }

  static async findByIP(ip, limit = 50) {
    return AuditLog.find({ ip })
      .sort({ timestamp: -1 })
      .limit(limit);
  }

  static async findHighRisk(minRiskScore = 50, limit = 50) {
    return AuditLog.find({ riskScore: { $gte: minRiskScore } })
      .sort({ timestamp: -1 })
      .limit(limit);
  }
}

module.exports = AuditLogRepository;
