const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const logger = require('../utils/logger');

// Rate limiter configuration with Redis-ready structure
const rateLimitConfig = {
  // General API requests
  general: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again later'
    }
  },
  
  // Authentication endpoints
  auth: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5,
    message: {
      success: false,
      message: 'Too many login attempts, please try again in 15 minutes'
    }
  },
  
  // Registration
  register: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3,
    message: {
      success: false,
      message: 'Too many registration attempts, please try again in 1 hour'
    }
  },
  
  // Password reset
  passwordReset: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3,
    message: {
      success: false,
      message: 'Too many password reset attempts, please try again in 1 hour'
    }
  },
  
  // OTP verification
  otp: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5,
    message: {
      success: false,
      message: 'Too many OTP attempts, please try again in 15 minutes'
    }
  },
  
  // Admin endpoints
  admin: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200,
    message: {
      success: false,
      message: 'Too many admin requests, please try again later'
    }
  },
  
  // Sensitive operations (role changes, permissions)
  sensitive: {
    windowMs: 30 * 60 * 1000, // 30 minutes
    max: 10,
    message: {
      success: false,
      message: 'Too many sensitive operations, please try again later'
    }
  },
  
  // Data export/download
  export: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5,
    message: {
      success: false,
      message: 'Too many export requests, please try again in 1 hour'
    }
  }
};

// Create rate limiters with logging
const createRateLimiter = (config, name) => {
  return rateLimit({
    ...config,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        endpoint: req.originalUrl,
        method: req.method,
        limiter: name,
        userAgent: req.headers['user-agent']
      });
      
      res.status(429).json(config.message);
    }
  });
};

// Export all rate limiters
const generalLimiter = createRateLimiter(rateLimitConfig.general, 'general');
const authLimiter = createRateLimiter(rateLimitConfig.auth, 'auth');
const registerLimiter = createRateLimiter(rateLimitConfig.register, 'register');
const passwordResetLimiter = createRateLimiter(rateLimitConfig.passwordReset, 'passwordReset');
const otpLimiter = createRateLimiter(rateLimitConfig.otp, 'otp');
const adminLimiter = createRateLimiter(rateLimitConfig.admin, 'admin');
const sensitiveLimiter = createRateLimiter(rateLimitConfig.sensitive, 'sensitive');
const exportLimiter = createRateLimiter(rateLimitConfig.export, 'export');

// Middleware to check if account is locked
const checkAccountLock = async (req, res, next) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return next();
    }
    
    const user = await User.findOne({ email: email.toLowerCase() });
    
    if (user && user.isLocked()) {
      const remainingTime = Math.ceil((user.lockUntil - Date.now()) / (1000 * 60 * 60));
      return res.status(429).json({
        success: false,
        message: `Account is locked due to too many failed login attempts. Please try again in ${remainingTime} hours.`
      });
    }
    
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error checking account status'
    });
  }
};

module.exports = {
  generalLimiter,
  authLimiter,
  registerLimiter,
  passwordResetLimiter,
  otpLimiter,
  adminLimiter,
  sensitiveLimiter,
  exportLimiter,
  checkAccountLock,
  rateLimitConfig
};
