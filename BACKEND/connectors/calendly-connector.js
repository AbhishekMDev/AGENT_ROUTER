const BaseConnector = require('./base-connector');
class CalendlyConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Calendly', description: 'Scheduling automation', category: 'productivity', icon: 'calendly', baseUrl: 'https://api.calendly.com/v2', authType: 'bearer', rateLimits: {requestsPerMinute: 120}});
    this.actions = [{id: 'events', name: 'Event Types', description: 'Event types'}, {id: 'scheduled', name: 'Scheduled Events', description: 'Scheduled events'}, {id: 'invitees', name: 'Invitees', description: 'Event invitees'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/users/me`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'events': return this.events(params); case 'scheduled': return this.scheduled(params); case 'invitees': return this.invitees(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async events({operation, user}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/event_types?user=${user}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async scheduled({operation, user, minStartTime, maxStartTime}) {
    switch(operation) {
      case 'list': let url = `${this.baseUrl}/scheduled_events?user=${user}`; if(minStartTime) url += `&min_start_time=${minStartTime}`; if(maxStartTime) url += `&max_start_time=${maxStartTime}`; return this.request(url, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async invitees({operation, eventUuid}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/scheduled_events/${eventUuid}/invitees`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = CalendlyConnector;
