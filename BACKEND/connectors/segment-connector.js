const BaseConnector = require('./base-connector');
class SegmentConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Segment', description: 'Customer data platform', category: 'analytics', icon: 'segment', baseUrl: 'https://api.segment.io/v1', authType: 'basic', rateLimits: {requestsPerMinute: 300}});
    this.writeKey = config.writeKey;
    this.actions = [{id: 'identify', name: 'Identify', description: 'Identify users'}, {id: 'track', name: 'Track', description: 'Track events'}, {id: 'page', name: 'Page', description: 'Page views'}, {id: 'group', name: 'Group', description: 'Group users'}];
  }
  async authenticate() { this.validateCredentials(['writeKey']); this.credentials.username = this.credentials.writeKey; return true; }
  async performAction(action, params) { 
    switch(action) { case 'identify': return this.identify(params); case 'track': return this.track(params); case 'page': return this.page(params); case 'group': return this.group(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async identify({userId, traits, timestamp}) {
    return this.request(`${this.baseUrl}/identify`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({userId, traits, timestamp})});
  }
  async track({userId, event, properties, timestamp}) {
    return this.request(`${this.baseUrl}/track`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({userId, event, properties, timestamp})});
  }
  async page({userId, name, properties, timestamp}) {
    return this.request(`${this.baseUrl}/page`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({userId, name, properties, timestamp})});
  }
  async group({userId, groupId, traits, timestamp}) {
    return this.request(`${this.baseUrl}/group`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({userId, groupId, traits, timestamp})});
  }
}
module.exports = SegmentConnector;
