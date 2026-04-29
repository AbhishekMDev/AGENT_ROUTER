const BaseConnector = require('./base-connector');
class DigitalOceanConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'DigitalOcean', description: 'Cloud infrastructure', category: 'cloud', icon: 'digitalocean', baseUrl: 'https://api.digitalocean.com/v2', authType: 'bearer', rateLimits: {requestsPerMinute: 200}});
    this.actions = [{id: 'droplets', name: 'Droplets', description: 'Manage droplets'}, {id: 'databases', name: 'Databases', description: 'Manage databases'}, {id: 'spaces', name: 'Spaces', description: 'Object storage'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/account`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'droplets': return this.droplets(params); case 'databases': return this.databases(params); case 'spaces': return this.spaces(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async droplets({operation, dropletId, name, region, size, image}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/droplets`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/droplets/${dropletId}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/droplets`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name, region, size, image})});
      case 'delete': return this.request(`${this.baseUrl}/droplets/${dropletId}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      case 'actions': return this.request(`${this.baseUrl}/droplets/${dropletId}/actions`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async databases({operation, dbId, name, engine, version, region, size}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/databases`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/databases/${dbId}`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/databases`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name, engine, version, region, size})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async spaces({operation, bucket, region}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/spaces`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/spaces`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name: bucket, region})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = DigitalOceanConnector;
