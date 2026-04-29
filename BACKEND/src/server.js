const https = require('https');
const fs = require('fs');
const WebSocket = require('ws');
const app = require('./app');
const WebSocketService = require('./services/websocketService');
const { auditLogEmitter, securityAlertEmitter } = require('./events');

// Set up global emitters for backward compatibility
global.auditLogEmitter = auditLogEmitter;
global.securityAlertEmitter = securityAlertEmitter;

// Load SSL certificates
const sslOptions = {
  key: fs.readFileSync(__dirname + '/../ssl/key.pem'),
  cert: fs.readFileSync(__dirname + '/../ssl/cert.pem')
};

const server = https.createServer(sslOptions, app);

// WebSocket Server
const wss = new WebSocket.Server({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  console.log('WebSocket client connected');

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      if (data.type === 'subscribe') {
        const clientId = WebSocketService.addClient(ws, data.userId || 'anonymous', data.channel || 'general');
        ws.send(JSON.stringify({ type: 'subscribed', clientId }));
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
    }
  });

  ws.on('close', () => {
    console.log('WebSocket client disconnected');
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
  });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  console.log(`Health check: https://localhost:${PORT}/api/health`);
  console.log(`Admin Dashboard: https://localhost:${PORT}/admin-dashboard`);
  console.log(`WebSocket: wss://localhost:${PORT}/ws`);
});
