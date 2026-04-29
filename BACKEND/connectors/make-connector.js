const BaseConnector = require('./base-connector');
class MakeConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Make', description: 'Visual automation', category: 'automation', icon: 'make', baseUrl: 'https://us1.make.com/api/v2', authType: 'bearer', rateLimits: {requestsPerMinute: 100}});
    this.actions = [{id: 'scenarios', name: 'Scenarios', description: 'Manage scenarios'}, {id: 'run', name: 'Run', description: 'Run scenarios'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/users/me`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'scenarios': return this.scenarios(params); case 'run': return this.run(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async scenarios({operation, scenarioId}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/scenarios`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/scenarios/${scenarioId}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async run({scenarioId}) { return this.request(`${this.baseUrl}/scenarios/${scenarioId}/run`, {method: 'POST', headers: this.buildAuthHeader()}); }
}
module.exports = MakeConnector;
