const BaseConnector = require('./base-connector');
class TeamsConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Microsoft Teams', description: 'Teams messaging and meetings', category: 'communication', icon: 'teams', baseUrl: 'https://graph.microsoft.com/v1.0', authType: 'bearer', rateLimits: {requestsPerMinute: 120}});
    this.actions = [{id: 'message', name: 'Send Message', description: 'Send channel messages'}, {id: 'channels', name: 'Channels', description: 'Manage channels'}, {id: 'meetings', name: 'Meetings', description: 'Manage meetings'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/me`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'message': return this.sendMessage(params); case 'channels': return this.channels(params); case 'meetings': return this.meetings(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async sendMessage({teamId, channelId, content}) {
    return this.request(`${this.baseUrl}/teams/${teamId}/channels/${channelId}/messages`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({body: {content}})});
  }
  async channels({operation, teamId, channelId}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/teams/${teamId}/channels`, {headers: this.buildAuthHeader()});
      case 'get': return this.request(`${this.baseUrl}/teams/${teamId}/channels/${channelId}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async meetings({operation, subject, start, end, attendees}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/me/events`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({subject, start: {dateTime: start, timeZone: 'UTC'}, end: {dateTime: end, timeZone: 'UTC'}, attendees: attendees ? attendees.map(function(a) { return {emailAddress: {address: a}}; }) : []})});
      case 'list': return this.request(`${this.baseUrl}/me/events`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = TeamsConnector;
