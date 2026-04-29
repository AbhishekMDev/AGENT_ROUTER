/**
 * Deliveroo Connector
 * Food delivery, restaurants, orders, delivery tracking
 */
const BaseConnector = require('./base-connector');

class DeliverooConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Deliveroo',
      description: 'Food delivery platform - restaurants, orders, delivery tracking',
      category: 'delivery',
      icon: 'deliveroo',
      baseUrl: 'https://api.deliveroo.com',
      authType: 'bearer',
      rateLimits: { requestsPerMinute: 100 }
    });
    
    this.actions = [
      { id: 'restaurants', name: 'Restaurants', description: 'Search restaurants' },
      { id: 'menu', name: 'Menu', description: 'Get restaurant menu' },
      { id: 'orders', name: 'Orders', description: 'Manage orders' },
      { id: 'delivery', name: 'Delivery', description: 'Track delivery' },
      { id: 'search', name: 'Search', description: 'Search food items' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['apiKey']);
    this.credentials.token = this.credentials.apiKey;
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.request(`${this.baseUrl}/v1/user/profile`, {
        headers: this.buildAuthHeader()
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'restaurants': return this.getRestaurants(params);
      case 'menu': return this.getMenu(params);
      case 'orders': return this.manageOrders(params);
      case 'delivery': return this.trackDelivery(params);
      case 'search': return this.searchFood(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async getRestaurants({ location, cuisine, limit = 20 }) {
    let url = `${this.baseUrl}/v1/restaurants?limit=${limit}`;
    if (location) url += `&location=${encodeURIComponent(location)}`;
    if (cuisine) url += `&cuisine=${encodeURIComponent(cuisine)}`;
    
    return this.request(url, {
      headers: this.buildAuthHeader()
    });
  }

  async getMenu({ restaurantId }) {
    return this.request(`${this.baseUrl}/v1/restaurants/${restaurantId}/menu`, {
      headers: this.buildAuthHeader()
    });
  }

  async manageOrders({ operation, orderId, restaurantId, items, deliveryAddress, paymentMethod }) {
    switch (operation) {
      case 'create':
        return this.request(`${this.baseUrl}/v1/orders`, {
          method: 'POST',
          headers: { ...this.buildAuthHeader(), 'Content-Type': 'application/json' },
          body: JSON.stringify({
            restaurant_id: restaurantId,
            items,
            delivery_address: deliveryAddress,
            payment_method: paymentMethod
          })
        });
      case 'get':
        return this.request(`${this.baseUrl}/v1/orders/${orderId}`, {
          headers: this.buildAuthHeader()
        });
      case 'list':
        return this.request(`${this.baseUrl}/v1/orders`, {
          headers: this.buildAuthHeader()
        });
      case 'cancel':
        return this.request(`${this.baseUrl}/v1/orders/${orderId}/cancel`, {
          method: 'POST',
          headers: this.buildAuthHeader()
        });
      default:
        throw new Error(`Unknown order operation: ${operation}`);
    }
  }

  async trackDelivery({ orderId }) {
    return this.request(`${this.baseUrl}/v1/orders/${orderId}/tracking`, {
      headers: this.buildAuthHeader()
    });
  }

  async searchFood({ query, location, limit = 20 }) {
    let url = `${this.baseUrl}/v1/search?q=${encodeURIComponent(query)}&limit=${limit}`;
    if (location) url += `&location=${encodeURIComponent(location)}`;
    
    return this.request(url, {
      headers: this.buildAuthHeader()
    });
  }
}

module.exports = DeliverooConnector;
