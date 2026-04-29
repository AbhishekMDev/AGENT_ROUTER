const BaseConnector = require('./base-connector');
class HubSpotConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'HubSpot', description: 'CRM and marketing', category: 'marketing', icon: 'hubspot', baseUrl: 'https://api.hubapi.com', authType: 'bearer', rateLimits: {requestsPerMinute: 100}});
    this.actions = [{id: 'contacts', name: 'Contacts', description: 'Manage contacts'}, {id: 'companies', name: 'Companies', description: 'Manage companies'}, {id: 'deals', name: 'Deals', description: 'Manage deals'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/integrations/v1/me`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'contacts': return this.contacts(params); case 'companies': return this.companies(params); case 'deals': return this.deals(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async contacts({operation, contactId, properties, email}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/crm/v3/objects/contacts`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({properties})});
      case 'get': return this.request(`${this.baseUrl}/crm/v3/objects/contacts/${contactId}`, {headers: this.buildAuthHeader()});
      case 'search': return this.request(`${this.baseUrl}/crm/v3/objects/contacts/search`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({filterGroups: [{filters: [{propertyName: 'email', operator: 'EQ', value: email}]}]})});
      case 'update': return this.request(`${this.baseUrl}/crm/v3/objects/contacts/${contactId}`, {method: 'PATCH', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({properties})});
      case 'delete': return this.request(`${this.baseUrl}/crm/v3/objects/contacts/${contactId}`, {method: 'DELETE', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async companies({operation, companyId, properties, domain}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/crm/v3/objects/companies`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({properties})});
      case 'get': return this.request(`${this.baseUrl}/crm/v3/objects/companies/${companyId}`, {headers: this.buildAuthHeader()});
      case 'search': return this.request(`${this.baseUrl}/crm/v3/objects/companies/search`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({filterGroups: [{filters: [{propertyName: 'domain', operator: 'EQ', value: domain}]}]})});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async deals({operation, dealId, properties}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/crm/v3/objects/deals`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({properties})});
      case 'get': return this.request(`${this.baseUrl}/crm/v3/objects/deals/${dealId}`, {headers: this.buildAuthHeader()});
      case 'list': return this.request(`${this.baseUrl}/crm/v3/objects/deals`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = HubSpotConnector;
