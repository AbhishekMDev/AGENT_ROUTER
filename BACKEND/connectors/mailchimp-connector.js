const BaseConnector = require('./base-connector');
class MailchimpConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Mailchimp', description: 'Email marketing', category: 'marketing', icon: 'mailchimp', baseUrl: '', authType: 'bearer', rateLimits: {requestsPerMinute: 120}});
    this.datacenter = config.datacenter || 'us1';
    this.baseUrl = `https://${this.datacenter}.api.mailchimp.com/3.0`;
    this.actions = [{id: 'campaigns', name: 'Campaigns', description: 'Email campaigns'}, {id: 'lists', name: 'Lists', description: 'Audience lists'}, {id: 'members', name: 'Members', description: 'List members'}];
  }
  async authenticate() { this.validateCredentials(['apiKey']); this.credentials.token = this.credentials.apiKey; const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/ping`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'campaigns': return this.campaigns(params); case 'lists': return this.lists(params); case 'members': return this.members(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async campaigns({operation, campaignId, type='regular', recipients, settings}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/campaigns`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/campaigns`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({type, recipients, settings})});
      case 'get': return this.request(`${this.baseUrl}/campaigns/${campaignId}`, {headers: this.buildAuthHeader()});
      case 'send': return this.request(`${this.baseUrl}/campaigns/${campaignId}/actions/send`, {method: 'POST', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async lists({operation, listId, name, contact, permissionReminder}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/lists`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/lists`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({name, contact, permission_reminder: permissionReminder})});
      case 'get': return this.request(`${this.baseUrl}/lists/${listId}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async members({operation, listId, subscriberHash, emailAddress, status, mergeFields}) {
    switch(operation) {
      case 'list': return this.request(`${this.baseUrl}/lists/${listId}/members`, {headers: this.buildAuthHeader()});
      case 'create': return this.request(`${this.baseUrl}/lists/${listId}/members`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({email_address: emailAddress, status, merge_fields: mergeFields})});
      case 'get': return this.request(`${this.baseUrl}/lists/${listId}/members/${subscriberHash}`, {headers: this.buildAuthHeader()});
      case 'update': return this.request(`${this.baseUrl}/lists/${listId}/members/${subscriberHash}`, {method: 'PATCH', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({status, merge_fields: mergeFields})});
      case 'delete': return this.request(`${this.baseUrl}/lists/${listId}/members/${subscriberHash}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = MailchimpConnector;
