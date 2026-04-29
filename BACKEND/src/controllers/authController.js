const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const UserRepository = require('../repositories/userRepository');
const AuditLogService = require('../services/auditLogService');
const SecurityWatcherService = require('../services/securityWatcherService');
const RiskScoringEngine = require('../services/riskScoringEngine');
const SentryService = require('../services/sentryService');
const AlertService = require('../services/alertService');
const { sendTokenResponse, refreshAccessToken } = require('../middleware/auth');
const { verifyCaptcha } = require('../middleware/captcha');
const { parseUserAgent, getLocationFromIP, generateDeviceFingerprint, getClientIP } = require('../middleware/deviceInfo');
const logger = require('../utils/logger');
const ApiResponse = require('../utils/apiResponse');
const { NotFoundError, AuthenticationError, AuthorizationError } = require('../utils/errorHandler');
const sanitization = require('../utils/sanitization');

const VALID_ROLES = ['user', 'admin', 'ceo', 'cto', 'cfo', 'coo', 'manager', 'developer', 'hr', 'sales', 'marketing'];

const authController = {
  async register(req, res) {
    const { firstName, lastName, email, password, phone, role, captchaInput } = req.body;

    // Validate CAPTCHA (client-side generated)
    if (!captchaInput || captchaInput.length === 0) {
      return ApiResponse.error(res, 'Please fill the CAPTCHA first', 400);
    }
    if (captchaInput.length < 6) {
      return ApiResponse.error(res, 'Please enter all 6 CAPTCHA characters', 400);
    }

    const existingUser = await UserRepository.findByEmail(email);
    if (existingUser) {
      return ApiResponse.error(res, 'User with this email already exists', 400);
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Sanitize user inputs to prevent XSS
    const userData = {
      firstName: sanitization.sanitizeString(firstName),
      lastName: sanitization.sanitizeString(lastName),
      email: sanitization.sanitizeEmail(email),
      password: hashedPassword
    };

    if (role && VALID_ROLES.includes(role)) {
      userData.role = role;
    }
    if (phone) {
      userData.phone = sanitization.sanitizeString(phone);
    }

    const user = await UserRepository.create(userData);
    const otp = await user.generateOTP();

    logger.info('User registered', { email: user.email, role: user.role });

    await AuditLogService.logRegistration(user.email, user.role, req, true);
    await AuditLogService.logOTPGeneration(user, req);

    return ApiResponse.created(res, {
      email: user.email,
      otp: process.env.NODE_ENV === 'development' ? otp : undefined
    }, 'Registration successful. Please verify your email with the OTP sent.');
  },

  async login(req, res) {
    const { email, password, captchaId, captchaInput } = req.body;

    const user = await UserRepository.findByEmail(email);
    if (!user) {
      await AuditLogService.logLoginFailure(email, req, 'User not found', 20);
      return ApiResponse.error(res, 'Invalid email or password', 401);
    }

    if (user.isLocked()) {
      const remainingTime = Math.ceil((user.lockUntil - Date.now()) / (1000 * 60 * 60));
      return ApiResponse.error(res, `Account is locked due to too many failed login attempts. Please try again in ${remainingTime} hours.`, 429);
    }

    if (user.failedLoginAttempts >= 3) {
      if (!captchaId || !captchaInput) {
        return res.status(400).json({ success: false, message: 'CAPTCHA required', requireCaptcha: true });
      }
      if (!verifyCaptcha(captchaId, captchaInput)) {
        return res.status(400).json({ success: false, message: 'Invalid CAPTCHA', requireCaptcha: true });
      }
    }

    const ip = getClientIP(req);
    const deviceInfo = parseUserAgent(req.headers['user-agent']);
    const location = getLocationFromIP(ip);
    const deviceFingerprint = generateDeviceFingerprint(req);

    const riskAssessment = await RiskScoringEngine.calculateRisk({
      userId: user._id, email: user.email, ip, deviceFingerprint, location, role: user.role, timestamp: new Date()
    });

    const isSuspicious = user.detectSuspiciousLogin(ip, location);
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      await AuditLogService.logLoginFailure(email, req, 'Invalid password', riskAssessment.riskScore);
      const auditLog = await AuditLogService.logLoginFailure(email, req, 'Invalid password', riskAssessment.riskScore);
      if (auditLog) await SecurityWatcherService.processAuditLog(auditLog);

      await user.addLoginHistory({ ip, ...deviceInfo, location, success: false, failureReason: 'Invalid password' });
      await user.incFailedLoginAttempts();
      await user.reload();

      if (user.isLocked()) {
        await AuditLogService.logAccountLocked(user, req, 'Too many failed login attempts');
        await AlertService.sendAccountLockedNotification(user, 'Too many failed login attempts');
        return ApiResponse.error(res, 'Account has been locked due to too many failed login attempts. Please try again in 24 hours.', 429);
      }

      const attemptsLeft = 5 - user.failedLoginAttempts;
      return res.status(401).json({
        success: false,
        message: `Invalid email or password. ${attemptsLeft} attempts remaining before account lockout.`,
        requireCaptcha: user.failedLoginAttempts >= 3
      });
    }

    const isTrustedDevice = user.isDeviceTrusted(deviceFingerprint);
    if (!isTrustedDevice && isSuspicious) {
      return res.status(403).json({
        success: false,
        message: 'Unusual login detected. Please verify your identity.',
        requireVerification: true
      });
    }

    await user.resetFailedLoginAttempts();

    await AuditLogService.logLoginSuccess(user, req, riskAssessment.riskScore);
    const auditLog = await AuditLogService.logLoginSuccess(user, req, riskAssessment.riskScore);
    if (auditLog) await SecurityWatcherService.processAuditLog(auditLog);

    await user.addLoginHistory({ ip, ...deviceInfo, location, success: true });

    if (!isTrustedDevice) {
      await user.addTrustedDevice(deviceFingerprint, deviceInfo.device);
      await AuditLogService.logDeviceTrusted(user, deviceFingerprint, deviceInfo.device, req);
    } else {
      await user.updateTrustedDeviceUsage(deviceFingerprint);
    }

    logger.info('User logged in', { email: user.email, ip });
    return sendTokenResponse(user, 200, res);
  },

  async getMe(req, res) {
    const user = await UserRepository.findById(req.user.id);
    return ApiResponse.success(res, {
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        permissions: user.permissions,
        isVerified: user.isVerified,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin
      }
    });
  },

  async logout(req, res) {
    await AuditLogService.logLogout(req.user, req);
    await AuditLogService.logTokenRevoked(req.user, req, 'logout');
    await req.user.clearRefreshTokens();

    res.clearCookie('jwt', { httpOnly: true, secure: true, sameSite: 'strict', path: '/' });
    res.clearCookie('refreshToken', { httpOnly: true, secure: true, sameSite: 'strict', path: '/' });

    logger.info('User logged out', { email: req.user.email });
    return ApiResponse.success(res, {}, 'Logged out successfully');
  },

  async verifyEmail(req, res) {
    const user = await UserRepository.findById(req.user.id);
    user.isVerified = true;
    await user.save();
    return ApiResponse.success(res, {}, 'Email verified successfully');
  },

  async verifyOTP(req, res) {
    const { email, otp } = req.body;
    const user = await UserRepository.findByEmail(email);
    if (!user) throw new NotFoundError('User');

    if (user.verifyOTP(otp)) {
      await user.clearOTP();
      user.isVerified = true;
      await user.save();
      await AuditLogService.logOTPVerification(user, req, true);
      await AuditLogService.logEmailVerified(user, req);
      return sendTokenResponse(user, 200, res);
    }

    await AuditLogService.logOTPVerification(user, req, false);
    return ApiResponse.error(res, 'Invalid or expired OTP', 400);
  },

  async resendOTP(req, res) {
    const { email } = req.body;
    const user = await UserRepository.findByEmail(email);
    if (!user) throw new NotFoundError('User');

    const otp = await user.generateOTP();
    logger.info('OTP resent', { email: user.email });

    return ApiResponse.success(res, {
      otp: process.env.NODE_ENV === 'development' ? otp : undefined
    }, 'OTP sent successfully');
  },

  async refreshToken(req, res) {
    return refreshAccessToken(req, res);
  },

  async updateRole(req, res) {
    const { userId, role } = req.body;
    const result = await UserRepository.updateRole(userId, role);
    if (!result) throw new NotFoundError('User');

    await AuditLogService.logRoleUpdate(result.user, role, req.user, req);
    await AlertService.sendRoleChangeNotification(result.user, result.previousRole, role);

    return ApiResponse.success(res, {
      user: { id: result.user._id, email: result.user.email, role: result.user.role }
    }, 'Role updated successfully');
  },

  async updatePermissions(req, res) {
    const { userId, permissions } = req.body;
    const result = await UserRepository.updatePermissions(userId, permissions);
    if (!result) throw new NotFoundError('User');

    await AuditLogService.logPermissionUpdate(result.user, permissions, req.user, req);

    return ApiResponse.success(res, {
      user: { id: result.user._id, email: result.user.email, permissions: result.user.permissions }
    }, 'Permissions updated successfully');
  },

  async getLoginHistory(req, res) {
    const user = await UserRepository.findById(req.user.id);
    return ApiResponse.success(res, { loginHistory: user.loginHistory });
  },

  async getTrustedDevices(req, res) {
    const user = await UserRepository.findById(req.user.id);
    return ApiResponse.success(res, { trustedDevices: user.trustedDevices });
  },

  async removeTrustedDevice(req, res) {
    const { fingerprint } = req.params;
    const user = await UserRepository.findById(req.user.id);
    await user.removeTrustedDevice(fingerprint);
    await AuditLogService.logDeviceRemoved(user, fingerprint, req);
    return ApiResponse.success(res, {}, 'Trusted device removed successfully');
  },

  async forgotPassword(req, res) {
    const { email } = req.body;
    const user = await UserRepository.findByEmail(email);
    
    // Always return success to prevent email enumeration
    if (!user) {
      return ApiResponse.success(res, {}, 
        'If an account with that email exists, a password reset link has been sent.');
    }

    // Generate secure reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = await bcrypt.hash(resetToken, 10);
    const resetTokenExpiry = Date.now() + 3600000; // 1 hour

    user.resetPasswordToken = resetTokenHash;
    user.resetPasswordExpires = resetTokenExpiry;
    await user.save();

    // Send reset email
    try {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:8000'}/password-reset.html?token=${resetToken}`;
      
      // In production, configure actual email service
      if (process.env.NODE_ENV === 'production') {
        const transporter = nodemailer.createTransport({
          host: process.env.EMAIL_HOST,
          port: process.env.EMAIL_PORT,
          secure: false,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });

        await transporter.sendMail({
          from: process.env.EMAIL_FROM || 'noreply@agent-router.com',
          to: user.email,
          subject: 'Password Reset Request - Agent Router',
          html: `
            <h2>Password Reset Request</h2>
            <p>You requested a password reset for your Agent Router account.</p>
            <p>Click the link below to reset your password (valid for 1 hour):</p>
            <a href="${resetUrl}">Reset Password</a>
            <p>If you didn't request this, please ignore this email.</p>
            <p>This link will expire in 1 hour.</p>
          `
        });
      } else {
        // Development: log the reset URL
        logger.info('Password reset URL (development):', { resetUrl, email: user.email });
      }

      await AuditLogService.logEvent(
        { eventType: 'PASSWORD_RESET_REQUEST', status: 'SUCCESS', riskScore: 0 },
        req,
        { email: user.email }
      );

      return ApiResponse.success(res, {},
        'If an account with that email exists, a password reset link has been sent.');
    } catch (error) {
      logger.error('Password reset email failed', { error, email: user.email });
      // Still return success to prevent email enumeration
      return ApiResponse.success(res, {},
        'If an account with that email exists, a password reset link has been sent.');
    }
  },

  async resetPassword(req, res) {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!password || !confirmPassword) {
      return ApiResponse.error(res, 'Please provide password and confirm password', 400);
    }

    if (password !== confirmPassword) {
      return ApiResponse.error(res, 'Passwords do not match', 400);
    }

    // Find user with valid reset token
    const users = await UserRepository.findWithResetToken();
    
    let user = null;
    for (const u of users) {
      if (u.resetPasswordToken && u.resetPasswordExpires > Date.now()) {
        const isValid = await bcrypt.compare(token, u.resetPasswordToken);
        if (isValid) {
          user = u;
          break;
        }
      }
    }

    if (!user) {
      return ApiResponse.error(res, 'Invalid or expired password reset token', 400);
    }

    // Validate password strength
    if (password.length < 12) {
      return ApiResponse.error(res, 'Password must be at least 12 characters long', 400);
    }

    const uniqueChars = new Set(password);
    if (uniqueChars.size < 6) {
      return ApiResponse.error(res, 'Password must contain at least 6 different characters', 400);
    }

    // Update password
    const salt = await bcrypt.genSalt(12);
    user.password = await bcrypt.hash(password, salt);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    // Invalidate all sessions for security
    await user.clearRefreshTokens();

    await AuditLogService.logEvent(
      { eventType: 'PASSWORD_RESET', status: 'SUCCESS', riskScore: 0 },
      req,
      { userId: user._id, email: user.email }
    );

    logger.info('Password reset successful', { email: user.email });
    return ApiResponse.success(res, {}, 'Password has been reset successfully. Please login with your new password.');
  }
};

module.exports = authController;
