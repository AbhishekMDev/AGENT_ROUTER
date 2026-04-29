const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');
const { oauthConfig } = require('../config/oauth');

/**
 * OAuth Controller - Production-grade OAuth2 login flow
 * 
 * Flow:
 * 1. User initiates login → Redirect to provider
 * 2. Provider authenticates user → Returns authorization code
 * 3. Backend exchanges code for tokens
 * 4. Backend validates tokens and extracts identity
 * 5. Backend links/creates user account
 * 6. Backend issues JWT session tokens
 */

// Generate JWT tokens for authenticated user
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '15m' }
  );

  const refreshToken = require('crypto').randomBytes(40).toString('hex');

  return { accessToken, refreshToken };
};

// Set secure cookies with tokens
const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie('jwt', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000 // 15 minutes
  });

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  });
};

/**
 * Handle OAuth callback from provider
 * This is where the magic happens after user approves login
 */
const handleOAuthCallback = async (req, res) => {
  try {
    const oauthUser = req.user; // Populated by Passport strategy

    if (!oauthUser || !oauthUser.email) {
      logger.error('OAuth callback failed - no user data', {
        provider: oauthUser?.provider
      });
      return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:8000'}/login?error=oauth_failed`);
    }

    logger.info('Processing OAuth callback', {
      provider: oauthUser.provider,
      email: oauthUser.email
    });

    // ==========================================
    // STEP 1: Find or create user
    // ==========================================
    let user = await User.findOne({
      $or: [
        { email: oauthUser.email.toLowerCase() },
        { 'oauthAccounts.provider': oauthUser.provider, 'oauthAccounts.providerId': oauthUser.providerId }
      ]
    });

    const isNewUser = !user;

    if (user) {
      // ==========================================
      // CASE 1: User exists - Link OAuth account
      // ==========================================
      logger.info('Existing user logging in via OAuth', {
        userId: user._id,
        email: user.email,
        provider: oauthUser.provider
      });

      // Check if this OAuth provider is already linked
      const existingProvider = user.oauthAccounts?.find(
        acc => acc.provider === oauthUser.provider
      );

      if (!existingProvider) {
        // Link new OAuth provider to existing account
        user.oauthAccounts = user.oauthAccounts || [];
        user.oauthAccounts.push({
          provider: oauthUser.provider,
          providerId: oauthUser.providerId,
          linkedAt: new Date(),
          accessToken: oauthUser.accessToken,
          refreshToken: oauthUser.refreshToken
        });
        await user.save();

        logger.audit('OAuth account linked', {
          userId: user._id,
          provider: oauthUser.provider
        });
      }
    } else {
      // ==========================================
      // CASE 2: New user - Create account
      // ==========================================
      logger.info('Creating new user via OAuth', {
        email: oauthUser.email,
        provider: oauthUser.provider
      });

      user = new User({
        firstName: oauthUser.firstName || 'User',
        lastName: oauthUser.lastName || '',
        email: oauthUser.email.toLowerCase(),
        password: require('crypto').randomBytes(20).toString('hex'), // Random password for OAuth users
        role: 'user',
        isVerified: true, // OAuth emails are pre-verified
        oauthAccounts: [{
          provider: oauthUser.provider,
          providerId: oauthUser.providerId,
          linkedAt: new Date(),
          accessToken: oauthUser.accessToken,
          refreshToken: oauthUser.refreshToken
        }]
      });

      await user.save();

      logger.audit('New user created via OAuth', {
        userId: user._id,
        email: user.email,
        provider: oauthUser.provider
      });
    }

    // ==========================================
    // STEP 2: Generate tokens
    // ==========================================
    const { accessToken, refreshToken } = generateTokens(user);

    // Store refresh token (hashed)
    await user.addRefreshToken(refreshToken);

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // ==========================================
    // STEP 3: Set secure cookies
    // ==========================================
    setAuthCookies(res, accessToken, refreshToken);

    logger.security('OAuth login successful', {
      userId: user._id,
      email: user.email,
      provider: oauthUser.provider,
      isNewUser
    });

    // ==========================================
    // STEP 4: Redirect to dashboard
    // ==========================================
    const redirectUrl = req.session.oauthRedirect || `${process.env.FRONTEND_URL || 'http://localhost:8000'}/profile`;
    delete req.session.oauthRedirect;

    return res.redirect(redirectUrl);

  } catch (error) {
    logger.error('OAuth callback error', {
      error: error.message,
      stack: error.stack,
      provider: req.user?.provider
    });

    return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:8000'}/login?error=oauth_error`);
  }
};

/**
 * Initiate OAuth login - Redirect user to provider
 */
const initiateOAuthLogin = (req, res, next) => {
  const { provider } = req.params;

  // Store intended redirect URL in session
  const redirectUrl = req.query.redirect || req.headers.referer;
  if (redirectUrl) {
    req.session.oauthRedirect = redirectUrl;
  }

  logger.info('Initiating OAuth login', {
    provider,
    redirectUrl: redirectUrl || 'default'
  });

  // Passport will handle the redirect
  next();
};

/**
 * Handle OAuth authentication failure
 */
const handleOAuthFailure = (req, res) => {
  const error = req.query.error || 'authentication_failed';
  const errorDescription = req.query.error_description || 'User denied access or an error occurred';

  logger.warn('OAuth authentication failed', {
    error,
    errorDescription,
    provider: req.params.provider
  });

  return res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:8000'}/login?error=${error}`);
};

/**
 * Get OAuth configuration for frontend
 * Returns enabled providers and their authorization URLs
 */
const getOAuthConfig = (req, res) => {
  const config = {
    providers: {},
    callbackUrl: process.env.FRONTEND_URL || 'http://localhost:8000'
  };

  // Only expose provider names and authorization endpoints (NOT secrets)
  if (process.env.GOOGLE_CLIENT_ID) {
    config.providers.google = {
      name: 'Google',
      authUrl: '/api/auth/oauth/google'
    };
  }

  if (process.env.GITHUB_CLIENT_ID) {
    config.providers.github = {
      name: 'GitHub',
      authUrl: '/api/auth/oauth/github'
    };
  }

  if (process.env.MICROSOFT_CLIENT_ID) {
    config.providers.microsoft = {
      name: 'Microsoft',
      authUrl: '/api/auth/oauth/microsoft'
    };
  }

  res.json({
    success: true,
    config
  });
};

/**
 * Unlink OAuth account from user
 */
const unlinkOAuthAccount = async (req, res) => {
  try {
    const { provider } = req.params;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Remove OAuth account
    user.oauthAccounts = user.oauthAccounts.filter(acc => acc.provider !== provider);

    // Prevent unlinking if it's the only login method
    if (user.oauthAccounts.length === 0 && !user.password) {
      return res.status(400).json({
        success: false,
        message: 'Cannot unlink last OAuth account. Please set a password first.'
      });
    }

    await user.save();

    logger.audit('OAuth account unlinked', {
      userId,
      email: user.email,
      provider
    });

    res.json({
      success: true,
      message: `${provider} account unlinked successfully`
    });

  } catch (error) {
    logger.error('Unlink OAuth account error', {
      error: error.message,
      userId: req.user.id
    });

    res.status(500).json({
      success: false,
      message: 'Failed to unlink OAuth account'
    });
  }
};

module.exports = {
  handleOAuthCallback,
  initiateOAuthLogin,
  handleOAuthFailure,
  getOAuthConfig,
  unlinkOAuthAccount
};
