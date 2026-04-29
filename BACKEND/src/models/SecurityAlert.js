const mongoose = require('mongoose');

const securityAlertSchema = new mongoose.Schema({
  alertType: {
    type: String,
    required: true,
    enum: [
      'BRUTE_FORCE_DETECTED',
      'SUSPICIOUS_LOGIN',
      'IP_COUNTRY_CHANGE',
      'MULTIPLE_ACCOUNTS_SAME_DEVICE',
      'CAPTCHA_BYPASS_ATTEMPT',
      'ACCOUNT_TAKEOVER_ATTEMPT',
      'UNUSUAL_ACTIVITY',
      'PRIVILEGE_ESCALATION',
      'DATA_EXFILTRATION_ATTEMPT',
      'MALICIOUS_PAYLOAD',
      'RATE_LIMIT_EXCEEDED',
      'TOKEN_ABUSE',
      'SESSION_HIJACKING',
      'MAN_IN_THE_MIDDLE',
      'DDOS_ATTACK',
      'SQL_INJECTION_ATTEMPT',
      'XSS_ATTEMPT',
      'CSRF_ATTEMPT'
    ]
  },
  severity: {
    type: String,
    enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
    default: 'MEDIUM'
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  email: {
    type: String,
    required: false
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'ceo', 'cto', 'cfo', 'coo', 'manager', 'developer', 'hr', 'sales', 'marketing'],
    required: false
  },
  ip: {
    type: String,
    required: false
  },
  deviceFingerprint: {
    type: String,
    required: false
  },
  location: {
    country: String,
    city: String,
    latitude: Number,
    longitude: Number
  },
  actionTaken: {
    type: String,
    enum: ['NONE', 'IP_BLOCKED', 'ACCOUNT_LOCKED', 'USER_NOTIFIED', 'ALERT_SENT', 'SESSION_TERMINATED', 'REQUIRE_MFA'],
    default: 'NONE'
  },
  description: {
    type: String,
    required: true
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  relatedAuditLogs: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AuditLog'
  }],
  isResolved: {
    type: Boolean,
    default: false
  },
  resolvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  resolvedAt: {
    type: Date,
    required: false
  },
  resolutionNotes: {
    type: String,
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

// Indexes for efficient querying
securityAlertSchema.index({ alertType: 1, timestamp: -1 });
securityAlertSchema.index({ severity: 1, timestamp: -1 });
securityAlertSchema.index({ userId: 1, timestamp: -1 });
securityAlertSchema.index({ ip: 1, timestamp: -1 });
securityAlertSchema.index({ isResolved: 1, timestamp: -1 });

// Compound indexes
securityAlertSchema.index({ severity: 1, isResolved: 1, timestamp: -1 });
securityAlertSchema.index({ alertType: 1, isResolved: 1, timestamp: -1 });

// TTL index - keep alerts for 1 year
securityAlertSchema.index({ timestamp: 1 }, { expireAfterSeconds: 31536000 }); // 365 days

module.exports = mongoose.model('SecurityAlert', securityAlertSchema);
