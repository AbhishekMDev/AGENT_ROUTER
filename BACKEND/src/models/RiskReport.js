const mongoose = require('mongoose');

const riskReportSchema = new mongoose.Schema({
  reportType: {
    type: String,
    enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM'],
    default: 'DAILY'
  },
  period: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  summary: {
    totalEvents: Number,
    successfulLogins: Number,
    failedLogins: Number,
    suspiciousLogins: Number,
    blockedIPs: Number,
    lockedAccounts: Number,
    highRiskUsers: Number,
    securityAlerts: {
      total: Number,
      critical: Number,
      high: Number,
      medium: Number,
      low: Number
    }
  },
  topRiskyUsers: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    email: String,
    riskScore: Number,
    failedAttempts: Number,
    suspiciousActivity: Number
  }],
  topSuspiciousIPs: [{
    ip: String,
    attemptCount: Number,
    failedAttempts: Number,
    countries: [String],
    lastSeen: Date
  }],
  eventBreakdown: {
    byType: [{
      eventType: String,
      count: Number,
      percentage: Number
    }],
    byHour: [{
      hour: Number,
      count: Number
    }],
    byDay: [{
      day: String,
      count: Number
    }]
  },
  geographicDistribution: [{
    country: String,
    city: String,
    eventCount: Number,
    failedAttempts: Number
  }],
  deviceDistribution: [{
    device: String,
    browser: String,
    os: String,
    eventCount: Number
  }],
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Indexes
riskReportSchema.index({ 'period.startDate': -1 });
riskReportSchema.index({ reportType: 1, timestamp: -1 });

// TTL index - keep reports for 2 years
riskReportSchema.index({ timestamp: 1 }, { expireAfterSeconds: 63072000 }); // 730 days

module.exports = mongoose.model('RiskReport', riskReportSchema);
