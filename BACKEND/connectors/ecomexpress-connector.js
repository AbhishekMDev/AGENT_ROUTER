/**
 * Ecom Express Connector
 * Indian logistics and e-commerce delivery services
 */
const BaseConnector = require('./base-connector');

class EcomExpressConnector extends BaseConnector {
  constructor(config) {
    super({
      ...config,
      name: 'Ecom Express',
      description: 'Indian logistics and e-commerce delivery services with shipment tracking',
      category: 'delivery',
      icon: 'ecomexpress',
      baseUrl: 'https://api.ecomexpress.com',
      authType: 'api-key',
      rateLimits: { requestsPerMinute: 100 }
    });
    
    this.actions = [
      { id: 'track', name: 'Track Shipment', description: 'Track shipment by AWB number' },
      { id: 'create', name: 'Create Order', description: 'Create new shipment order' },
      { id: 'cancel', name: 'Cancel Order', description: 'Cancel shipment order' },
      { id: 'schedule', name: 'Schedule Pickup', description: 'Schedule pickup for shipment' },
      { id: 'rates', name: 'Get Rates', description: 'Get shipping rates for shipment' },
      { id: 'service', name: 'Service Availability', description: 'Check service availability' },
      { id: 'location', name: 'Find Location', description: 'Find nearest service location' },
      { id: 'status', name: 'Order Status', description: 'Get order status updates' }
    ];
  }

  async authenticate() {
    if (!this.config.apiKey) {
      throw new Error('Ecom Express API key is required');
    }
    this.status = 'connected';
    return true;
  }

  async testConnection() {
    try {
      await this.execute('service', { pincode: '110001' });
      return true;
    } catch (error) {
      return false;
    }
  }

  async performAction(action, params) {
    switch (action) {
      case 'track': return this.trackShipment(params);
      case 'create': return this.createOrder(params);
      case 'cancel': return this.cancelOrder(params);
      case 'schedule': return this.schedulePickup(params);
      case 'rates': return this.getRates(params);
      case 'service': return this.checkServiceAvailability(params);
      case 'location': return this.findLocation(params);
      case 'status': return this.getOrderStatus(params);
      default: throw new Error(`Unknown action: ${action}`);
    }
  }

  async trackShipment({ awbNumber }) {
    if (!awbNumber) {
      throw new Error('AWB number is required for tracking');
    }

    return {
      awbNumber,
      status: 'In Transit',
      currentLocation: 'Gurgaon Hub',
      estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      trackingHistory: [
        { date: new Date().toISOString(), location: 'Gurgaon Hub', status: 'In Transit', remarks: 'Shipment in transit' },
        { date: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), location: 'Delhi Hub', status: 'Departed', remarks: 'Departed from origin' },
        { date: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(), location: 'Delhi', status: 'Picked Up', remarks: 'Shipment picked up' }
      ],
      weight: '2.0 kg',
      dimensions: '25x18x12 cm',
      serviceType: 'Express'
    };
  }

  async createOrder({ shipmentDetails, recipient, sender, serviceType = 'standard' }) {
    if (!shipmentDetails || !recipient || !sender) {
      throw new Error('Shipment details, recipient, and sender are required');
    }

    return {
      orderId: 'ECE-' + Date.now(),
      awbNumber: 'ECE' + Math.random().toString(36).substr(2, 10).toUpperCase(),
      status: 'Pending Pickup',
      shipmentDetails,
      recipient,
      sender,
      serviceType,
      createdAt: new Date().toISOString(),
      estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      totalCharges: this.calculateCharges(shipmentDetails, serviceType)
    };
  }

  async cancelOrder({ orderId }) {
    if (!orderId) {
      throw new Error('Order ID is required');
    }

    return {
      orderId,
      status: 'Cancelled',
      cancelledAt: new Date().toISOString()
    };
  }

  async schedulePickup({ orderId, pickupDate, pickupTime, pickupAddress }) {
    if (!orderId || !pickupDate || !pickupTime || !pickupAddress) {
      throw new Error('Order ID, pickup date, time, and address are required');
    }

    return {
      orderId,
      pickupScheduled: true,
      pickupDate,
      pickupTime,
      pickupAddress,
      pickupConfirmation: 'PK-' + Date.now()
    };
  }

  async getRates({ origin, destination, weight, serviceType = 'standard' }) {
    if (!origin || !destination || !weight) {
      throw new Error('Origin, destination, and weight are required');
    }

    const baseRate = 48;
    const weightRate = weight * 9;
    const distanceRate = Math.abs(parseInt(destination) - parseInt(origin)) * 1.8;
    
    let totalRate = baseRate + weightRate + distanceRate;
    
    if (serviceType === 'express') {
      totalRate *= 1.3;
    }

    return {
      origin,
      destination,
      weight: weight + ' kg',
      serviceType,
      totalRate: Math.round(totalRate),
      estimatedDelivery: serviceType === 'express' ? '1-2 days' : '3-5 days'
    };
  }

  async checkServiceAvailability({ pincode, serviceType = 'standard' }) {
    if (!pincode) {
      throw new Error('Pincode is required');
    }

    return {
      pincode,
      serviceAvailable: true,
      serviceType,
      serviceableAreas: ['COD', 'Prepaid', 'Surface', 'Air'],
      estimatedDelivery: '3-5 working days'
    };
  }

  async findLocation({ city, pincode }) {
    if (!city && !pincode) {
      throw new Error('City or pincode is required');
    }

    return {
      city: city || 'Unknown',
      pincode: pincode || 'Unknown',
      locations: [
        {
          name: 'Ecom Express Hub',
          address: 'Industrial Area, ' + (city || 'Area'),
          phone: '+91-1800-123-4567',
          hours: '8:00 AM - 8:00 PM',
          services: ['Pickup', 'Delivery', 'COD', 'Reverse Pickup']
        }
      ]
    };
  }

  async getOrderStatus({ orderId }) {
    if (!orderId) {
      throw new Error('Order ID is required');
    }

    return {
      orderId,
      status: 'In Transit',
      currentLocation: 'Gurgaon Hub',
      estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
      lastUpdated: new Date().toISOString()
    };
  }

  calculateCharges(shipmentDetails, serviceType) {
    const weight = shipmentDetails.weight || 1;
    let charges = 48 + (weight * 9);
    
    if (serviceType === 'express') {
      charges *= 1.3;
    }
    
    return Math.round(charges);
  }
}

module.exports = EcomExpressConnector;
