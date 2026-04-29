const BaseConnector = require('./base-connector');
class PulumiConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Pulumi Cloud', description: 'Infrastructure as code', category: 'dev-tools', icon: 'pulumi', baseUrl: 'https://api.pulumi.com/api', authType: 'bearer', rateLimits: {requestsPerMinute: 120}});
    this.actions = [{id: 'stacks', name: 'Stacks', description: 'Manage stacks'}, {id: 'updates', name: 'Updates', description: 'Manage updates'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/user`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'stacks': return this.stacks(params); case 'updates': return this.updates(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async stacks({operation, organization, project, stackName}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/user/stacks`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/stacks/${organization}/${project}/${stackName}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/stacks/${organization}/${project}`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({stackName})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async updates({operation, organization, project, stackName}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/stacks/${organization}/${project}/${stackName}/updates`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = PulumiConnector;
