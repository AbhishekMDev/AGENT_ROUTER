const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  eventType: {
    type: String,
    required: true,
    enum: [
      'LOGIN_SUCCESS',
      'LOGIN_FAILED',
      'LOGOUT',
      'OTP_GENERATED',
      'OTP_VERIFIED',
      'OTP_VERIFICATION_FAILED',
      'CAPTCHA_GENERATED',
      'CAPTCHA_VERIFIED',
      'CAPTCHA_FAILED',
      'PASSWORD_CHANGE',
      'PASSWORD_RESET',
      'ROLE_UPDATE',
      'PERMISSION_UPDATE',
      'DEVICE_TRUSTED',
      'DEVICE_REMOVED',
      'ACCOUNT_LOCKED',
      'ACCOUNT_UNLOCKED',
      'TOKEN_REFRESH',
      'TOKEN_REVOKED',
      'SUSPICIOUS_LOGIN',
      'BRUTE_FORCE_DETECTED',
      'IP_BLOCKED',
      'REGISTRATION',
      'EMAIL_VERIFIED',
      'ADMIN_ACTION',
      'SECURITY_ALERT'
    ]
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
    required: true
  },
  device: {
    type: String,
    required: false
  },
  browser: {
    type: String,
    required: false
  },
  os: {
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
    longitude: Number,
    timezone: String
  },
  status: {
    type: String,
    enum: ['SUCCESS', 'FAILED', 'PENDING', 'BLOCKED'],
    default: 'SUCCESS'
  },
  reason: {
    type: String,
    required: false
  },
  riskScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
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
auditLogSchema.index({ eventType: 1, timestamp: -1 });
auditLogSchema.index({ userId: 1, timestamp: -1 });
auditLogSchema.index({ email: 1, timestamp: -1 });
auditLogSchema.index({ ip: 1, timestamp: -1 });
auditLogSchema.index({ riskScore: -1, timestamp: -1 });
auditLogSchema.index({ status: 1, timestamp: -1 });

// Compound indexes for common queries
auditLogSchema.index({ userId: 1, eventType: 1, timestamp: -1 });
auditLogSchema.index({ ip: 1, eventType: 1, timestamp: -1 });

// TTL index - automatically delete logs older than 90 days
auditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7776000 }); // 90 days

module.exports = mongoose.model('AuditLog', auditLogSchema);
