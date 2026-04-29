const BaseConnector = require('./base-connector');
class PayPalConnector extends BaseConnector {
  constructor(config) {
    super({...config, name: 'PayPal', description: 'Payment processing', category: 'payments', icon: 'paypal', baseUrl: '', authType: 'basic', rateLimits: {requestsPerMinute: 100}, sandbox: config.sandbox});
    this.baseUrl = config.sandbox ? 'https://api.sandbox.paypal.com' : 'https://api.paypal.com';
    this.actions = [{id: 'orders', name: 'Orders', description: 'Manage orders'}, {id: 'payments', name: 'Payments', description: 'Manage payments'}, {id: 'invoices', name: 'Invoices', description: 'Manage invoices'}];
  }
  async authenticate() { this.validateCredentials(['clientId', 'clientSecret']); this.credentials.username = this.credentials.clientId; this.credentials.password = this.credentials.clientSecret; await this.getAccessToken(); const r = await this.testConnection(); this.status = r?'connected':'error'; return r; }
  async getAccessToken() { const r = await this.request(`${this.baseUrl}/v1/oauth2/token`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded'}, body: 'grant_type=client_credentials'}); this.credentials.token = r.access_token; }
  async testConnection() { try { await this.request(`${this.baseUrl}/v2/invoicing/templates`, {headers: this.buildAuthHeader()}); return true; } catch { return false; } }
  async performAction(action, params) { 
    switch(action) { case 'orders': return this.orders(params); case 'payments': return this.payments(params); case 'invoices': return this.invoices(params); default: throw new Error(`Unknown: ${action}`); }
  }
  async orders({operation, orderId, intent='CAPTURE', purchaseUnits}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/v2/checkout/orders`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({intent, purchase_units: purchaseUnits})});
      case 'get': return this.request(`${this.baseUrl}/v2/checkout/orders/${orderId}`, {headers: this.buildAuthHeader()});
      case 'capture': return this.request(`${this.baseUrl}/v2/checkout/orders/${orderId}/capture`, {method: 'POST', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async payments({operation, paymentId}) {
    switch(operation) {
      case 'get': return this.request(`${this.baseUrl}/v2/payments/captures/${paymentId}`, {headers: this.buildAuthHeader()});
      case 'refund': return this.request(`${this.baseUrl}/v2/payments/captures/${paymentId}/refund`, {method: 'POST', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
  async invoices({operation, invoiceId, detail, invoicer, primaryRecipients}) {
    switch(operation) {
      case 'create': return this.request(`${this.baseUrl}/v2/invoicing/invoices`, {method: 'POST', headers: {...this.buildAuthHeader(), 'Content-Type': 'application/json'}, body: JSON.stringify({detail, invoicer, primary_recipients: primaryRecipients})});
      case 'get': return this.request(`${this.baseUrl}/v2/invoicing/invoices/${invoiceId}`, {headers: this.buildAuthHeader()});
      case 'send': return this.request(`${this.baseUrl}/v2/invoicing/invoices/${invoiceId}/send`, {method: 'POST', headers: this.buildAuthHeader()});
      default: throw new Error(`Unknown: ${operation}`);
    }
  }
}
module.exports = PayPalConnector;
