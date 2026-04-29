require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const passport = require('passport');
const SentryService = require('./services/sentryService');
const { generalLimiter } = require('./middleware/rateLimiter');
const { globalErrorHandler } = require('./utils/errorHandler');
const logger = require('./utils/logger');
const { initializeOAuth } = require('./config/oauth');
const routes = require('./routes');

// Validate environment variables before starting
const validateEnvironment = () => {
  const required = ['JWT_SECRET', 'SESSION_SECRET', 'MONGODB_URI'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  
  // Check for weak/default secrets
  const weakSecrets = [
    'your_jwt_secret_key_here_change_in_production',
    'your_session_secret_key_here_change_in_production',
    'change_me',
    'secret',
    'password'
  ];
  
  if (weakSecrets.includes(process.env.JWT_SECRET)) {
    throw new Error('SECURITY ERROR: JWT_SECRET must be changed from default value. Generate a strong random secret.');
  }
  
  if (weakSecrets.includes(process.env.SESSION_SECRET)) {
    throw new Error('SECURITY ERROR: SESSION_SECRET must be changed from default value. Generate a strong random secret.');
  }
  
  // JWT_SECRET should be at least 32 characters
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error('SECURITY ERROR: JWT_SECRET must be at least 32 characters long for adequate security.');
  }
  
  // SESSION_SECRET should be at least 32 characters
  if (process.env.SESSION_SECRET.length < 32) {
    throw new Error('SECURITY ERROR: SESSION_SECRET must be at least 32 characters long for adequate security.');
  }
  
  console.log('✓ Environment variables validated successfully');
};

validateEnvironment();

// Initialize Sentry
SentryService.initialize();

// Initialize OAuth strategies
initializeOAuth();

const app = express();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/agent-router-auth')
  .then(() => logger.info('MongoDB connected successfully'))
  .catch(err => {
    logger.error('MongoDB connection error', { error: err });
    SentryService.captureException(err);
    process.exit(1);
  });

// ============================================================
// SECURITY HEADERS - Comprehensive protection
// ============================================================
app.use(helmet({
  // Content Security Policy
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://*.sentry.io'],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  
  // HTTP Strict Transport Security
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true
  },
  
  // Prevent MIME type sniffing
  noSniff: true,
  
  // Referrer Policy
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  
  // Cross-Origin policies
  crossOriginResourcePolicy: { policy: 'same-origin' },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: { policy: 'same-origin' },
  
  // DNS Prefetch Control
  dnsPrefetchControl: { allow: false },
  
  // Frame Guard (prevent clickjacking)
  frameguard: { action: 'deny' },
  
  // Hide X-Powered-By
  hidePoweredBy: true,
  
  // IE No Open
  ieNoOpen: true,
  
  // Permitted Cross-Domain Policies
  permittedCrossDomainPolicies: { permittedPolicies: 'none' }
}));

// Additional security headers
app.use((req, res, next) => {
  // Prevent caching of sensitive data
  res.header('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.header('Pragma', 'no-cache');
  res.header('Expires', '0');
  res.header('Surrogate-Control', 'no-store');
  
  // Remove server header
  res.removeHeader('X-Powered-By');
  
  next();
});

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:8000', 'http://127.0.0.1:8000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset']
}));

// Body parser middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parser middleware
app.use(cookieParser());

// Session middleware (for session cookies)
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    sameSite: 'strict'
  }
}));

// Initialize Passport for OAuth
app.use(passport.initialize());
app.use(passport.session());

// Apply general rate limiting
app.use('/api/', generalLimiter);

// Request logging middleware
app.use(logger.requestLogger);

// API routes
app.use('/api', routes);

// OAuth routes (must be after passport initialization)
const oauthRoutes = require('./routes/oauth');
app.use('/api/auth/oauth', oauthRoutes);

// Serve static files from public directory
app.use(express.static(__dirname + '/../public'));

// Serve admin dashboard
app.get('/admin-dashboard', (req, res) => {
  res.sendFile(__dirname + '/../public/admin-dashboard.html');
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error('Global Error Handler', {
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip
  });
  globalErrorHandler(err, req, res, next);
});

// Log unhandled rejections and exceptions
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason: reason?.message || reason, stack: reason?.stack });
  SentryService.captureException(reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
  SentryService.captureException(error);
  process.exit(1);
});

module.exports = app;
