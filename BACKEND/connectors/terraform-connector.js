const BaseConnector = require('./base-connector');
class TerraformConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Terraform Cloud', description: 'Infrastructure as code', category: 'dev-tools', icon: 'terraform', baseUrl: 'https://app.terraform.io/api/v2', authType: 'bearer', rateLimits: {requestsPerMinute: 120}});
    this.actions = [{id: 'workspaces', name: 'Workspaces', description: 'Manage workspaces'}, {id: 'runs', name: 'Runs', description: 'Manage runs'}, {id: 'state', name: 'State', description: 'Manage state'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/account/details`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'workspaces': return this.workspaces(params); case 'runs': return this.runs(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async workspaces({operation, organization, workspaceId, name}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/organizations/${organization}/workspaces`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/workspaces/${workspaceId}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/organizations/${organization}/workspaces`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/vnd.api+json'}, body: JSON.stringify({data: {type: 'workspaces', attributes: {name}}})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async runs({operation, workspaceId, message}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/runs`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/vnd.api+json'}, body: JSON.stringify({data: {type: 'runs', attributes: {message}, relationships: {workspace: {data: {type: 'workspaces', id: workspaceId}}}}})});
      case 'list': return this.request(`${this.baseUrl}/workspaces/${workspaceId}/runs`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = TerraformConnector;
