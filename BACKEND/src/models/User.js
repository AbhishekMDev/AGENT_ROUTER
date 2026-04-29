const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
    minlength: 2
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
    minlength: 2
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true,
    maxlength: 20,
    default: null
  },
  password: {
    type: String,
    required: function() {
      // Password not required for OAuth-only users
      return !this.oauthAccounts || this.oauthAccounts.length === 0;
    },
    minlength: 12
  },
  oauthAccounts: [{
    provider: {
      type: String,
      enum: ['google', 'github', 'microsoft'],
      required: true
    },
    providerId: {
      type: String,
      required: true
    },
    linkedAt: {
      type: Date,
      default: Date.now
    },
    accessToken: String,
    refreshToken: String
  }],
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  permissions: [{
    type: String
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationOTP: {
    code: String,
    expiresAt: Date
  },
  failedLoginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    default: null
  },
  refreshTokens: [{
    token: String,
    createdAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: Date
  }],
  loginHistory: [{
    ip: String,
    userAgent: String,
    device: String,
    browser: String,
    os: String,
    location: {
      country: String,
      city: String,
      latitude: Number,
      longitude: Number
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    success: Boolean,
    failureReason: String
  }],
  trustedDevices: [{
    fingerprint: String,
    deviceName: String,
    lastUsed: {
      type: Date,
      default: Date.now
    },
    trustedAt: {
      type: Date,
      default: Date.now
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date,
    default: null
  },
  resetPasswordToken: {
    type: String,
    default: null
  },
  resetPasswordExpires: {
    type: Date,
    default: null
  },
  // Onboarding data
  onboarding: {
    source: {
      type: String,
      trim: true,
      default: null
    },
    use_case: [{
      type: String,
      trim: true
    }],
    team_size: {
      type: String,
      trim: true,
      default: null
    },
    project_type: {
      type: String,
      enum: ['personal', 'company', null],
      default: null
    },
    idea_clarity: {
      type: String,
      enum: ['clear', 'need_help', null],
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    }
  }
});

// Method to check if account is locked
userSchema.methods.isLocked = function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

// Method to increment failed login attempts
userSchema.methods.incFailedLoginAttempts = function() {
  // If already locked and lock has expired, reset
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { failedLoginAttempts: 1 }
    });
  }
  
  // If we have reached max attempts and there's no lock, lock the account
  const updates = { $inc: { failedLoginAttempts: 1 } };
  
  if (this.failedLoginAttempts + 1 >= 5 && !this.isLocked()) {
    updates.$set = {
      lockUntil: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
    };
  }
  
  return this.updateOne(updates);
};

// Method to reset failed login attempts on successful login
userSchema.methods.resetFailedLoginAttempts = function() {
  return this.updateOne({
    $unset: { failedLoginAttempts: 1, lockUntil: 1 },
    $set: { lastLogin: Date.now() }
  });
};

// Method to add refresh token
userSchema.methods.addRefreshToken = async function(token) {
  const bcrypt = require('bcryptjs');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  
  // Hash the refresh token before storing
  const hashedToken = await bcrypt.hash(token, 10);
  
  this.refreshTokens.push({ token: hashedToken, expiresAt });
  return this.save();
};

// Method to remove refresh token
userSchema.methods.removeRefreshToken = function(token) {
  this.refreshTokens = this.refreshTokens.filter(rt => rt.token !== token);
  return this.save();
};

// Method to clear all refresh tokens
userSchema.methods.clearRefreshTokens = function() {
  this.refreshTokens = [];
  return this.save();
};

// Method to clean expired refresh tokens
userSchema.methods.cleanExpiredRefreshTokens = function() {
  this.refreshTokens = this.refreshTokens.filter(rt => rt.expiresAt > Date.now());
  return this.save();
};

// Method to generate and store OTP
userSchema.methods.generateOTP = function() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  this.verificationOTP = {
    code: otp,
    expiresAt
  };
  return this.save().then(() => otp);
};

// Method to verify OTP
userSchema.methods.verifyOTP = function(code) {
  if (!this.verificationOTP || this.verificationOTP.expiresAt < Date.now()) {
    return false;
  }
  return this.verificationOTP.code === code;
};

// Method to clear OTP
userSchema.methods.clearOTP = function() {
  this.verificationOTP = undefined;
  return this.save();
};

// Method to add login history entry
userSchema.methods.addLoginHistory = function(loginData) {
  this.loginHistory.push({
    ...loginData,
    timestamp: new Date()
  });
  // Keep only last 50 login history entries
  if (this.loginHistory.length > 50) {
    this.loginHistory = this.loginHistory.slice(-50);
  }
  return this.save();
};

// Method to check if device is trusted
userSchema.methods.isDeviceTrusted = function(fingerprint) {
  return this.trustedDevices.some(device => device.fingerprint === fingerprint);
};

// Method to add trusted device
userSchema.methods.addTrustedDevice = function(fingerprint, deviceName) {
  if (!this.isDeviceTrusted(fingerprint)) {
    this.trustedDevices.push({
      fingerprint,
      deviceName,
      trustedAt: new Date(),
      lastUsed: new Date()
    });
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to update trusted device last used
userSchema.methods.updateTrustedDeviceUsage = function(fingerprint) {
  const device = this.trustedDevices.find(d => d.fingerprint === fingerprint);
  if (device) {
    device.lastUsed = new Date();
    return this.save();
  }
  return Promise.resolve(this);
};

// Method to remove trusted device
userSchema.methods.removeTrustedDevice = function(fingerprint) {
  this.trustedDevices = this.trustedDevices.filter(d => d.fingerprint !== fingerprint);
  return this.save();
};

// Method to detect suspicious login
userSchema.methods.detectSuspiciousLogin = function(currentIp, currentLocation) {
  if (this.loginHistory.length === 0) {
    return false; // First login, not suspicious
  }
  
  const recentLogins = this.loginHistory.slice(-5);
  const lastLogin = recentLogins[recentLogins.length - 1];
  
  // Check for IP change
  if (lastLogin.ip !== currentIp) {
    return true;
  }
  
  // Check for location change
  if (lastLogin.location && currentLocation) {
    if (lastLogin.location.country !== currentLocation.country) {
      return true;
    }
  }
  
  return false;
};

module.exports = mongoose.model('User', userSchema);
