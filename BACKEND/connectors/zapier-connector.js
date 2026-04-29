const BaseConnector = require('./base-connector');
class ZapierConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Zapier', description: 'Workflow automation', category: 'automation', icon: 'zapier', baseUrl: 'https://api.zapier.com/v1', authType: 'bearer', rateLimits: {requestsPerMinute: 100}});
    this.actions = [{id: 'zaps', name: 'Zaps', description: 'Manage Zaps'}, {id: 'hooks', name: 'Hooks', description: 'Webhooks'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/zaps`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'zaps': return this.zaps(params); case 'hooks': return this.hooks(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async zaps({operation, zapId}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/zaps`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/zaps/${zapId}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async hooks({url, payload}) {
    return this.request(url, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)});
  }
}
module.exports = ZapierConnector;
