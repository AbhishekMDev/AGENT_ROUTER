const EventEmitter = require('events');

class WebSocketService extends EventEmitter {
  constructor() {
    super();
    this.clients = new Map();
    this.auditLogClients = new Set();
    this.alertClients = new Set();
  }

  /**
   * Add a new WebSocket client
   */
  addClient(ws, userId, type = 'general') {
    const clientId = `${userId}-${Date.now()}-${Math.random()}`;
    this.clients.set(clientId, { ws, userId, type });

    if (type === 'audit') {
      this.auditLogClients.add(clientId);
    } else if (type === 'alert') {
      this.alertClients.add(clientId);
    }

    ws.on('close', () => {
      this.removeClient(clientId);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      this.removeClient(clientId);
    });

    console.log(`WebSocket client connected: ${clientId} (type: ${type})`);
    return clientId;
  }

  /**
   * Remove a WebSocket client
   */
  removeClient(clientId) {
    this.auditLogClients.delete(clientId);
    this.alertClients.delete(clientId);
    this.clients.delete(clientId);
    console.log(`WebSocket client disconnected: ${clientId}`);
  }

  /**
   * Broadcast audit log to all audit clients
   */
  broadcastAuditLog(auditLog) {
    const message = JSON.stringify({
      type: 'audit_log',
      data: auditLog
    });

    this.auditLogClients.forEach(clientId => {
      const client = this.clients.get(clientId);
      if (client && client.ws.readyState === 1) {
        try {
          client.ws.send(message);
        } catch (error) {
          console.error('Error sending audit log to client:', error);
          this.removeClient(clientId);
        }
      }
    });
  }

  /**
   * Broadcast security alert to all alert clients
   */
  broadcastAlert(alert) {
    const message = JSON.stringify({
      type: 'security_alert',
      data: alert
    });

    this.alertClients.forEach(clientId => {
      const client = this.clients.get(clientId);
      if (client && client.ws.readyState === 1) {
        try {
          client.ws.send(message);
        } catch (error) {
          console.error('Error sending alert to client:', error);
          this.removeClient(clientId);
        }
      }
    });
  }

  /**
   * Broadcast to all clients
   */
  broadcast(message) {
    this.clients.forEach((client, clientId) => {
      if (client.ws.readyState === 1) {
        try {
          client.ws.send(JSON.stringify(message));
        } catch (error) {
          console.error('Error broadcasting to client:', error);
          this.removeClient(clientId);
        }
      }
    });
  }

  /**
   * Get client count
   */
  getClientCount() {
    return {
      total: this.clients.size,
      audit: this.auditLogClients.size,
      alert: this.alertClients.size
    };
  }
}

module.exports = new WebSocketService();
