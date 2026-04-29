const BaseConnector = require('./base-connector');
class SalesforceConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Salesforce', description: 'CRM platform', category: 'marketing', icon: 'salesforce', baseUrl: '', authType: 'bearer', rateLimits: {requestsPerMinute: 100}});
    this.instanceUrl = config.instanceUrl;
    this.actions = [{id: 'query', name: 'Query', description: 'SOQL queries'}, {id: 'sobjects', name: 'SObjects', description: 'CRUD operations'}, {id: 'describe', name: 'Describe', description: 'Object metadata'}];
  }
  async authenticate() { this.validateCredentials(['username', 'password', 'clientId', 'clientSecret']); await this.getAccessToken(); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async getAccessToken() { const r = await this.request('https://login.salesforce.com/services/oauth2/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: `grant_type=password&client_id=${this.credentials.clientId}&client_secret=${this.credentials.clientSecret}&username=${this.credentials.username}&password=${this.credentials.password}`}); this.credentials.token = r.access_token; this.instanceUrl = r.instance_url; }
  async testConnection() { try { await this.request(`${this.instanceUrl}/services/data/v58.0/sobjects/Account`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'query': return this.query(params); case 'sobjects': return this.sobjects(params); case 'describe': return this.describe(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async query({q}) { return this.request(`${this.instanceUrl}/services/data/v58.0/query?q=${encodeURIComponent(q)}`, {headers: this.buildAuthHeader()}); }
  async sobjects({operation, objectType, recordId, fields}) {
    switch(operation) {
      case 'create': return this.request(`${this.instanceUrl}/services/data/v58.0/sobjects/${objectType}`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(fields)});
      case 'get': return this.request(`${this.instanceUrl}/services/data/v58.0/sobjects/${objectType}/${recordId}`, {headers: this.buildAuthHeader()});
      case 'update': return this.request(`${this.instanceUrl}/services/data/v58.0/sobjects/${objectType}/${recordId}`, {method: 'PATCH', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify(fields)});
      case 'delete': return this.request(`${this.instanceUrl}/services/data/v58.0/sobjects/${objectType}/${recordId}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async describe({objectType}) { return this.request(`${this.instanceUrl}/services/data/v58.0/sobjects/${objectType}/describe`, {headers: this.buildAuthHeader()}); }
}
module.exports = SalesforceConnector;
