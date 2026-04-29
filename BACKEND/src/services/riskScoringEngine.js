const AuditLog = require('../models/AuditLog');

class RiskScoringEngine {
  constructor() {
    // Risk factors with weights
    this.riskFactors = {
      newDevice: 25,
      newIP: 20,
      failedLogin: 30,
      captchaTriggered: 15,
      trustedDevice: -20,
      knownLocation: -10,
      privilegedRole: 10,
      unusualTime: 15,
      countryChange: 35,
      rapidRequests: 20
    };
  }

  /**
   * Calculate risk score for a request
   * @param {Object} params - Risk calculation parameters
   * @returns {Object} Risk score and level
   */
  async calculateRisk(params) {
    let score = 0;
    const factors = [];

    const {
      userId,
      email,
      ip,
      deviceFingerprint,
      location,
      role,
      timestamp
    } = params;

    // Check if device is new
    const isNewDevice = await this.isNewDevice(userId, deviceFingerprint);
    if (isNewDevice) {
      score += this.riskFactors.newDevice;
      factors.push({ factor: 'newDevice', weight: this.riskFactors.newDevice });
    } else {
      score += this.riskFactors.trustedDevice;
      factors.push({ factor: 'trustedDevice', weight: this.riskFactors.trustedDevice });
    }

    // Check if IP is new
    const isNewIP = await this.isNewIP(userId, ip);
    if (isNewIP) {
      score += this.riskFactors.newIP;
      factors.push({ factor: 'newIP', weight: this.riskFactors.newIP });
    }

    // Check for recent failed logins
    const recentFailedLogins = await this.getRecentFailedLogins(email, ip);
    if (recentFailedLogins > 0) {
      const failedScore = Math.min(recentFailedLogins * this.riskFactors.failedLogin, 60);
      score += failedScore;
      factors.push({ factor: 'failedLogin', weight: failedScore, count: recentFailedLogins });
    }

    // Check for recent CAPTCHA triggers
    const recentCaptchas = await this.getRecentCaptchaTriggers(ip);
    if (recentCaptchas > 0) {
      const captchaScore = Math.min(recentCaptchas * this.riskFactors.captchaTriggered, 30);
      score += captchaScore;
      factors.push({ factor: 'captchaTriggered', weight: captchaScore, count: recentCaptchas });
    }

    // Check if location is known
    const isKnownLocation = await this.isKnownLocation(userId, location);
    if (isKnownLocation) {
      score += this.riskFactors.knownLocation;
      factors.push({ factor: 'knownLocation', weight: this.riskFactors.knownLocation });
    }

    // Check for country change
    const hasCountryChanged = await this.hasCountryChanged(userId, location);
    if (hasCountryChanged) {
      score += this.riskFactors.countryChange;
      factors.push({ factor: 'countryChange', weight: this.riskFactors.countryChange });
    }

    // Check if role is privileged
    if (role && this.isPrivilegedRole(role)) {
      score += this.riskFactors.privilegedRole;
      factors.push({ factor: 'privilegedRole', weight: this.riskFactors.privilegedRole });
    }

    // Check for unusual time
    const isUnusualTime = this.isUnusualTime(timestamp);
    if (isUnusualTime) {
      score += this.riskFactors.unusualTime;
      factors.push({ factor: 'unusualTime', weight: this.riskFactors.unusualTime });
    }

    // Check for rapid requests
    const isRapidRequest = await this.isRapidRequest(ip);
    if (isRapidRequest) {
      score += this.riskFactors.rapidRequests;
      factors.push({ factor: 'rapidRequests', weight: this.riskFactors.rapidRequests });
    }

    // Ensure score is within bounds
    score = Math.max(0, Math.min(100, score));

    return {
      riskScore: Math.round(score),
      level: this.getRiskLevel(score),
      action: this.getRecommendedAction(score),
      factors
    };
  }

  /**
   * Check if device is new for this user
   */
  async isNewDevice(userId, deviceFingerprint) {
    if (!userId || !deviceFingerprint) return true;

    const previousLogins = await AuditLog.findOne({
      userId,
      deviceFingerprint,
      eventType: 'LOGIN_SUCCESS'
    });

    return !previousLogins;
  }

  /**
   * Check if IP is new for this user
   */
  async isNewIP(userId, ip) {
    if (!userId || !ip) return true;

    const previousLogins = await AuditLog.findOne({
      userId,
      ip,
      eventType: 'LOGIN_SUCCESS'
    });

    return !previousLogins;
  }

  /**
   * Get recent failed login count
   */
  async getRecentFailedLogins(email, ip, timeWindow = 15 * 60 * 1000) {
    const query = {
      eventType: 'LOGIN_FAILED',
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    };

    if (email) query.email = email;
    else if (ip) query.ip = ip;

    return await AuditLog.countDocuments(query);
  }

  /**
   * Get recent CAPTCHA trigger count
   */
  async getRecentCaptchaTriggers(ip, timeWindow = 5 * 60 * 1000) {
    return await AuditLog.countDocuments({
      ip,
      eventType: { $in: ['CAPTCHA_GENERATED', 'CAPTCHA_FAILED'] },
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });
  }

  /**
   * Check if location is known for this user
   */
  async isKnownLocation(userId, location) {
    if (!userId || !location) return false;

    const previousLogins = await AuditLog.findOne({
      userId,
      'location.country': location.country,
      'location.city': location.city,
      eventType: 'LOGIN_SUCCESS'
    });

    return !!previousLogins;
  }

  /**
   * Check if country has changed for this user
   */
  async hasCountryChanged(userId, location) {
    if (!userId || !location) return false;

    const previousLogin = await AuditLog.findOne({
      userId,
      eventType: 'LOGIN_SUCCESS'
    }).sort({ timestamp: -1 });

    if (!previousLogin || !previousLogin.location) return false;

    return previousLogin.location.country !== location.country;
  }

  /**
   * Check if role is privileged
   */
  isPrivilegedRole(role) {
    const privilegedRoles = ['admin', 'ceo', 'cto', 'cfo', 'coo'];
    return privilegedRoles.includes(role);
  }

  /**
   * Check if timestamp is at unusual time
   */
  isUnusualTime(timestamp) {
    const hour = new Date(timestamp).getHours();
    const unusualHours = [0, 1, 2, 3, 4, 5, 22, 23];
    return unusualHours.includes(hour);
  }

  /**
   * Check for rapid requests from same IP
   */
  async isRapidRequest(ip, timeWindow = 60 * 1000, threshold = 20) {
    const count = await AuditLog.countDocuments({
      ip,
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });

    return count >= threshold;
  }

  /**
   * Get risk level from score
   */
  getRiskLevel(score) {
    if (score >= 70) return 'CRITICAL';
    if (score >= 50) return 'HIGH';
    if (score >= 30) return 'MEDIUM';
    if (score >= 10) return 'LOW';
    return 'SAFE';
  }

  /**
   * Get recommended action based on risk score
   */
  getRecommendedAction(score) {
    if (score >= 70) return 'BLOCK';
    if (score >= 50) return 'REQUIRE_MFA';
    if (score >= 30) return 'WARN_USER';
    if (score >= 10) return 'MONITOR';
    return 'ALLOW';
  }

  /**
   * Get user risk profile
   */
  async getUserRiskProfile(userId, timeWindow = 30 * 24 * 60 * 60 * 1000) {
    const userLogs = await AuditLog.find({
      userId,
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });

    const stats = {
      totalEvents: userLogs.length,
      successfulLogins: 0,
      failedLogins: 0,
      uniqueIPs: new Set(),
      uniqueDevices: new Set(),
      uniqueCountries: new Set(),
      averageRiskScore: 0,
      maxRiskScore: 0,
      highRiskEvents: 0
    };

    let totalRiskScore = 0;

    userLogs.forEach(log => {
      if (log.eventType === 'LOGIN_SUCCESS') stats.successfulLogins++;
      if (log.eventType === 'LOGIN_FAILED') stats.failedLogins++;
      if (log.ip) stats.uniqueIPs.add(log.ip);
      if (log.deviceFingerprint) stats.uniqueDevices.add(log.deviceFingerprint);
      if (log.location?.country) stats.uniqueCountries.add(log.location.country);
      
      totalRiskScore += log.riskScore || 0;
      stats.maxRiskScore = Math.max(stats.maxRiskScore, log.riskScore || 0);
      if (log.riskScore >= 50) stats.highRiskEvents++;
    });

    stats.uniqueIPs = stats.uniqueIPs.size;
    stats.uniqueDevices = stats.uniqueDevices.size;
    stats.uniqueCountries = stats.uniqueCountries.size;
    stats.averageRiskScore = stats.totalEvents > 0 ? Math.round(totalRiskScore / stats.totalEvents) : 0;

    // Calculate overall risk score
    const riskScore = this.calculateOverallUserRisk(stats);

    return {
      ...stats,
      overallRiskScore: riskScore,
      riskLevel: this.getRiskLevel(riskScore),
      recommendedAction: this.getRecommendedAction(riskScore)
    };
  }

  /**
   * Calculate overall user risk from stats
   */
  calculateOverallUserRisk(stats) {
    let score = 0;

    // Failed login ratio
    if (stats.totalEvents > 0) {
      const failureRatio = stats.failedLogins / stats.totalEvents;
      score += failureRatio * 40;
    }

    // Unique IPs (more IPs = higher risk)
    score += Math.min(stats.uniqueIPs * 5, 20);

    // Unique countries (more countries = higher risk)
    score += Math.min(stats.uniqueCountries * 10, 30);

    // High risk events
    score += Math.min(stats.highRiskEvents * 10, 30);

    // Average risk score
    score += stats.averageRiskScore * 0.3;

    return Math.round(Math.min(100, score));
  }

  /**
   * Get IP risk profile
   */
  async getIPRiskProfile(ip, timeWindow = 24 * 60 * 60 * 1000) {
    const ipLogs = await AuditLog.find({
      ip,
      timestamp: { $gte: new Date(Date.now() - timeWindow) }
    });

    const stats = {
      totalEvents: ipLogs.length,
      successfulLogins: 0,
      failedLogins: 0,
      uniqueUsers: new Set(),
      uniqueEmails: new Set(),
      uniqueCountries: new Set(),
      averageRiskScore: 0,
      maxRiskScore: 0,
      highRiskEvents: 0
    };

    let totalRiskScore = 0;

    ipLogs.forEach(log => {
      if (log.eventType === 'LOGIN_SUCCESS') stats.successfulLogins++;
      if (log.eventType === 'LOGIN_FAILED') stats.failedLogins++;
      if (log.userId) stats.uniqueUsers.add(log.userId.toString());
      if (log.email) stats.uniqueEmails.add(log.email);
      if (log.location?.country) stats.uniqueCountries.add(log.location.country);
      
      totalRiskScore += log.riskScore || 0;
      stats.maxRiskScore = Math.max(stats.maxRiskScore, log.riskScore || 0);
      if (log.riskScore >= 50) stats.highRiskEvents++;
    });

    stats.uniqueUsers = stats.uniqueUsers.size;
    stats.uniqueEmails = stats.uniqueEmails.size;
    stats.uniqueCountries = stats.uniqueCountries.size;
    stats.averageRiskScore = stats.totalEvents > 0 ? Math.round(totalRiskScore / stats.totalEvents) : 0;

    // Calculate overall risk score
    const riskScore = this.calculateOverallIPRisk(stats);

    return {
      ...stats,
      overallRiskScore: riskScore,
      riskLevel: this.getRiskLevel(riskScore),
      recommendedAction: this.getRecommendedAction(riskScore)
    };
  }

  /**
   * Calculate overall IP risk from stats
   */
  calculateOverallIPRisk(stats) {
    let score = 0;

    // Failed login ratio
    if (stats.totalEvents > 0) {
      const failureRatio = stats.failedLogins / stats.totalEvents;
      score += failureRatio * 50;
    }

    // Multiple users from same IP
    score += Math.min(stats.uniqueUsers * 15, 40);

    // Multiple countries
    score += Math.min(stats.uniqueCountries * 15, 30);

    // High risk events
    score += Math.min(stats.highRiskEvents * 10, 30);

    // Average risk score
    score += stats.averageRiskScore * 0.3;

    return Math.round(Math.min(100, score));
  }
}

module.exports = new RiskScoringEngine();
