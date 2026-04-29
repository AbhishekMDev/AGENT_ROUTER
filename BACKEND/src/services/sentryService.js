const Sentry = require('@sentry/node');

class SentryService {
  /**
   * Initialize Sentry
   */
  static initialize() {
    if (!process.env.SENTRY_DSN) {
      console.log('Sentry DSN not configured. Sentry integration disabled.');
      return;
    }

    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
      tracesSampleRate: process.env.SENTRY_TRACES_SAMPLE_RATE || 1.0,
      beforeSend(event, hint) {
        // Filter out sensitive data
        if (event.request) {
          delete event.request.cookies;
          delete event.request.headers;
        }
        
        // Add custom context
        event.tags = {
          ...event.tags,
          service: 'agent-router-auth',
          environment: process.env.NODE_ENV || 'development'
        };

        return event;
      }
    });

    console.log('Sentry initialized successfully');
  }

  /**
   * Capture an exception
   */
  static captureException(error, context = {}) {
    Sentry.withScope((scope) => {
      if (context.user) {
        scope.setUser(context.user);
      }
      if (context.tags) {
        Object.keys(context.tags).forEach(key => {
          scope.setTag(key, context.tags[key]);
        });
      }
      if (context.extra) {
        Object.keys(context.extra).forEach(key => {
          scope.setExtra(key, context.extra[key]);
        });
      }
      Sentry.captureException(error);
    });
  }

  /**
   * Capture a message
   */
  static captureMessage(message, level = 'info', context = {}) {
    Sentry.withScope((scope) => {
      if (context.user) {
        scope.setUser(context.user);
      }
      if (context.tags) {
        Object.keys(context.tags).forEach(key => {
          scope.setTag(key, context.tags[key]);
        });
      }
      if (context.extra) {
        Object.keys(context.extra).forEach(key => {
          scope.setExtra(key, context.extra[key]);
        });
      }
      Sentry.captureMessage(message, level);
    });
  }

  /**
   * Capture authentication error
   */
  static captureAuthError(error, userId, email, ip) {
    this.captureException(error, {
      tags: {
        category: 'authentication',
        userId: userId,
        email: email,
        ip: ip
      },
      extra: {
        errorType: error.name,
        errorMessage: error.message
      }
    });
  }

  /**
   * Capture security event
   */
  static captureSecurityEvent(eventType, details) {
    this.captureMessage(`Security Event: ${eventType}`, 'warning', {
      tags: {
        category: 'security',
        eventType: eventType
      },
      extra: details
    });
  }

  /**
   * Capture API error
   */
  static captureAPIError(error, route, method, statusCode) {
    this.captureException(error, {
      tags: {
        category: 'api',
        route: route,
        method: method,
        statusCode: statusCode
      },
      extra: {
        errorType: error.name,
        errorMessage: error.message
      }
    });
  }

  /**
   * Capture database error
   */
  static captureDatabaseError(error, operation, collection) {
    this.captureException(error, {
      tags: {
        category: 'database',
        operation: operation,
        collection: collection
      },
      extra: {
        errorType: error.name,
        errorMessage: error.message
      }
    });
  }

  /**
   * Set user context
   */
  static setUser(user) {
    Sentry.setUser({
      id: user._id,
      email: user.email,
      role: user.role,
      ip: user.ip
    });
  }

  /**
   * Clear user context
   */
  static clearUser() {
    Sentry.setUser(null);
  }

  /**
   * Add breadcrumb
   */
  static addBreadcrumb(category, message, level = 'info', data = {}) {
    Sentry.addBreadcrumb({
      category,
      message,
      level,
      data
    });
  }

  /**
   * Capture login failure spike
   */
  static captureLoginFailureSpike(count, timeWindow) {
    this.captureMessage(
      `Login failure spike detected: ${count} failures in ${timeWindow}ms`,
      'error',
      {
        tags: {
          category: 'security',
          alertType: 'LOGIN_FAILURE_SPIKE'
        },
        extra: {
          failureCount: count,
          timeWindow: timeWindow
        }
      }
    );
  }

  /**
   * Capture brute force attempt
   */
  static captureBruteForceAttempt(ip, attemptCount) {
    this.captureMessage(
      `Brute force attempt detected from IP: ${ip}`,
      'error',
      {
        tags: {
          category: 'security',
          alertType: 'BRUTE_FORCE',
          ip: ip
        },
        extra: {
          attemptCount: attemptCount
        }
      }
    );
  }

  /**
   * Capture suspicious activity
   */
  static captureSuspiciousActivity(userId, email, activityType, details) {
    this.captureMessage(
      `Suspicious activity detected for user: ${email}`,
      'warning',
      {
        tags: {
          category: 'security',
          alertType: 'SUSPICIOUS_ACTIVITY',
          activityType: activityType,
          userId: userId,
          email: email
        },
        extra: details
      }
    );
  }
}

module.exports = SentryService;
