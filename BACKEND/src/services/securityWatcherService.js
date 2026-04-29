const AuditLog = require('../models/AuditLog');
const SecurityAlert = require('../models/SecurityAlert');
const AuditLogService = require('./auditLogService');
const SentryService = require('./sentryService');

class SecurityWatcherService {
  constructor() {
    this.rules = [
      this.checkBruteForce,
      this.checkIPCountryChange,
      this.checkMultipleAccountsSameDevice,
      this.checkCaptchaBypass,
      this.checkFailedLoginSpike,
      this.checkUnusualTimeActivity,
      this.checkPrivilegeEscalation,
      this.checkMultipleFailedLogins
    ];
  }

  /**
   * Process an audit log and check against security rules
   */
  async processAuditLog(auditLog) {
    const alerts = [];

    for (const rule of this.rules) {
      try {
        const alert = await rule.call(this, auditLog);
        if (alert) {
          alerts.push(alert);
        }
      } catch (error) {
        console.error(`Error in security rule: ${rule.name}`, error);
        SentryService.captureException(error, {
          tags: { category: 'security-watcher', rule: rule.name }
        });
      }
    }

    // Create security alerts for triggered rules
    for (const alert of alerts) {
      await this.createSecurityAlert(alert);
    }

    return alerts;
  }

  /**
   * Rule: Check for brute force (5+ failed logins from same IP)
   */
  async checkBruteForce(auditLog) {
    if (auditLog.eventType !== 'LOGIN_FAILED') {
      return null;
    }

    const timeWindow = 15 * 60 * 1000; // 15 minutes
    const threshold = 5;

    const failedLogins = await AuditLog.countDocuments({
      ip: auditLog.ip,
      eventType: 'LOGIN_FAILED',
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });

    if (failedLogins >= threshold) {
      return {
        alertType: 'BRUTE_FORCE_DETECTED',
        severity: 'HIGH',
        actionTaken: 'IP_BLOCKED',
        ip: auditLog.ip,
        description: `Brute force attack detected from IP ${auditLog.ip}. ${failedLogins} failed login attempts in 15 minutes.`,
        details: {
          failedLoginCount: failedLogins,
          timeWindow: '15 minutes',
          threshold
        },
        relatedAuditLogs: [auditLog._id]
      };
    }

    return null;
  }

  /**
   * Rule: Check for IP country change
   */
  async checkIPCountryChange(auditLog) {
    if (auditLog.eventType !== 'LOGIN_SUCCESS' || !auditLog.userId) {
      return null;
    }

    const previousLogins = await AuditLog.find({
      userId: auditLog.userId,
      eventType: 'LOGIN_SUCCESS',
      timestamp: { $lt: auditLog.timestamp }
    }).sort({ timestamp: -1 }).limit(10);

    if (previousLogins.length === 0) {
      return null;
    }

    const previousCountry = previousLogins[0].location?.country;
    const currentCountry = auditLog.location?.country;

    if (previousCountry && currentCountry && previousCountry !== currentCountry) {
      return {
        alertType: 'IP_COUNTRY_CHANGE',
        severity: 'MEDIUM',
        actionTaken: 'USER_NOTIFIED',
        userId: auditLog.userId,
        email: auditLog.email,
        ip: auditLog.ip,
        description: `User ${auditLog.email} logged in from a different country: ${currentCountry} (previous: ${previousCountry})`,
        details: {
          previousCountry,
          currentCountry,
          previousIP: previousLogins[0].ip,
          currentIP: auditLog.ip
        },
        relatedAuditLogs: [auditLog._id, previousLogins[0]._id]
      };
    }

    return null;
  }

  /**
   * Rule: Check for multiple accounts using same device
   */
  async checkMultipleAccountsSameDevice(auditLog) {
    if (auditLog.eventType !== 'LOGIN_SUCCESS' || !auditLog.deviceFingerprint) {
      return null;
    }

    const timeWindow = 24 * 60 * 60 * 1000; // 24 hours
    const threshold = 5;

    const uniqueUsers = await AuditLog.distinct('userId', {
      deviceFingerprint: auditLog.deviceFingerprint,
      eventType: 'LOGIN_SUCCESS',
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });

    if (uniqueUsers.length >= threshold) {
      return {
        alertType: 'MULTIPLE_ACCOUNTS_SAME_DEVICE',
        severity: 'MEDIUM',
        actionTaken: 'ALERT_SENT',
        deviceFingerprint: auditLog.deviceFingerprint,
        description: `${uniqueUsers.length} different accounts logged in from the same device in 24 hours`,
        details: {
          uniqueUserCount: uniqueUsers.length,
          timeWindow: '24 hours',
          threshold
        },
        relatedAuditLogs: [auditLog._id]
      };
    }

    return null;
  }

  /**
   * Rule: Check for CAPTCHA bypass attempts
   */
  async checkCaptchaBypass(auditLog) {
    if (auditLog.eventType !== 'CAPTCHA_FAILED') {
      return null;
    }

    const timeWindow = 5 * 60 * 1000; // 5 minutes
    const threshold = 10;

    const failedCaptchas = await AuditLog.countDocuments({
      ip: auditLog.ip,
      eventType: 'CAPTCHA_FAILED',
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });

    if (failedCaptchas >= threshold) {
      return {
        alertType: 'CAPTCHA_BYPASS_ATTEMPT',
        severity: 'HIGH',
        actionTaken: 'IP_BLOCKED',
        ip: auditLog.ip,
        description: `CAPTCHA bypass attempt detected from IP ${auditLog.ip}. ${failedCaptchas} failed CAPTCHA attempts in 5 minutes.`,
        details: {
          failedCaptchaCount: failedCaptchas,
          timeWindow: '5 minutes',
          threshold
        },
        relatedAuditLogs: [auditLog._id]
      };
    }

    return null;
  }

  /**
   * Rule: Check for failed login spike
   */
  async checkFailedLoginSpike(auditLog) {
    if (auditLog.eventType !== 'LOGIN_FAILED') {
      return null;
    }

    const timeWindow = 60 * 1000; // 1 minute
    const threshold = 10;

    const failedLogins = await AuditLog.countDocuments({
      eventType: 'LOGIN_FAILED',
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });

    if (failedLogins >= threshold) {
      SentryService.captureLoginFailureSpike(failedLogins, timeWindow);
      
      return {
        alertType: 'RATE_LIMIT_EXCEEDED',
        severity: 'HIGH',
        actionTaken: 'ALERT_SENT',
        description: `Failed login spike detected: ${failedLogins} failures in 1 minute`,
        details: {
          failedLoginCount: failedLogins,
          timeWindow: '1 minute',
          threshold
        },
        relatedAuditLogs: [auditLog._id]
      };
    }

    return null;
  }

  /**
   * Rule: Check for unusual time activity
   */
  async checkUnusualTimeActivity(auditLog) {
    if (auditLog.eventType !== 'LOGIN_SUCCESS' || !auditLog.userId) {
      return null;
    }

    const hour = new Date(auditLog.timestamp).getHours();
    const unusualHours = [0, 1, 2, 3, 4, 5, 22, 23]; // Late night/early morning

    if (!unusualHours.includes(hour)) {
      return null;
    }

    // Check if user has history of logging in at unusual hours
    const previousLogins = await AuditLog.find({
      userId: auditLog.userId,
      eventType: 'LOGIN_SUCCESS'
    }).sort({ timestamp: -1 }).limit(50);

    const unusualHourLogins = previousLogins.filter(log => {
      const logHour = new Date(log.timestamp).getHours();
      return unusualHours.includes(logHour);
    });

    const unusualRatio = unusualHourLogins.length / previousLogins.length;

    if (unusualRatio < 0.1) {
      // Less than 10% of logins are at unusual hours
      return {
        alertType: 'UNUSUAL_ACTIVITY',
        severity: 'LOW',
        actionTaken: 'USER_NOTIFIED',
        userId: auditLog.userId,
        email: auditLog.email,
        description: `User ${auditLog.email} logged in at unusual hour: ${hour}:00`,
        details: {
          loginHour: hour,
          unusualRatio: unusualRatio.toFixed(2),
          previousUnusualLogins: unusualHourLogins.length,
          totalPreviousLogins: previousLogins.length
        },
        relatedAuditLogs: [auditLog._id]
      };
    }

    return null;
  }

  /**
   * Rule: Check for privilege escalation
   */
  async checkPrivilegeEscalation(auditLog) {
    if (auditLog.eventType !== 'ROLE_UPDATE') {
      return null;
    }

    const previousRole = auditLog.metadata?.previousRole;
    const newRole = auditLog.metadata?.newRole;

    if (!previousRole || !newRole) {
      return null;
    }

    const privilegedRoles = ['admin', 'ceo', 'cto', 'cfo', 'coo'];
    const wasPrivileged = privilegedRoles.includes(previousRole);
    const isPrivileged = privilegedRoles.includes(newRole);

    if (!wasPrivileged && isPrivileged) {
      return {
        alertType: 'PRIVILEGE_ESCALATION',
        severity: 'HIGH',
        actionTaken: 'ALERT_SENT',
        userId: auditLog.userId,
        email: auditLog.email,
        description: `Privilege escalation detected for user ${auditLog.email}: ${previousRole} -> ${newRole}`,
        details: {
          previousRole,
          newRole,
          performedBy: auditLog.metadata?.performedBy
        },
        relatedAuditLogs: [auditLog._id]
      };
    }

    return null;
  }

  /**
   * Rule: Check for multiple failed logins from same user
   */
  async checkMultipleFailedLogins(auditLog) {
    if (auditLog.eventType !== 'LOGIN_FAILED' || !auditLog.email) {
      return null;
    }

    const timeWindow = 60 * 60 * 1000; // 1 hour
    const threshold = 10;

    const failedLogins = await AuditLog.countDocuments({
      email: auditLog.email,
      eventType: 'LOGIN_FAILED',
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });

    if (failedLogins >= threshold) {
      return {
        alertType: 'ACCOUNT_TAKEOVER_ATTEMPT',
        severity: 'HIGH',
        actionTaken: 'USER_NOTIFIED',
        email: auditLog.email,
        ip: auditLog.ip,
        description: `Possible account takeover attempt for ${auditLog.email}. ${failedLogins} failed login attempts in 1 hour.`,
        details: {
          failedLoginCount: failedLogins,
          timeWindow: '1 hour',
          threshold,
          ip: auditLog.ip
        },
        relatedAuditLogs: [auditLog._id]
      };
    }

    return null;
  }

  /**
   * Create a security alert
   */
  async createSecurityAlert(alertData) {
    try {
      const alert = await SecurityAlert.create(alertData);
      
      // Emit event for real-time monitoring
      if (global.securityAlertEmitter) {
        global.securityAlertEmitter.emit('newSecurityAlert', alert);
      }

      // Log to Sentry
      SentryService.captureSecurityEvent(alertData.alertType, alertData.details);

      return alert;
    } catch (error) {
      console.error('Error creating security alert:', error);
      SentryService.captureException(error, {
        tags: { category: 'security-alert-creation' }
      });
      return null;
    }
  }

  /**
   * Get unresolved security alerts
   */
  async getUnresolvedAlerts(severity = null) {
    const query = { isResolved: false };
    if (severity) {
      query.severity = severity;
    }

    return await SecurityAlert.find(query)
      .sort({ timestamp: -1 })
      .populate('userId', 'firstName lastName email role')
      .populate('resolvedBy', 'firstName lastName email');
  }

  /**
   * Resolve a security alert
   */
  async resolveAlert(alertId, resolvedBy, resolutionNotes) {
    try {
      const alert = await SecurityAlert.findById(alertId);
      if (!alert) {
        throw new Error('Alert not found');
      }

      alert.isResolved = true;
      alert.resolvedBy = resolvedBy;
      alert.resolvedAt = new Date();
      alert.resolutionNotes = resolutionNotes;

      await alert.save();

      return alert;
    } catch (error) {
      console.error('Error resolving security alert:', error);
      throw error;
    }
  }

  /**
   * Get security statistics
   */
  async getSecurityStatistics(startDate, endDate) {
    const matchStage = {};
    if (startDate || endDate) {
      matchStage.timestamp = {};
      if (startDate) matchStage.timestamp.$gte = new Date(startDate);
      if (endDate) matchStage.timestamp.$lte = new Date(endDate);
    }

    const stats = await SecurityAlert.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            alertType: '$alertType',
            severity: '$severity'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const totalAlerts = await SecurityAlert.countDocuments(matchStage);
    const unresolvedAlerts = await SecurityAlert.countDocuments({ ...matchStage, isResolved: false });

    return {
      totalAlerts,
      unresolvedAlerts,
      resolvedAlerts: totalAlerts - unresolvedAlerts,
      byTypeAndSeverity: stats
    };
  }
}

module.exports = new SecurityWatcherService();
