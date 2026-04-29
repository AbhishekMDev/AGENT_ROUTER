const express = require('express');
const router = express.Router();
const passport = require('passport');
const oauthController = require('../controllers/oauthController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

// Rate limiting for OAuth endpoints
const oauthLimiter = require('express-rate-limit')({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 OAuth attempts per 15 minutes
  message: {
    success: false,
    message: 'Too many OAuth attempts, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * Get OAuth configuration for frontend
 * @route GET /api/auth/oauth/config
 */
router.get('/config', oauthController.getOAuthConfig);

// ==========================================
// Google OAuth Routes
// ==========================================

/**
 * Initiate Google OAuth login
 * @route GET /api/auth/oauth/google
 */
router.get(
  '/google',
  oauthLimiter,
  oauthController.initiateOAuthLogin,
  passport.authenticate('google', {
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account', // Force account selection
    accessType: 'offline', // Get refresh token
    state: 'random_state_string' // CSRF protection (Passport handles this)
  })
);

/**
 * Google OAuth callback
 * @route GET /api/auth/oauth/google/callback
 */
router.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: '/api/auth/oauth/failure',
    session: true
  }),
  oauthController.handleOAuthCallback
);

// ==========================================
// GitHub OAuth Routes
// ==========================================

/**
 * Initiate GitHub OAuth login
 * @route GET /api/auth/oauth/github
 */
router.get(
  '/github',
  oauthLimiter,
  oauthController.initiateOAuthLogin,
  passport.authenticate('github', {
    scope: ['read:user', 'user:email'],
    allowSignup: true,
    state: 'random_state_string'
  })
);

/**
 * GitHub OAuth callback
 * @route GET /api/auth/oauth/github/callback
 */
router.get(
  '/github/callback',
  passport.authenticate('github', {
    failureRedirect: '/api/auth/oauth/failure',
    session: true
  }),
  oauthController.handleOAuthCallback
);

// ==========================================
// Microsoft OAuth Routes
// ==========================================

/**
 * Initiate Microsoft OAuth login
 * @route GET /api/auth/oauth/microsoft
 */
router.get(
  '/microsoft',
  oauthLimiter,
  oauthController.initiateOAuthLogin,
  passport.authenticate('microsoft', {
    scope: ['openid', 'profile', 'email', 'offline_access'],
    prompt: 'select_account',
    state: 'random_state_string'
  })
);

/**
 * Microsoft OAuth callback
 * @route GET /api/auth/oauth/microsoft/callback
 */
router.get(
  '/microsoft/callback',
  passport.authenticate('microsoft', {
    failureRedirect: '/api/auth/oauth/failure',
    session: true
  }),
  oauthController.handleOAuthCallback
);

// ==========================================
// OAuth Failure Handler
// ==========================================

/**
 * Handle OAuth authentication failure
 * @route GET /api/auth/oauth/failure
 */
router.get('/failure', oauthController.handleOAuthFailure);

// ==========================================
// OAuth Account Management (Protected)
// ==========================================

/**
 * Unlink OAuth account from user
 * @route DELETE /api/auth/oauth/unlink/:provider
 */
router.delete('/unlink/:provider', protect, oauthController.unlinkOAuthAccount);

/**
 * Get linked OAuth accounts
 * @route GET /api/auth/oauth/accounts
 */
router.get('/accounts', protect, async (req, res) => {
  try {
    const user = await require('../models/User').findById(req.user.id);
    
    res.json({
      success: true,
      accounts: user.oauthAccounts || []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve OAuth accounts'
    });
  }
});

module.exports = router;
