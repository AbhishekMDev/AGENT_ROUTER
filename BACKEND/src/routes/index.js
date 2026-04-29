const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const adminRoutes = require('./admin');
const captchaRoutes = require('./captcha');
const cookieRoutes = require('./cookieRoutes');
const userRoutes = require('./user');

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/captcha', captchaRoutes);
router.use('/cookie', cookieRoutes);
router.use('/user', userRoutes);

module.exports = router;
