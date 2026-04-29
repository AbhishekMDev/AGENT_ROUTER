const BaseConnector = require('./base-connector');
class AmplitudeConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Amplitude', description: 'Product analytics', category: 'analytics', icon: 'amplitude', baseUrl: 'https://amplitude.com/api/2', authType: 'basic', rateLimits: {requestsPerMinute: 300}});
    this.apiKey = config.apiKey;
    this.actions = [{id: 'events', name: 'Events', description: 'Send events'}, {id: 'users', name: 'Users', description: 'User data'}];
  }
  async authenticate() { this.validateCredentials(['apiKey', 'apiSecret']); this.credentials.username = this.credentials.apiKey; this.credentials.password = this.credentials.apiSecret; return true; }
  async performAction(action, params) { 
    switch(action) { case 'events': return this.events(params); case 'users': return this.users(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async events({operation, events}) {
    if(operation==='upload') {
      return this.request(`https://api2.amplitude.com/2/httpapi`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({api_key: this.apiKey, events})});
    }
    throw new Error(`Unknown: ${operation}`);
  }
  async users({userId, start, end}) {
    return this.request(`${this.baseUrl}/users?user=${userId}&start=${start}&end=${end}`, {headers: this.buildAuthHeader()});
  }
}
module.exports = AmplitudeConnector;
