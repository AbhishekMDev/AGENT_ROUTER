const express = require('express');
const router = express.Router();
const cookieController = require('../controllers/cookieController');
const cookieValidator = require('../validators/cookieValidator');
const { simpleAuth } = require('../middleware/simpleAuth');

// Cookie Consent Routes
router.post('/cookie-preferences', cookieController.savePreferences);
router.get('/cookie-status', cookieController.getStatus);
router.post('/accept-all-cookies', cookieController.acceptAll);
router.post('/reject-all-cookies', cookieController.rejectAll);
router.get('/cookie-analytics', simpleAuth, cookieController.getAnalytics);
router.delete('/cookie-preferences', cookieController.clearPreferences);
router.post('/track-event', cookieValidator.validateTrackEvent, cookieController.trackEvent);

module.exports = router;
