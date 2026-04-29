const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const MicrosoftStrategy = require('passport-microsoft').Strategy;
const logger = require('../utils/logger');

// OAuth configuration from environment variables
const oauthConfig = {
  google: {
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/api/auth/oauth/google/callback',
    scope: ['openid', 'email', 'profile']
  },
  github: {
    clientID: process.env.GITHUB_CLIENT_ID,
    clientSecret: process.env.GITHUB_CLIENT_SECRET,
    callbackURL: process.env.GITHUB_CALLBACK_URL || 'http://localhost:3000/api/auth/oauth/github/callback',
    scope: ['read:user', 'user:email']
  },
  microsoft: {
    clientID: process.env.MICROSOFT_CLIENT_ID,
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
    callbackURL: process.env.MICROSOFT_CALLBACK_URL || 'http://localhost:3000/api/auth/oauth/microsoft/callback',
    scope: ['openid', 'profile', 'email', 'offline_access'],
    tenant: process.env.MICROSOFT_TENANT || 'common'
  }
};

// Validate OAuth configuration
const validateOAuthConfig = () => {
  const missing = [];

  if (!oauthConfig.google.clientID || !oauthConfig.google.clientSecret) {
    missing.push('Google OAuth credentials');
  }
  if (!oauthConfig.github.clientID || !oauthConfig.github.clientSecret) {
    missing.push('GitHub OAuth credentials');
  }
  if (!oauthConfig.microsoft.clientID || !oauthConfig.microsoft.clientSecret) {
    missing.push('Microsoft OAuth credentials');
  }

  if (missing.length > 0) {
    logger.warn('OAuth configuration incomplete', { missing });
    return false;
  }

  logger.info('OAuth configuration validated successfully');
  return true;
};

// Initialize OAuth strategies
const initializeOAuth = () => {
  // Skip if configuration is incomplete (development mode)
  if (!validateOAuthConfig()) {
    logger.warn('OAuth strategies not initialized - missing credentials');
    return;
  }

  // ==========================================
  // Google OAuth Strategy
  // ==========================================
  passport.use(
    new GoogleStrategy(
      {
        clientID: oauthConfig.google.clientID,
        clientSecret: oauthConfig.google.clientSecret,
        callbackURL: oauthConfig.google.callbackURL,
        passReqToCallback: true
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const providerId = profile.id;

          if (!email) {
            return done(new Error('No email provided by Google'), null);
          }

          logger.audit('Google OAuth callback received', {
            email,
            providerId,
            displayName: profile.displayName
          });

          // Return profile data for controller to handle
          return done(null, {
            provider: 'google',
            providerId,
            email,
            firstName: profile.name?.givenName || '',
            lastName: profile.name?.familyName || '',
            avatar: profile.photos?.[0]?.value,
            accessToken,
            refreshToken
          });
        } catch (error) {
          logger.error('Google OAuth strategy error', { error: error.message });
          return done(error, null);
        }
      }
    )
  );

  // ==========================================
  // GitHub OAuth Strategy
  // ==========================================
  passport.use(
    new GitHubStrategy(
      {
        clientID: oauthConfig.github.clientID,
        clientSecret: oauthConfig.github.clientSecret,
        callbackURL: oauthConfig.github.callbackURL,
        passReqToCallback: true,
        scope: oauthConfig.github.scope
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          const providerId = profile.id.toString();

          if (!email) {
            return done(new Error('No email provided by GitHub'), null);
          }

          logger.audit('GitHub OAuth callback received', {
            email,
            providerId,
            username: profile.username
          });

          return done(null, {
            provider: 'github',
            providerId,
            email,
            firstName: profile.displayName?.split(' ')[0] || '',
            lastName: profile.displayName?.split(' ').slice(1).join(' ') || '',
            avatar: profile.photos?.[0]?.value,
            accessToken,
            refreshToken
          });
        } catch (error) {
          logger.error('GitHub OAuth strategy error', { error: error.message });
          return done(error, null);
        }
      }
    )
  );

  // ==========================================
  // Microsoft OAuth Strategy
  // ==========================================
  passport.use(
    new MicrosoftStrategy(
      {
        clientID: oauthConfig.microsoft.clientID,
        clientSecret: oauthConfig.microsoft.clientSecret,
        callbackURL: oauthConfig.microsoft.callbackURL,
        tenant: oauthConfig.microsoft.tenant,
        passReqToCallback: true,
        scope: oauthConfig.microsoft.scope
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value || profile._json?.mail || profile._json?.userPrincipalName;
          const providerId = profile.id;

          if (!email) {
            return done(new Error('No email provided by Microsoft'), null);
          }

          logger.audit('Microsoft OAuth callback received', {
            email,
            providerId
          });

          return done(null, {
            provider: 'microsoft',
            providerId,
            email,
            firstName: profile.name?.givenName || '',
            lastName: profile.name?.familyName || '',
            avatar: null, // Microsoft doesn't provide avatar in basic profile
            accessToken,
            refreshToken
          });
        } catch (error) {
          logger.error('Microsoft OAuth strategy error', { error: error.message });
          return done(error, null);
        }
      }
    )
  );

  // Serialize user for session
  passport.serializeUser((user, done) => {
    done(null, user);
  });

  // Deserialize user from session
  passport.deserializeUser((user, done) => {
    done(null, user);
  });

  logger.info('OAuth strategies initialized successfully');
};

module.exports = {
  initializeOAuth,
  oauthConfig
};
