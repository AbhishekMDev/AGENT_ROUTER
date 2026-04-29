const EventEmitter = require('events');
const WebSocketService = require('../services/websocketService');
const AlertService = require('../services/alertService');

const auditLogEmitter = new EventEmitter();
const securityAlertEmitter = new EventEmitter();
const alertEmitter = new EventEmitter();

auditLogEmitter.on('newAuditLog', (auditLog) => {
  WebSocketService.broadcastAuditLog(auditLog);
});

securityAlertEmitter.on('newSecurityAlert', (alert) => {
  WebSocketService.broadcastAlert(alert);
  AlertService.sendAlert(alert, ['dashboard']);
});

module.exports = {
  auditLogEmitter,
  securityAlertEmitter,
  alertEmitter
};
