const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authValidator = require('../validators/authValidator');
const { protect, authorize } = require('../middleware/auth');
const { 
  authLimiter, 
  registerLimiter, 
  checkAccountLock,
  passwordResetLimiter,
  otpLimiter,
  sensitiveLimiter
} = require('../middleware/rateLimiter');

// @route   POST /api/auth/register
router.post('/register', registerLimiter, authValidator.validateRegister, authController.register);

// @route   POST /api/auth/login
router.post('/login', authLimiter, checkAccountLock, authValidator.validateLogin, authController.login);

// @route   GET /api/auth/me
router.get('/me', protect, authController.getMe);

// @route   POST /api/auth/logout
router.post('/logout', protect, authController.logout);

// @route   POST /api/auth/verify-email
router.post('/verify-email', protect, authController.verifyEmail);

// @route   POST /api/auth/verify-otp
router.post('/verify-otp', otpLimiter, authValidator.validateOTP, authController.verifyOTP);

// @route   POST /api/auth/resend-otp
router.post('/resend-otp', otpLimiter, authValidator.validateResendOTP, authController.resendOTP);

// @route   POST /api/auth/refresh-token
router.post('/refresh-token', authController.refreshToken);

// @route   PUT /api/auth/update-role
router.put('/update-role', protect, authorize('admin'), authValidator.validateUpdateRole, authController.updateRole);

// @route   PUT /api/auth/update-permissions
router.put('/update-permissions', protect, authorize('admin'), authValidator.validateUpdatePermissions, authController.updatePermissions);

// @route   POST /api/auth/forgot-password
router.post('/forgot-password', passwordResetLimiter, authController.forgotPassword);

// @route   POST /api/auth/reset-password/:token
router.post('/reset-password/:token', passwordResetLimiter, authController.resetPassword);

// @route   PUT /api/auth/update-role
router.put('/update-role', protect, authorize('admin'), sensitiveLimiter, authValidator.validateUpdateRole, authController.updateRole);

// @route   PUT /api/auth/update-permissions
router.put('/update-permissions', protect, authorize('admin'), sensitiveLimiter, authValidator.validateUpdatePermissions, authController.updatePermissions);

// @route   GET /api/auth/login-history
router.get('/login-history', protect, authController.getLoginHistory);

// @route   GET /api/auth/trusted-devices
router.get('/trusted-devices', protect, authController.getTrustedDevices);

// @route   DELETE /api/auth/trusted-devices/:fingerprint
router.delete('/trusted-devices/:fingerprint', protect, authController.removeTrustedDevice);

module.exports = router;
