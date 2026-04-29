/**
 * Zomato Connector
 * Food delivery, restaurants, reviews, order management
 */
const BaseConnector = require('./base-connector');

class ZomatoConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Zomato',
      description: 'Food delivery and restaurant discovery platform',
      category: 'delivery',
      icon: 'zomato',
      baseUrl: 'https://api.zomato.com/v2.1',
      authType: 'api_key',
      rateLimits: { requestsPerMinute: 100 }
    });
    
    this.actions = [
      { id: 'restaurants', name: 'Restaurants', description: 'Search restaurants' },
      { id: 'reviews', name: 'Reviews', description: 'Get restaurant reviews' },
      { id: 'orders', name: 'Orders', description: 'Manage orders' },
      { id: 'delivery', name: 'Delivery', description: 'Delivery tracking' },
      { id: 'menu', name: 'Menu', description: 'Get restaurant menu' }
    ];
  }

  async authenticate() {
    this.validateCredentials(['apiKey']);
    const result = await this.testConnection();
    this.status = result ? 'connected' : 'error';
    return result;
  }

  async testConnection() {
    try {
      await this.request(`${this.baseUrl}/cities?q=London`, {
        headers: { 'user-key': this.credentials.apiKey }
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'restaurants': return this.getRestaurants(params);
      case 'reviews': return this.getReviews(params);
      case 'orders': return this.manageOrders(params);
      case 'delivery': return this.trackDelivery(params);
      case 'menu': return this.getMenu(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async getRestaurants({ city, cuisine, limit = 20 }) {
    let url = `${this.baseUrl}/search?count=${limit}`;
    if (city) url += `&entity_id=${city}&entity_type=city`;
    if (cuisine) url += `&cuisines=${cuisine}`;
    
    return this.request(url, {
      headers: { 'user-key': this.credentials.apiKey }
    });
  }

  async getReviews({ restaurantId, limit = 10 }) {
    return this.request(`${this.baseUrl}/reviews?res_id=${restaurantId}&count=${limit}`, {
      headers: { 'user-key': this.credentials.apiKey }
    });
  }

  async manageOrders({ operation, orderId, restaurantId, items, deliveryAddress }) {
    switch (operation) {
      case 'create':
        return this.request(`${this.baseUrl}/order`, {
          method: 'POST',
          headers: { ...{ 'user-key': this.credentials.apiKey }, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            restaurant_id: restaurantId,
            items,
            delivery_address: deliveryAddress
          })
        });
      case 'get':
        return this.request(`${this.baseUrl}/order/${orderId}`, {
          headers: { 'user-key': this.credentials.apiKey }
        });
      case 'list':
        return this.request(`${this.baseUrl}/user/orders`, {
          headers: { 'user-key': this.credentials.apiKey }
        });
      default:
        throw new Error(`Unknown order operation: ${operation}`);
    }
  }

  async trackDelivery({ orderId }) {
    return this.request(`${this.baseUrl}/order/${orderId}/track`, {
      headers: { 'user-key': this.credentials.apiKey }
    });
  }

  async getMenu({ restaurantId }) {
    return this.request(`${this.baseUrl}/dailymenu?res_id=${restaurantId}`, {
      headers: { 'user-key': this.credentials.apiKey }
    });
  }
}

module.exports = ZomatoConnector;
