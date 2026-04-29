const BaseConnector = require('./base-connector');
class MixpanelConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Mixpanel', description: 'Product analytics', category: 'analytics', icon: 'mixpanel', baseUrl: 'https://mixpanel.com/api/2.0', authType: 'basic', rateLimits: {requestsPerMinute: 200}});
    this.projectId = config.projectId;
    this.actions = [{id: 'events', name: 'Events', description: 'Track events'}, {id: 'profiles', name: 'Profiles', description: 'User profiles'}, {id: 'insights', name: 'Insights', description: 'Analytics insights'}];
  }
  async authenticate() { this.validateCredentials(['apiSecret']); this.credentials.username = this.credentials.apiSecret; return true; }
  async performAction(action, params) { 
    switch(action) { case 'events': return this.events(params); case 'profiles': return this.profiles(params); case 'insights': return this.insights(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async events({operation, event, properties, distinctId, time}) {
    if(operation==='track') {
      const data = Buffer.from(JSON.stringify({event, properties: {...properties, distinct_id: distinctId, time}})).toString('base64');
      return this.request(`https://api.mixpanel.com/track?data=${encodeURIComponent(data)}`, {method: 'POST'});
    }
    throw new Error(`Unknown: ${operation}`);
  }
  async profiles({operation, distinctId, set}) {
    if(operation==='set') {
      const data = Buffer.from(JSON.stringify({$token: this.projectId, $distinct_id: distinctId, $set: set})).toString('base64');
      return this.request(`https://api.mixpanel.com/engage?data=${encodeURIComponent(data)}`, {method: 'POST'});
    }
    throw new Error(`Unknown: ${operation}`);
  }
  async insights({fromDate, toDate, event}) {
    return this.request(`${this.baseUrl}/events/properties?event=${encodeURIComponent(event)}&name=distinct_id&type=unique&unit=day&from_date=${fromDate}&to_date=${toDate}`, {headers: this.buildAuthHeader()});
  }
}
module.exports = MixpanelConnector;
