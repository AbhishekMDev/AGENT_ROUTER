const express = require('express');
const router = express.Router();
const captchaController = require('../controllers/captchaController');

// @route   GET /api/captcha
router.get('/', captchaController.generate);

module.exports = router;
