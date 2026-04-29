const UserRepository = require('../repositories/userRepository');
const AuditLogRepository = require('../repositories/auditLogRepository');
const SecurityAlertRepository = require('../repositories/securityAlertRepository');
const RiskReportRepository = require('../repositories/riskReportRepository');
const AuditLogService = require('../services/auditLogService');
const SecurityWatcherService = require('../services/securityWatcherService');
const RiskScoringEngine = require('../services/riskScoringEngine');
const AlertService = require('../services/alertService');
const ApiResponse = require('../utils/apiResponse');
const logger = require('../utils/logger');
const { NotFoundError } = require('../utils/errorHandler');

const adminController = {
  async getLogs(req, res) {
    const {
      eventType, userId, email, role, ip, status,
      minRiskScore, startDate, endDate,
      limit = 100, skip = 0, sortBy = 'timestamp', sortOrder = -1
    } = req.query;

    const result = await AuditLogService.queryLogs({
      eventType, userId, email, role, ip, status,
      minRiskScore: minRiskScore ? parseInt(minRiskScore) : undefined,
      startDate, endDate,
      limit: parseInt(limit), skip: parseInt(skip), sortBy,
      sortOrder: parseInt(sortOrder)
    });

    return ApiResponse.success(res, {
      logs: result.logs, total: result.total,
      limit: parseInt(limit), skip: parseInt(skip)
    });
  },

  async getRecentLogs(req, res) {
    const limit = parseInt(req.query.limit) || 20;
    const result = await AuditLogService.getRecentLogs(limit);
    return ApiResponse.success(res, { logs: result.logs });
  },

  async getUserLogs(req, res) {
    const { userId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const result = await AuditLogService.getUserLogs(userId, limit);
    return ApiResponse.success(res, { logs: result.logs, total: result.total });
  },

  async getIPLogs(req, res) {
    const { ip } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const result = await AuditLogService.getLogsByIP(ip, limit);
    return ApiResponse.success(res, { logs: result.logs, total: result.total });
  },

  async getHighRiskLogs(req, res) {
    const minRiskScore = parseInt(req.query.minRiskScore) || 50;
    const limit = parseInt(req.query.limit) || 50;
    const result = await AuditLogService.getHighRiskEvents(minRiskScore, limit);
    return ApiResponse.success(res, { logs: result.logs, total: result.total });
  },

  async getLogStatistics(req, res) {
    const { startDate, endDate } = req.query;
    const stats = await AuditLogService.getEventStatistics(startDate, endDate);
    return ApiResponse.success(res, { statistics: stats });
  },

  async getUserActivity(req, res) {
    const { id } = req.params;
    
    // Validate admin has proper authorization level
    if (!['admin', 'ceo', 'cto'].includes(req.user.role)) {
      return ApiResponse.error(res, 'Insufficient permissions to view user activity', 403);
    }
    
    // Log this access for audit trail
    await AuditLogService.logEvent(
      { eventType: 'ADMIN_DATA_ACCESS', status: 'SUCCESS', riskScore: 0 },
      req,
      {
        action: 'USER_ACTIVITY_VIEW',
        targetUserId: id,
        accessedBy: req.user.email,
        accessedByUserId: req.user._id
      }
    );
    
    const user = await UserRepository.findById(id);
    if (!user) throw new NotFoundError('User');
    
    // Return only necessary fields - minimize sensitive data exposure
    return ApiResponse.success(res, {
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
        failedLoginAttempts: user.failedLoginAttempts,
        isLocked: user.isLocked()
      },
      // Provide summary instead of full login history
      loginHistorySummary: {
        totalLogins: user.loginHistory?.length || 0,
        lastLogin: user.loginHistory?.[user.loginHistory.length - 1] || null,
        uniqueIPs: [...new Set(user.loginHistory?.map(h => h.ip) || [])].length,
        recentFailedAttempts: user.loginHistory?.filter(h => !h.success && h.timestamp > new Date(Date.now() - 24 * 60 * 60 * 1000)).length || 0
      },
      trustedDevicesCount: user.trustedDevices?.length || 0,
      riskProfile: await RiskScoringEngine.getUserRiskProfile(id)
    });
  },

  async getSecurityAlerts(req, res) {
    const { severity, isResolved, limit = 50, skip = 0 } = req.query;
    const query = {};
    if (severity) query.severity = severity;
    if (isResolved !== undefined) query.isResolved = isResolved === 'true';

    const alerts = await SecurityAlertRepository.findWithFilters(query, parseInt(limit), parseInt(skip));
    const total = await SecurityAlertRepository.countByQuery(query);

    return ApiResponse.success(res, { alerts, total, limit: parseInt(limit), skip: parseInt(skip) });
  },

  async getUnresolvedAlerts(req, res) {
    const { severity } = req.query;
    const alerts = await SecurityWatcherService.getUnresolvedAlerts(severity);
    return ApiResponse.success(res, { alerts });
  },

  async resolveAlert(req, res) {
    const { alertId } = req.params;
    const { resolutionNotes } = req.body;
    const alert = await SecurityWatcherService.resolveAlert(alertId, req.user._id, resolutionNotes);
    return ApiResponse.success(res, { alert }, 'Alert resolved successfully');
  },

  async getAlertStatistics(req, res) {
    const { startDate, endDate } = req.query;
    const stats = await SecurityWatcherService.getSecurityStatistics(startDate, endDate);
    return ApiResponse.success(res, { statistics: stats });
  },

  async getRiskReport(req, res) {
    const { reportType = 'DAILY', startDate, endDate } = req.query;
    let start = startDate ? new Date(startDate) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    let end = endDate ? new Date(endDate) : new Date();

    const existingReport = await RiskReportRepository.findByTypeAndPeriod(reportType, start, end);
    if (existingReport) {
      return ApiResponse.success(res, { report: existingReport });
    }

    const report = await generateRiskReport(reportType, start, end, req.user._id);
    return ApiResponse.success(res, { report });
  },

  async blockIP(req, res) {
    const { ip, reason, duration = 24 } = req.body;

    await AuditLogService.logEvent(
      { eventType: 'IP_BLOCKED', status: 'BLOCKED', riskScore: 100 }, req,
      { blockedIP: ip, reason, duration, blockedBy: req.user.email, blockedByUserId: req.user._id }
    );

    await SecurityWatcherService.createSecurityAlert({
      alertType: 'IP_BLOCKED', severity: 'HIGH', actionTaken: 'IP_BLOCKED', ip,
      description: `IP ${ip} blocked by admin ${req.user.email}. Reason: ${reason}`,
      details: { reason, duration, blockedBy: req.user.email }
    });

    logger.info('IP blocked', { ip, reason, blockedBy: req.user.email });
    return ApiResponse.success(res, {}, `IP ${ip} blocked successfully for ${duration} hours`);
  },

  async unblockIP(req, res) {
    const { ip, reason } = req.body;

    await AuditLogService.logEvent(
      { eventType: 'ADMIN_ACTION', status: 'SUCCESS' }, req,
      { action: 'IP_UNBLOCKED', unblockedIP: ip, reason, unblockedBy: req.user.email, unblockedByUserId: req.user._id }
    );

    logger.info('IP unblocked', { ip, reason, unblockedBy: req.user.email });
    return ApiResponse.success(res, {}, `IP ${ip} unblocked successfully`);
  },

  async unlockUser(req, res) {
    const { userId, reason } = req.body;
    const user = await UserRepository.unlockAccount(userId);
    if (!user) throw new NotFoundError('User');

    await AuditLogService.logAccountUnlocked(user, req.user, req);
    await AlertService.sendUserNotification(userId, 'Account Unlocked',
      `<p>Your account has been unlocked by an administrator.</p><p>If you did not request this, please contact support immediately.</p>`
    );

    logger.info('User unlocked', { userId, unlockedBy: req.user.email });
    return ApiResponse.success(res, {}, 'User account unlocked successfully');
  },

  async lockUser(req, res) {
    const { userId, reason } = req.body;
    const user = await UserRepository.lockAccount(userId);
    if (!user) throw new NotFoundError('User');

    await AuditLogService.logAccountLocked(user, req, reason || 'Locked by admin');
    await AlertService.sendAccountLockedNotification(user, reason || 'Locked by administrator');

    logger.info('User locked', { userId, lockedBy: req.user.email });
    return ApiResponse.success(res, {}, 'User account locked successfully');
  },

  async getUserRiskProfile(req, res) {
    const { id } = req.params;
    const riskProfile = await RiskScoringEngine.getUserRiskProfile(id);
    return ApiResponse.success(res, { riskProfile });
  },

  async getIPRiskProfile(req, res) {
    const { ip } = req.params;
    const riskProfile = await RiskScoringEngine.getIPRiskProfile(ip);
    return ApiResponse.success(res, { riskProfile });
  },

  async getDashboard(req, res) {
    const now = new Date();
    const last24h = new Date(now - 24 * 60 * 60 * 1000);
    const last7d = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [totalUsers, activeUsers, lockedAccounts] = await Promise.all([
      UserRepository.countDocuments(),
      UserRepository.findActiveUsers(last24h),
      UserRepository.findLockedAccounts(now)
    ]);

    const AuditLog = require('../models/AuditLog');
    const SecurityAlert = require('../models/SecurityAlert');

    const [totalLogs, logsLast24h, failedLoginsLast24h, totalAlerts, unresolvedAlerts, criticalAlerts] = await Promise.all([
      AuditLogRepository.countDocuments(),
      AuditLogRepository.countDocuments({ timestamp: { $gte: last24h } }),
      AuditLogRepository.countDocuments({ eventType: 'LOGIN_FAILED', timestamp: { $gte: last24h } }),
      SecurityAlertRepository.countByQuery(),
      SecurityAlertRepository.countUnresolved(),
      SecurityAlertRepository.countCritical()
    ]);

    const [highRiskEvents, recentAlerts, topRiskyIPs] = await Promise.all([
      AuditLogRepository.findHighRisk(50, 10, { timestamp: { $gte: last24h } }),
      SecurityAlertRepository.findRecentUnresolved(10),
      AuditLogRepository.aggregate([
        { $match: { timestamp: { $gte: last7d } } },
        { $group: { _id: '$ip', count: { $sum: 1 }, failedCount: { $sum: { $cond: [{ $eq: ['$eventType', 'LOGIN_FAILED'] }, 1, 0] } } } },
        { $sort: { failedCount: -1 } },
        { $limit: 10 }
      ])
    ]);

    return ApiResponse.success(res, {
      dashboard: {
        users: { total: totalUsers, active: activeUsers, locked: lockedAccounts },
        logs: { total: totalLogs, last24h: logsLast24h, failedLoginsLast24h },
        alerts: { total: totalAlerts, unresolved: unresolvedAlerts, critical: criticalAlerts },
        highRiskEvents, recentAlerts, topRiskyIPs
      }
    });
  }
};

async function generateRiskReport(reportType, startDate, endDate, generatedBy) {
  const AuditLog = require('../models/AuditLog');
  const SecurityAlert = require('../models/SecurityAlert');

  const matchStage = { timestamp: { $gte: startDate, $lte: endDate } };

  const totalEvents = await AuditLog.countDocuments(matchStage);
  const successfulLogins = await AuditLog.countDocuments({ ...matchStage, eventType: 'LOGIN_SUCCESS' });
  const failedLogins = await AuditLog.countDocuments({ ...matchStage, eventType: 'LOGIN_FAILED' });
  const suspiciousLogins = await AuditLog.countDocuments({ ...matchStage, eventType: 'SUSPICIOUS_LOGIN' });

  const securityAlerts = await SecurityAlert.aggregate([
    { $match: { timestamp: { $gte: startDate, $lte: endDate } } },
    { $group: { _id: '$severity', count: { $sum: 1 } } }
  ]);

  const alertStats = { total: 0, critical: 0, high: 0, medium: 0, low: 0 };
  securityAlerts.forEach(alert => {
    alertStats.total += alert.count;
    alertStats[alert._id.toLowerCase()] = alert.count;
  });

  const eventBreakdown = await AuditLog.aggregate([
    { $match: matchStage },
    { $group: { _id: '$eventType', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  const byType = eventBreakdown.map(eb => ({
    eventType: eb._id, count: eb.count,
    percentage: ((eb.count / totalEvents) * 100).toFixed(2)
  }));

  const geoDistribution = await AuditLog.aggregate([
    { $match: { ...matchStage, 'location.country': { $exists: true } } },
    {
      $group: {
        _id: { country: '$location.country', city: '$location.city' },
        eventCount: { $sum: 1 },
        failedAttempts: { $sum: { $cond: [{ $eq: ['$eventType', 'LOGIN_FAILED'] }, 1, 0] } }
      }
    },
    { $sort: { eventCount: -1 } },
    { $limit: 20 }
  ]);

  const geographicDistribution = geoDistribution.map(geo => ({
    country: geo._id.country, city: geo._id.city,
    eventCount: geo.eventCount, failedAttempts: geo.failedAttempts
  }));

  const report = await RiskReportRepository.create({
    reportType,
    period: { startDate, endDate },
    summary: {
      totalEvents, successfulLogins, failedLogins, suspiciousLogins,
      blockedIPs: 0,
      lockedAccounts: await UserRepository.countDocuments({ lockUntil: { $gte: startDate, $lte: endDate } }),
      highRiskUsers: 0,
      securityAlerts: alertStats
    },
    eventBreakdown: { byType },
    geographicDistribution,
    generatedBy
  });

  return report;
}

module.exports = adminController;
