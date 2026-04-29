/**
 * Base Connector Class
 * All connectors extend this base class
 */
class BaseConnector {
  constructor(config) {
    this.id = config.id || crypto.randomUUID();
    this.name = config.name;
    this.description = config.description;
    this.category = config.category;
    this.icon = config.icon;
    this.version = config.version || '1.0.0';
    this.baseUrl = config.baseUrl;
    this.authType = config.authType; // 'api_key', 'oauth2', 'basic', 'bearer'
    this.credentials = config.credentials || {};
    this.enabled = config.enabled !== false;
    this.config = config.config || {};
    this.rateLimits = config.rateLimits || { requestsPerMinute: 60 };
    this.timeout = config.timeout || 30000;
    this.retryAttempts = config.retryAttempts || 3;
    this.lastUsed = null;
    this.status = 'disconnected';
    this.errorLog = [];
  }

  /**
   * Authenticate with the service
   */
  async authenticate() {
    throw new Error('authenticate() must be implemented by subclass');
  }

  /**
   * Test connection to the service
   */
  async testConnection() {
    throw new Error('testConnection() must be implemented by subclass');
  }

  /**
   * Execute an action on the service
   */
  async execute(action, params = {}) {
    if (!this.enabled) {
      throw new Error(`Connector ${this.name} is disabled`);
    }
    
    this.lastUsed = new Date().toISOString();
    
    try {
      const result = await this.performAction(action, params);
      this.status = 'connected';
      return result;
    } catch (error) {
      this.status = 'error';
      this.logError(action, error);
      throw error;
    }
  }

  /**
   * Perform the specific action - implemented by subclasses
   */
  async performAction(action, params) {
    throw new Error('performAction() must be implemented by subclass');
  }

  /**
   * Get available actions for this connector
   */
  getActions() {
    return this.actions || [];
  }

  /**
   * Get connector metadata
   */
  getMetadata() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      category: this.category,
      icon: this.icon,
      version: this.version,
      status: this.status,
      enabled: this.enabled,
      lastUsed: this.lastUsed,
      actions: this.getActions()
    };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    return this.config;
  }

  /**
   * Update credentials
   */
  updateCredentials(newCredentials) {
    this.credentials = { ...this.credentials, ...newCredentials };
    return this.credentials;
  }

  /**
   * Enable/disable connector
   */
  setEnabled(enabled) {
    this.enabled = enabled;
    return this.enabled;
  }

  /**
   * Log an error
   */
  logError(action, error) {
    this.errorLog.push({
      timestamp: new Date().toISOString(),
      action,
      message: error.message,
      stack: error.stack
    });
    
    // Keep only last 50 errors
    if (this.errorLog.length > 50) {
      this.errorLog.shift();
    }
  }

  /**
   * Get error log
   */
  getErrors(limit = 10) {
    return this.errorLog.slice(-limit);
  }

  /**
   * Make HTTP request with retry logic
   */
  async request(url, options = {}) {
    const fetch = globalThis.fetch;
    let attempts = 0;
    
    while (attempts < this.retryAttempts) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        
        const response = await fetch(url, {
          ...options,
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
      } catch (error) {
        attempts++;
        if (attempts >= this.retryAttempts) {
          throw error;
        }
        // Exponential backoff
        await new Promise(r => setTimeout(r, Math.pow(2, attempts) * 1000));
      }
    }
  }

  /**
   * Build authorization header
   */
  buildAuthHeader() {
    switch (this.authType) {
      case 'api_key':
        return { 'Authorization': `Api-Key ${this.credentials.apiKey}` };
      case 'bearer':
        return { 'Authorization': `Bearer ${this.credentials.token}` };
      case 'basic':
        const basic = btoa(`${this.credentials.username}:${this.credentials.password}`);
        return { 'Authorization': `Basic ${basic}` };
      case 'oauth2':
        return { 'Authorization': `Bearer ${this.credentials.accessToken}` };
      default:
        return {};
    }
  }

  /**
   * Validate required credentials
   */
  validateCredentials(required) {
    const missing = required.filter(key => !this.credentials[key]);
    if (missing.length > 0) {
      throw new Error(`Missing required credentials: ${missing.join(', ')}`);
    }
  }
}

module.exports = BaseConnector;
