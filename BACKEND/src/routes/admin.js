const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const adminValidator = require('../validators/adminValidator');
const { protect, authorize } = require('../middleware/auth');
const { adminLimiter, sensitiveLimiter } = require('../middleware/rateLimiter');

// All admin routes require authentication and admin role
router.use(protect);
router.use(authorize('admin', 'ceo', 'cto', 'cfo'));
router.use(adminLimiter); // Apply rate limiting to all admin routes

// Audit log routes
router.get('/logs', adminController.getLogs);
router.get('/logs/recent', adminController.getRecentLogs);
router.get('/logs/user/:userId', adminController.getUserLogs);
router.get('/logs/ip/:ip', adminController.getIPLogs);
router.get('/logs/high-risk', adminController.getHighRiskLogs);
router.get('/logs/statistics', adminController.getLogStatistics);

// User activity routes
router.get('/user/:id/activity', adminController.getUserActivity);
router.get('/user/:id/risk-profile', adminController.getUserRiskProfile);

// IP routes
router.get('/ip/:ip/risk-profile', adminController.getIPRiskProfile);

// Security alert routes
router.get('/security-alerts', adminController.getSecurityAlerts);
router.get('/security-alerts/unresolved', adminController.getUnresolvedAlerts);
router.put('/security-alerts/:alertId/resolve', adminController.resolveAlert);
router.get('/security-alerts/statistics', adminController.getAlertStatistics);

// Risk report routes
router.get('/risk-report', adminController.getRiskReport);

// IP management routes
router.post('/block-ip', sensitiveLimiter, adminValidator.validateBlockIP, adminController.blockIP);
router.post('/unblock-ip', sensitiveLimiter, adminValidator.validateBlockIP, adminController.unblockIP);

// User management routes
router.post('/unlock-user', sensitiveLimiter, adminValidator.validateUnlockUser, adminController.unlockUser);
router.post('/lock-user', sensitiveLimiter, adminValidator.validateLockUser, adminController.lockUser);

// Dashboard
router.get('/dashboard', adminController.getDashboard);

module.exports = router;
