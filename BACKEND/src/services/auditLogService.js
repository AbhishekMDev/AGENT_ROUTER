const AuditLog = require('../models/AuditLog');
const { parseUserAgent, getLocationFromIP, getClientIP } = require('../middleware/deviceInfo');

class AuditLogService {
  /**
   * Log an audit event
   * @param {Object} eventData - Event data
   * @param {string} eventData.eventType - Type of event
   * @param {string} eventData.userId - User ID (optional)
   * @param {string} eventData.email - User email (optional)
   * @param {string} eventData.role - User role (optional)
   * @param {Object} req - Express request object
   * @param {Object} additionalData - Additional metadata
   */
  static async logEvent(eventData, req, additionalData = {}) {
    try {
      const ip = getClientIP(req);
      const deviceInfo = parseUserAgent(req.headers['user-agent']);
      const location = getLocationFromIP(ip);

      const logEntry = {
        eventType: eventData.eventType,
        userId: eventData.userId || null,
        email: eventData.email || null,
        role: eventData.role || null,
        ip: ip,
        device: deviceInfo.device,
        browser: deviceInfo.browser,
        os: deviceInfo.os,
        deviceFingerprint: req.headers['x-device-fingerprint'] || null,
        location: location,
        status: eventData.status || 'SUCCESS',
        reason: eventData.reason || null,
        riskScore: eventData.riskScore || 0,
        metadata: {
          ...additionalData,
          userAgent: req.headers['user-agent'],
          referer: req.headers['referer'],
          requestId: req.id || null
        },
        timestamp: new Date()
      };

      const auditLog = await AuditLog.create(logEntry);
      
      // Emit event for real-time monitoring (if WebSocket is set up)
      if (global.auditLogEmitter) {
        global.auditLogEmitter.emit('newAuditLog', auditLog);
      }

      return auditLog;
    } catch (error) {
      console.error('Error logging audit event:', error);
      // Don't throw - logging failures shouldn't break the application
      return null;
    }
  }

  /**
   * Log login success
   */
  static async logLoginSuccess(user, req, riskScore = 0) {
    return this.logEvent(
      {
        eventType: 'LOGIN_SUCCESS',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS',
        riskScore
      },
      req,
      {
        loginMethod: 'password',
        isTrustedDevice: user.isDeviceTrusted(req.headers['x-device-fingerprint'])
      }
    );
  }

  /**
   * Log login failure
   */
  static async logLoginFailure(email, req, reason, riskScore = 30) {
    return this.logEvent(
      {
        eventType: 'LOGIN_FAILED',
        email: email,
        status: 'FAILED',
        reason: reason,
        riskScore
      },
      req,
      {
        failureReason: reason
      }
    );
  }

  /**
   * Log logout
   */
  static async logLogout(user, req) {
    return this.logEvent(
      {
        eventType: 'LOGOUT',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req
    );
  }

  /**
   * Log OTP generation
   */
  static async logOTPGeneration(user, req) {
    return this.logEvent(
      {
        eventType: 'OTP_GENERATED',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req
    );
  }

  /**
   * Log OTP verification
   */
  static async logOTPVerification(user, req, success = true) {
    return this.logEvent(
      {
        eventType: success ? 'OTP_VERIFIED' : 'OTP_VERIFICATION_FAILED',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: success ? 'SUCCESS' : 'FAILED',
        riskScore: success ? 0 : 20
      },
      req
    );
  }

  /**
   * Log CAPTCHA generation
   */
  static async logCaptchaGeneration(req) {
    return this.logEvent(
      {
        eventType: 'CAPTCHA_GENERATED',
        status: 'SUCCESS'
      },
      req
    );
  }

  /**
   * Log CAPTCHA verification
   */
  static async logCaptchaVerification(req, success = true) {
    return this.logEvent(
      {
        eventType: success ? 'CAPTCHA_VERIFIED' : 'CAPTCHA_FAILED',
        status: success ? 'SUCCESS' : 'FAILED',
        riskScore: success ? 0 : 15
      },
      req
    );
  }

  /**
   * Log password change
   */
  static async logPasswordChange(user, req) {
    return this.logEvent(
      {
        eventType: 'PASSWORD_CHANGE',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req
    );
  }

  /**
   * Log role update
   */
  static async logRoleUpdate(targetUser, newRole, adminUser, req) {
    return this.logEvent(
      {
        eventType: 'ROLE_UPDATE',
        userId: targetUser._id,
        email: targetUser.email,
        role: newRole,
        status: 'SUCCESS',
        riskScore: 10
      },
      req,
      {
        previousRole: targetUser.role,
        newRole: newRole,
        performedBy: adminUser ? adminUser.email : 'system',
        performedByUserId: adminUser ? adminUser._id : null
      }
    );
  }

  /**
   * Log permission update
   */
  static async logPermissionUpdate(targetUser, permissions, adminUser, req) {
    return this.logEvent(
      {
        eventType: 'PERMISSION_UPDATE',
        userId: targetUser._id,
        email: targetUser.email,
        role: targetUser.role,
        status: 'SUCCESS',
        riskScore: 10
      },
      req,
      {
        previousPermissions: targetUser.permissions,
        newPermissions: permissions,
        performedBy: adminUser ? adminUser.email : 'system',
        performedByUserId: adminUser ? adminUser._id : null
      }
    );
  }

  /**
   * Log device trusted
   */
  static async logDeviceTrusted(user, deviceFingerprint, deviceName, req) {
    return this.logEvent(
      {
        eventType: 'DEVICE_TRUSTED',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req,
      {
        deviceFingerprint,
        deviceName
      }
    );
  }

  /**
   * Log device removed
   */
  static async logDeviceRemoved(user, deviceFingerprint, req) {
    return this.logEvent(
      {
        eventType: 'DEVICE_REMOVED',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req,
      {
        deviceFingerprint
      }
    );
  }

  /**
   * Log account locked
   */
  static async logAccountLocked(user, req, reason = 'Too many failed login attempts') {
    return this.logEvent(
      {
        eventType: 'ACCOUNT_LOCKED',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'BLOCKED',
        reason,
        riskScore: 50
      },
      req
    );
  }

  /**
   * Log account unlocked
   */
  static async logAccountUnlocked(user, adminUser, req) {
    return this.logEvent(
      {
        eventType: 'ACCOUNT_UNLOCKED',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req,
      {
        unlockedBy: adminUser ? adminUser.email : 'system',
        unlockedByUserId: adminUser ? adminUser._id : null
      }
    );
  }

  /**
   * Log token refresh
   */
  static async logTokenRefresh(user, req) {
    return this.logEvent(
      {
        eventType: 'TOKEN_REFRESH',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req
    );
  }

  /**
   * Log token revoked
   */
  static async logTokenRevoked(user, req, reason = 'logout') {
    return this.logEvent(
      {
        eventType: 'TOKEN_REVOKED',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req,
      {
        reason
      }
    );
  }

  /**
   * Log suspicious login
   */
  static async logSuspiciousLogin(user, req, reason, riskScore = 60) {
    return this.logEvent(
      {
        eventType: 'SUSPICIOUS_LOGIN',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'FAILED',
        reason,
        riskScore
      },
      req
    );
  }

  /**
   * Log registration
   */
  static async logRegistration(email, role, req, success = true) {
    return this.logEvent(
      {
        eventType: 'REGISTRATION',
        email,
        role,
        status: success ? 'SUCCESS' : 'FAILED',
        riskScore: success ? 0 : 10
      },
      req
    );
  }

  /**
   * Log email verified
   */
  static async logEmailVerified(user, req) {
    return this.logEvent(
      {
        eventType: 'EMAIL_VERIFIED',
        userId: user._id,
        email: user.email,
        role: user.role,
        status: 'SUCCESS'
      },
      req
    );
  }

  /**
   * Query audit logs with filters
   */
  static async queryLogs(filters = {}) {
    const {
      eventType,
      userId,
      email,
      role,
      ip,
      status,
      minRiskScore,
      startDate,
      endDate,
      limit = 100,
      skip = 0,
      sortBy = 'timestamp',
      sortOrder = -1
    } = filters;

    const query = {};

    if (eventType) query.eventType = eventType;
    if (userId) query.userId = userId;
    if (email) query.email = email;
    if (role) query.role = role;
    if (ip) query.ip = ip;
    if (status) query.status = status;
    if (minRiskScore) query.riskScore = { $gte: minRiskScore };
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const logs = await AuditLog
      .find(query)
      .sort({ [sortBy]: sortOrder })
      .limit(limit)
      .skip(skip)
      .populate('userId', 'firstName lastName email role');

    const total = await AuditLog.countDocuments(query);

    return { logs, total };
  }

  /**
   * Get logs for a specific user
   */
  static async getUserLogs(userId, limit = 50) {
    return this.queryLogs({ userId, limit, sortBy: 'timestamp', sortOrder: -1 });
  }

  /**
   * Get recent logs for live feed
   */
  static async getRecentLogs(limit = 20) {
    return this.queryLogs({ limit, sortBy: 'timestamp', sortOrder: -1 });
  }

  /**
   * Get logs by IP address
   */
  static async getLogsByIP(ip, limit = 50) {
    return this.queryLogs({ ip, limit, sortBy: 'timestamp', sortOrder: -1 });
  }

  /**
   * Get high-risk events
   */
  static async getHighRiskEvents(minRiskScore = 50, limit = 50) {
    return this.queryLogs({ minRiskScore, limit, sortBy: 'riskScore', sortOrder: -1 });
  }

  /**
   * Get event statistics
   */
  static async getEventStatistics(startDate, endDate) {
    const matchStage = {};
    if (startDate || endDate) {
      matchStage.timestamp = {};
      if (startDate) matchStage.timestamp.$gte = new Date(startDate);
      if (endDate) matchStage.timestamp.$lte = new Date(endDate);
    }

    const stats = await AuditLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$eventType',
          count: { $sum: 1 },
          avgRiskScore: { $avg: '$riskScore' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const totalEvents = await AuditLog.countDocuments(matchStage);

    return {
      totalEvents,
      byEventType: stats
    };
  }
}

module.exports = AuditLogService;
