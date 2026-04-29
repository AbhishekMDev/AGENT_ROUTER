/**
 * Sentry Connector
 * Error tracking, performance monitoring, issue reporting
 */
const BaseConnector = require('./base-connector');

class SentryConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Sentry',
      description: 'Error tracking and performance monitoring for production applications',
      category: 'monitoring',
      icon: 'sentry',
      baseUrl: 'https://sentry.io/api/0',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 100 }
    });
    
    this.organization = config.organization;
    this.project = config.project;
    this.environment = config.environment || 'production';
    this.dsn = config.dsn;
    
    this.actions = [
      { id: 'capture', name: 'Capture Error', description: 'Send error to Sentry' },
      { id: 'captureException', name: 'Capture Exception', description: 'Send exception with context' },
      { id: 'captureMessage', name: 'Capture Message', description: 'Send custom message' },
      { id: 'configure', name: 'Configure Scope', description: 'Configure error scope' },
      { id: 'issues', name: 'Issues', description: 'Get issues from Sentry' },
      { id: 'events', name: 'Events', description: 'Get events from Sentry' },
      { id: 'releases', name: 'Releases', description: 'Manage releases' },
      { id: 'projects', name: 'Projects', description: 'Manage projects' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['token']);
    this.credentials.token = this.credentials.token;
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.request(`${this.baseUrl}/projects/`, {
        headers: this.buildAuthHeader()
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'capture': return this.captureError(params);
      case 'captureException': return this.captureException(params);
      case 'captureMessage': return this.captureMessage(params);
      case 'configure': return this.configureScope(params);
      case 'issues': return this.getIssues(params);
      case 'events': return this.getEvents(params);
      case 'releases': return this.manageReleases(params);
      case 'projects': return this.manageProjects(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async captureError({ error, context = {}, tags = {}, level = 'error' }) {
    const eventData = {
      message: error.message || error,
      level,
      environment: this.environment,
      tags: Object.entries(tags).map(([key, value]) => ({ key, value })),
      extra: context,
      timestamp: new Date().toISOString(),
      platform: 'node',
      server_name: context.serverName || 'agent-router'
    };

    if (error.stack) {
      eventData.stacktrace = {
        frames: this.parseStackTrace(error.stack)
      };
    }

    // Send to Sentry API
    try {
      const response = await this.request(`${this.baseUrl}/projects/${this.organization}/${this.project}/events/`, {
        method: 'POST',
        headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData)
      });

      return {
        sent: true,
        eventId: response.id || this.generateEventId(),
        message: 'Error sent to Sentry'
      };
    } catch (apiError) {
      // Fallback to DSN if API fails
      return this.sendViaDSN(eventData);
    }
  }

  async captureException({ exception, context = {}, tags = {} }) {
    return this.captureError({
      error: exception,
      context,
      tags: { ...tags, type: 'exception' },
      level: 'error'
    });
  }

  async captureMessage({ message, level = 'info', context = {}, tags = {} }) {
    const eventData = {
      message,
      level,
      environment: this.environment,
      tags: Object.entries(tags).map(([key, value]) => ({ key, value })),
      extra: context,
      timestamp: new Date().toISOString(),
      platform: 'node'
    };

    try {
      const response = await this.request(`${this.baseUrl}/projects/${this.organization}/${this.project}/events/`, {
        method: 'POST',
        headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData)
      });

      return {
        sent: true,
        eventId: response.id || this.generateEventId(),
        message: 'Message sent to Sentry'
      };
    } catch (apiError) {
      return this.sendViaDSN(eventData);
    }
  }

  async configureScope({ scope = {}, tags = {}, user = {} }) {
    // Configure Sentry scope for subsequent events
    this.currentScope = { scope, tags, user };
    
    return {
      configured: true,
      scope: this.currentScope,
      message: 'Sentry scope configured'
    };
  }

  async getIssues({ query, limit = 20, statsPeriod = '24h' }) {
    let url = `${this.baseUrl}/projects/${this.organization}/${this.project}/issues/?limit=${limit}&statsPeriod=${statsPeriod}`;
    if (query) url += `&query=${encodeURIComponent(query)}`;
    
    return this.request(url, {
      headers: this.buildAuthHeader()
    });
  }

  async getEvents({ query, limit = 50, field = 'title' }) {
    let url = `${this.baseUrl}/projects/${this.organization}/${this.project}/events/?limit=${limit}`;
    if (query) url += `&query=${encodeURIComponent(query)}`;
    if (field) url += `&field=${field}`;
    
    return this.request(url, {
      headers: this.buildAuthHeader()
    });
  }

  async manageReleases({ operation, version, projects, environment, commits }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/projects/${this.organization}/${this.project}/releases/`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        return this.request(`${this.baseUrl}/projects/${this.organization}/${this.project}/releases/`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({
            version,
            projects,
            environment,
            commits
          })
        });
      case 'get':
        return this.request(`${this.baseUrl}/projects/${this.organization}/${this.project}/releases/${version}/`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown release operation: ${operation}`);
    }
  }

  async manageProjects({ operation, projectId, name, slug, platform }) {
    switch (operation) {
      case 'list':
        return this.request(`${this.baseUrl}/organizations/${this.organization}/projects/`, {
          headers: this.buildAuthHeader()
        });
      case 'create':
        return this.request(`${this.baseUrl}/organizations/${this.organization}/projects/`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, slug, platform })
        });
      case 'get':
        return this.request(`${this.baseUrl}/projects/${this.organization}/${projectId}/`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown project operation: ${operation}`);
    }
  }

  // Helper methods
  parseStackTrace(stack) {
    if (!stack) return [];
    
    return stack.split('\n').map((line, index) => ({
      filename: line.match(/at\s+(.+?)\s+\(/)?.[1] || 'unknown',
      function: line.match(/at\s+.+?\.([^.]+)\s+\(/)?.[1] || 'unknown',
      lineno: 0,
      colno: 0,
      abs_path: '',
      context_line: '',
      in_app: true
    })).filter(frame => frame.filename !== 'unknown');
  }

  generateEventId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  async sendViaDSN(eventData) {
    // Fallback method using Sentry DSN
    if (!this.dsn) {
      throw new Error('No DSN configured and API request failed');
    }

    // This would typically use the Sentry SDK
    // For now, return a simulated response
    return {
      sent: false,
      error: 'API request failed, DSN fallback not implemented',
      message: 'Error could not be sent to Sentry'
    };
  }

  // Agent termination monitoring
  async logAgentTermination({ agentId, reason, status, duration, context = {} }) {
    const terminationTags = {
      agent_id: agentId,
      termination_reason: reason,
      termination_status: status,
      environment: this.environment
    };

    return this.captureError({
      error: new Error(`Agent ${agentId} terminated: ${reason}`),
      context: {
        ...context,
        agentId,
        termination: true,
        duration,
        status
      },
      tags: terminationTags,
      level: status === 'failed' ? 'error' : 'warning'
    });
  }
}

module.exports = SentryConnector;
