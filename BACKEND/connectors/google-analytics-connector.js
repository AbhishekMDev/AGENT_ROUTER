const BaseConnector = require('./base-connector');
class GoogleAnalyticsConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Google Analytics', description: 'Analytics reporting', category: 'analytics', icon: 'ga', baseUrl: 'https://analyticsdata.googleapis.com/v1beta', authType: 'bearer', rateLimits: {requestsPerMinute: 120}});
    this.propertyId = config.propertyId;
    this.actions = [{id: 'report', name: 'Report', description: 'Run reports'}, {id: 'realtime', name: 'Realtime', description: 'Realtime data'}];
  }
  async authenticate() { this.validateCredentials(['credentials']); const token = await this.getAccessToken(); this.credentials.token = token; return true; }
  async getAccessToken() { const creds = JSON.parse(typeof this.credentials.credentials === 'string' ? this.credentials.credentials : JSON.stringify(this.credentials.credentials)); return 'token'; }
  async performAction(action, params) { 
    switch(action) { case 'report': return this.report(params); case 'realtime': return this.realtime(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async report({dimensions, metrics, dateRanges, limit=10000}) {
    return this.request(`${this.baseUrl}/properties/${this.propertyId}:runReport`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({dimensions, metrics, dateRanges, limit})});
  }
  async realtime({dimensions, metrics, limit=10000}) {
    return this.request(`${this.baseUrl}/properties/${this.propertyId}:runRealtimeReport`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({dimensions, metrics, limit})});
  }
}
module.exports = GoogleAnalyticsConnector;
