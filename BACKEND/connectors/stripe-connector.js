/**
 * Stripe Connector
 * Payments, Customers, Subscriptions, Invoices, Webhooks
 */
const BaseConnector = require('./base-connector');

class StripeConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Stripe',
      description: 'Payment processing - charges, customers, subscriptions',
      category: 'payments',
      icon: 'stripe',
      baseUrl: 'https://api.stripe.com/v1',
      authType: 'basic',
      rateLimits: { requestsPerMinute: 200 }
    });
    
    this.actions = [
      { id: 'charges', name: 'Charges', description: 'Payment charges' },
      { id: 'customers', name: 'Customers', description: 'Customer management' },
      { id: 'subscriptions', name: 'Subscriptions', description: 'Recurring billing' },
      { id: 'invoices', name: 'Invoices', description: 'Invoice management' },
      { id: 'products', name: 'Products', description: 'Product catalog' },
      { id: 'paymentMethods', name: 'Payment Methods', description: 'Saved payment methods' },
      { id: 'refunds', name: 'Refunds', description: 'Refund charges' },
      { id: 'webhooks', name: 'Webhooks', description: 'Webhook endpoints' }
    ];
  }

  buildAuthHeader() {
    const encoded = btoa(`${this.credentials.secretKey}:`);
    return { 'Authorization': `Basic ${encoded}` };
  }

  async authenticate() {
    this.validateCredentials(['secretKey']);
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.request(`${this.baseUrl}/account`, { headers: this.buildAuthHeader() });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'charges': return this.manageCharges(params);
      case 'customers': return this.manageCustomers(params);
      case 'subscriptions': return this.manageSubscriptions(params);
      case 'invoices': return this.manageInvoices(params);
      case 'products': return this.manageProducts(params);
      case 'paymentMethods': return this.managePaymentMethods(params);
      case 'refunds': return this.manageRefunds(params);
      case 'webhooks': return this.manageWebhooks(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async manageCharges({ operation, chargeId, amount, currency = 'usd', customer, source, description, metadata, receiptEmail }) {
    switch (operation) {
      case 'create':
        const body = new URLSearchParams({ amount: amount.toString(), currency });
        if (customer) body.append('customer', customer);
        if (source) body.append('source', source);
        if (description) body.append('description', description);
        if (receiptEmail) body.append('receipt_email', receiptEmail);
        if (metadata) Object.entries(metadata).forEach(([k, v]) => body.append(`metadata[${k}]`, v));
        return this.request(`${this.baseUrl}/charges`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
      case 'get':
        return this.request(`${this.baseUrl}/charges/${chargeId}`, { headers: this.buildAuthHeader() });
      case 'list':
        return this.request(`${this.baseUrl}/charges?limit=100`, { headers: this.buildAuthHeader() });
      case 'capture':
        return this.request(`${this.baseUrl}/charges/${chargeId}/capture`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown charge operation: ${operation}`);
    }
  }

  async manageCustomers({ operation, customerId, email, name, phone, description, metadata, paymentMethod }) {
    switch (operation) {
      case 'create':
        const body = new URLSearchParams();
        if (email) body.append('email', email);
        if (name) body.append('name', name);
        if (phone) body.append('phone', phone);
        if (description) body.append('description', description);
        if (metadata) Object.entries(metadata).forEach(([k, v]) => body.append(`metadata[${k}]`, v));
        return this.request(`${this.baseUrl}/customers`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
      case 'get':
        return this.request(`${this.baseUrl}/customers/${customerId}`, { headers: this.buildAuthHeader() });
      case 'update':
        const updateBody = new URLSearchParams();
        if (email) updateBody.append('email', email);
        if (name) updateBody.append('name', name);
        if (phone) updateBody.append('phone', phone);
        if (description) updateBody.append('description', description);
        return this.request(`${this.baseUrl}/customers/${customerId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: updateBody.toString()
        });
      case 'list':
        return this.request(`${this.baseUrl}/customers?limit=100`, { headers: this.buildAuthHeader() });
      case 'delete':
        return this.request(`${this.baseUrl}/customers/${customerId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown customer operation: ${operation}`);
    }
  }

  async manageSubscriptions({ operation, subscriptionId, customer, items, defaultPaymentMethod, trialEnd, cancelAtPeriodEnd, metadata }) {
    switch (operation) {
      case 'create':
        const body = new URLSearchParams({ customer });
        items.forEach((item, i) => {
          body.append(`items[${i}][price]`, item.price);
          if (item.quantity) body.append(`items[${i}][quantity]`, item.quantity.toString());
        });
        if (defaultPaymentMethod) body.append('default_payment_method', defaultPaymentMethod);
        if (trialEnd) body.append('trial_end', trialEnd.toString());
        if (metadata) Object.entries(metadata).forEach(([k, v]) => body.append(`metadata[${k}]`, v));
        return this.request(`${this.baseUrl}/subscriptions`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
      case 'get':
        return this.request(`${this.baseUrl}/subscriptions/${subscriptionId}`, { headers: this.buildAuthHeader() });
      case 'update':
        const updateBody = new URLSearchParams();
        if (items) {
          items.forEach((item, i) => {
            if (item.id) updateBody.append(`items[${i}][id]`, item.id);
            updateBody.append(`items[${i}][price]`, item.price);
          });
        }
        if (cancelAtPeriodEnd !== undefined) updateBody.append('cancel_at_period_end', cancelAtPeriodEnd.toString());
        return this.request(`${this.baseUrl}/subscriptions/${subscriptionId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: updateBody.toString()
        });
      case 'cancel':
        return this.request(`${this.baseUrl}/subscriptions/${subscriptionId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'list':
        return this.request(`${this.baseUrl}/subscriptions?limit=100`, { headers: this.buildAuthHeader() });
      default:
        throw new Error(`Unknown subscription operation: ${operation}`);
    }
  }

  async manageInvoices({ operation, invoiceId, customer, subscription, autoAdvance, description }) {
    switch (operation) {
      case 'create':
        const body = new URLSearchParams({ customer });
        if (subscription) body.append('subscription', subscription);
        if (autoAdvance !== undefined) body.append('auto_advance', autoAdvance.toString());
        if (description) body.append('description', description);
        return this.request(`${this.baseUrl}/invoices`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
      case 'get':
        return this.request(`${this.baseUrl}/invoices/${invoiceId}`, { headers: this.buildAuthHeader() });
      case 'list':
        return this.request(`${this.baseUrl}/invoices?limit=100`, { headers: this.buildAuthHeader() });
      case 'finalize':
        return this.request(`${this.baseUrl}/invoices/${invoiceId}/finalize`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      case 'pay':
        return this.request(`${this.baseUrl}/invoices/${invoiceId}/pay`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      case 'void':
        return this.request(`${this.baseUrl}/invoices/${invoiceId}/void`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown invoice operation: ${operation}`);
    }
  }

  async manageProducts({ operation, productId, name, description, active, metadata, unitLabel }) {
    switch (operation) {
      case 'create':
        const body = new URLSearchParams({ name });
        if (description) body.append('description', description);
        if (active !== undefined) body.append('active', active.toString());
        if (unitLabel) body.append('unit_label', unitLabel);
        if (metadata) Object.entries(metadata).forEach(([k, v]) => body.append(`metadata[${k}]`, v));
        return this.request(`${this.baseUrl}/products`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
      case 'get':
        return this.request(`${this.baseUrl}/products/${productId}`, { headers: this.buildAuthHeader() });
      case 'list':
        return this.request(`${this.baseUrl}/products?limit=100`, { headers: this.buildAuthHeader() });
      default:
        throw new Error(`Unknown product operation: ${operation}`);
    }
  }

  async managePaymentMethods({ operation, paymentMethodId, customer, type = 'card' }) {
    switch (operation) {
      case 'attach':
        return this.request(`${this.baseUrl}/payment_methods/${paymentMethodId}/attach`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `customer=${customer}`
        });
      case 'detach':
        return this.request(`${this.baseUrl}/payment_methods/${paymentMethodId}/detach`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      case 'get':
        return this.request(`${this.baseUrl}/payment_methods/${paymentMethodId}`, { headers: this.buildAuthHeader() });
      case 'list':
        return this.request(`${this.baseUrl}/customers/${customer}/payment_methods?type=${type}`, {
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown payment method operation: ${operation}`);
    }
  }

  async manageRefunds({ operation, chargeId, amount, reason, metadata }) {
    switch (operation) {
      case 'create':
        const body = new URLSearchParams({ charge: chargeId });
        if (amount) body.append('amount', amount.toString());
        if (reason) body.append('reason', reason);
        if (metadata) Object.entries(metadata).forEach(([k, v]) => body.append(`metadata[${k}]`, v));
        return this.request(`${this.baseUrl}/refunds`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
      case 'get':
        return this.request(`${this.baseUrl}/refunds/${chargeId}`, { headers: this.buildAuthHeader() });
      case 'list':
        return this.request(`${this.baseUrl}/refunds?limit=100`, { headers: this.buildAuthHeader() });
      default:
        throw new Error(`Unknown refund operation: ${operation}`);
    }
  }

  async manageWebhooks({ operation, endpointId, url, enabledEvents, disabled, metadata }) {
    switch (operation) {
      case 'create':
        const body = new URLSearchParams({ url });
        enabledEvents.forEach((event, i) => body.append(`enabled_events[${i}]`, event));
        if (metadata) Object.entries(metadata).forEach(([k, v]) => body.append(`metadata[${k}]`, v));
        return this.request(`${this.baseUrl}/webhook_endpoints`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString()
        });
      case 'get':
        return this.request(`${this.baseUrl}/webhook_endpoints/${endpointId}`, { headers: this.buildAuthHeader() });
      case 'update':
        const updateBody = new URLSearchParams();
        if (url) updateBody.append('url', url);
        if (enabledEvents) enabledEvents.forEach((event, i) => updateBody.append(`enabled_events[${i}]`, event));
        if (disabled !== undefined) updateBody.append('disabled', disabled.toString());
        return this.request(`${this.baseUrl}/webhook_endpoints/${endpointId}`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/x-www-form-urlencoded' },
          body: updateBody.toString()
        });
      case 'delete':
        return this.request(`${this.baseUrl}/webhook_endpoints/${endpointId}`, {
          method: 'DELETE',
          headers: this.buildAuthHeader()
        });
      case 'list':
        return this.request(`${this.baseUrl}/webhook_endpoints?limit=100`, { headers: this.buildAuthHeader() });
      default:
        throw new Error(`Unknown webhook operation: ${operation}`);
    }
  }
}

module.exports = StripeConnector;
