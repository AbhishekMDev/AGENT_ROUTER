const fs = require('fs');
const path = require('path');
const SentryService = require('../services/sentryService');

const LOG_LEVELS = {
  ERROR: 'ERROR',
  WARN: 'WARN',
  INFO: 'INFO',
  DEBUG: 'DEBUG',
  AUDIT: 'AUDIT',
  SECURITY: 'SECURITY'
};

const LOG_COLORS = {
  ERROR: '\x1b[31m',
  WARN: '\x1b[33m',
  INFO: '\x1b[36m',
  DEBUG: '\x1b[37m',
  AUDIT: '\x1b[35m',
  SECURITY: '\x1b[31m',
  RESET: '\x1b[0m'
};

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Log file streams
const logFiles = {
  error: fs.createWriteStream(path.join(logsDir, 'error.log'), { flags: 'a' }),
  audit: fs.createWriteStream(path.join(logsDir, 'audit.log'), { flags: 'a' }),
  security: fs.createWriteStream(path.join(logsDir, 'security.log'), { flags: 'a' }),
  combined: fs.createWriteStream(path.join(logsDir, 'combined.log'), { flags: 'a' })
};

function formatMessage(level, message, meta = {}) {
  const timestamp = new Date().toISOString();
  const metaStr = Object.keys(meta).length ? ` | ${JSON.stringify(meta)}` : '';
  return `${timestamp} [${level}] ${message}${metaStr}`;
}

function writeToFiles(level, formattedMessage) {
  // Write to combined log
  logFiles.combined.write(formattedMessage + '\n');
  
  // Write to specific log files
  if (level === LOG_LEVELS.ERROR) {
    logFiles.error.write(formattedMessage + '\n');
  } else if (level === LOG_LEVELS.AUDIT) {
    logFiles.audit.write(formattedMessage + '\n');
  } else if (level === LOG_LEVELS.SECURITY) {
    logFiles.security.write(formattedMessage + '\n');
  }
}

const logger = {
  error(message, meta = {}) {
    const formatted = formatMessage(LOG_LEVELS.ERROR, message, meta);
    console.error(`${LOG_COLORS.ERROR}${formatted}${LOG_COLORS.RESET}`);
    writeToFiles(LOG_LEVELS.ERROR, formatted);
    
    if (meta.error && SentryService.client) {
      SentryService.captureException(meta.error, { tags: meta.tags || {} });
    }
  },

  warn(message, meta = {}) {
    const formatted = formatMessage(LOG_LEVELS.WARN, message, meta);
    console.warn(`${LOG_COLORS.WARN}${formatted}${LOG_COLORS.RESET}`);
    writeToFiles(LOG_LEVELS.WARN, formatted);
  },

  info(message, meta = {}) {
    const formatted = formatMessage(LOG_LEVELS.INFO, message, meta);
    console.info(`${LOG_COLORS.INFO}${formatted}${LOG_COLORS.RESET}`);
    writeToFiles(LOG_LEVELS.INFO, formatted);
  },

  debug(message, meta = {}) {
    if (process.env.NODE_ENV === 'development') {
      const formatted = formatMessage(LOG_LEVELS.DEBUG, message, meta);
      console.debug(`${LOG_COLORS.DEBUG}${formatted}${LOG_COLORS.RESET}`);
      writeToFiles(LOG_LEVELS.DEBUG, formatted);
    }
  },

  audit(message, meta = {}) {
    const formatted = formatMessage(LOG_LEVELS.AUDIT, message, meta);
    console.log(`${LOG_COLORS.AUDIT}${formatted}${LOG_COLORS.RESET}`);
    writeToFiles(LOG_LEVELS.AUDIT, formatted);
    
    // Always send audit logs to Sentry in production
    if (SentryService.client && process.env.NODE_ENV === 'production') {
      SentryService.captureMessage(`AUDIT: ${message}`, {
        level: 'info',
        tags: { type: 'audit' },
        extra: meta
      });
    }
  },

  security(message, meta = {}) {
    const formatted = formatMessage(LOG_LEVELS.SECURITY, message, meta);
    console.log(`${LOG_COLORS.SECURITY}${formatted}${LOG_COLORS.RESET}`);
    writeToFiles(LOG_LEVELS.SECURITY, formatted);
    
    // Always send security events to Sentry
    if (SentryService.client) {
      SentryService.captureMessage(`SECURITY: ${message}`, {
        level: 'warning',
        tags: { type: 'security' },
        extra: meta
      });
    }
  },

  // Request logging middleware
  requestLogger(req, res, next) {
    const start = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - start;
      const logData = {
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip,
        userAgent: req.headers['user-agent']
      };

      // Log errors and slow requests
      if (res.statusCode >= 400) {
        this.warn(`HTTP ${res.statusCode}`, logData);
      } else if (duration > 1000) {
        this.warn('Slow request', { ...logData, duration: `${duration}ms` });
      } else {
        this.info('Request', logData);
      }
    });
    
    next();
  }
};

// Graceful shutdown - close log files
process.on('SIGTERM', () => {
  Object.values(logFiles).forEach(stream => stream.end());
});

process.on('SIGINT', () => {
  Object.values(logFiles).forEach(stream => stream.end());
});

module.exports = logger;
