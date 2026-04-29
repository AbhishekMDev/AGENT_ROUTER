const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// @route   POST /api/user/onboarding
router.post('/onboarding', userController.saveOnboarding);

// @route   GET /api/user/onboarding
router.get('/onboarding', userController.getOnboarding);

// @route   GET /api/user/onboarding/status
router.get('/onboarding/status', userController.getOnboardingStatus);

module.exports = router;
