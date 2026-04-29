const BaseConnector = require('./base-connector');
class SquareConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'Square', description: 'Payment and POS', category: 'payments', icon: 'square', baseUrl: 'https://connect.squareup.com', authType: 'bearer', rateLimits: {requestsPerMinute: 150}, sandbox: config.sandbox});
    this.baseUrl = config.sandbox ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com';
    this.actions = [{id: 'payments', name: 'Payments', description: 'Process payments'}, {id: 'orders', name: 'Orders', description: 'Manage orders'}, {id: 'customers', name: 'Customers', description: 'Manage customers'}];
  }
  async authenticate() { this.validateCredentials(['token']); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async testConnection() { try { await this.request(`${this.baseUrl}/v2/locations`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'payments': return this.payments(params); case 'orders': return this.orders(params); case 'customers': return this.customers(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async payments({operation, paymentId, sourceId, amount, currency='USD', orderId}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/v2/payments`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID()}, body: JSON.stringify({source_id: sourceId, amount_money: {amount, currency}, order_id: orderId})});
      case 'get': return this.request(`${this.baseUrl}/v2/payments/${paymentId}`, {headers: this.buildAuthHeader()});
      case 'list': return this.request(`${this.baseUrl}/v2/payments`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async orders({operation, locationId, orderId, lineItems}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/v2/locations/${locationId}/orders`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({order: {line_items: lineItems}})});
      case 'get': return this.request(`${this.baseUrl}/v2/orders/${orderId}`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async customers({operation, customerId, givenName, familyName, emailAddress, phoneNumber}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/v2/customers`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({given_name: givenName, family_name: familyName, email_address: emailAddress, phone_number: phoneNumber})});
      case 'get': return this.request(`${this.baseUrl}/v2/customers/${customerId}`, {headers: this.buildAuthHeader()});
      case 'list': return this.request(`${this.baseUrl}/v2/customers`, {headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = SquareConnector;
