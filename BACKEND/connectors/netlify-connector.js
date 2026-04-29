const BaseConnector = require('./base-connector');
class NetlifyConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Netlify', description: 'Web hosting and serverless', category: 'dev-tools', icon: 'netlify', baseUrl: 'https://api.netlify.com/api/v1', authType: 'bearer', rateLimits: {requestsPerMinute: 200}});
    this.actions = [{id: 'sites', name: 'Sites', description: 'Manage sites'}, {id: 'deploys', name: 'Deploys', description: 'Manage deploys'}, {id: 'forms', name: 'Forms', description: 'Manage forms'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/sites`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'sites': return this.sites(params); case 'deploys': return this.deploys(params); case 'forms': return this.forms(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async sites({operation, siteId, name, customDomain}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/sites`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/sites/${siteId}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/sites`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name, custom_domain: customDomain})});
      case 'delete': return this.request(`${this.baseUrl}/sites/${siteId}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async deploys({operation, siteId, deployId, dir}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/sites/${siteId}/deploys`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/sites/${siteId}/deploys/${deployId}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/sites/${siteId}/deploys`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async forms({operation, siteId}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/sites/${siteId}/forms`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = NetlifyConnector;
