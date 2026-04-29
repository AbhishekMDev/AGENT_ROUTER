const { cookieManager } = require('../middleware/cookieManager');
const CookieConsentRepository = require('../repositories/cookieConsentRepository');
const ApiResponse = require('../utils/apiResponse');
const logger = require('../utils/logger');

const cookieController = {
  async savePreferences(req, res) {
    const preferences = cookieManager.parseCookiePreferences(req);
    const userId = req.user?.id || null;
    const sessionId = req.sessionId;

    const consentData = await CookieConsentRepository.createOrUpdate(
      userId || sessionId, preferences,
      { userAgent: req.get('User-Agent'), ip: req.ip }
    );

    const cookiesSet = cookieManager.setCookies(res, preferences, userId);

    res.cookie('cookie_preferences', JSON.stringify(preferences), {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 365 * 24 * 60 * 60 * 1000
    });

    if (preferences.consent === 'rejected') {
      cookieManager.removeNonEssentialCookies(res);
    }

    return ApiResponse.success(res, {
      preferences,
      cookiesSet: Object.keys(cookiesSet),
      consentId: consentData._id,
      expiresAt: consentData.expiresAt
    }, 'Cookie preferences saved successfully');
  },

  async getStatus(req, res) {
    const userId = req.user?.id || null;
    const sessionId = req.sessionId;

    const consent = await CookieConsentRepository.findByUserOrSession(userId, sessionId);
    const cookiePreferences = req.cookies?.cookie_preferences ? JSON.parse(req.cookies.cookie_preferences) : null;
    const currentCookies = Object.keys(req.cookies || {});

    return ApiResponse.success(res, {
      storedConsent: consent ? consent.getConsentStatus() : null,
      cookiePreferences,
      currentCookies,
      sessionId,
      userId: userId || 'anonymous'
    });
  },

  async acceptAll(req, res) {
    const preferences = { essential: true, analytics: true, marketing: true, personalization: true, consent: 'accepted' };
    const userId = req.user?.id || null;
    const sessionId = req.sessionId;

    const consentData = await CookieConsentRepository.createOrUpdate(
      userId || sessionId, preferences,
      { userAgent: req.get('User-Agent'), ip: req.ip }
    );

    const cookiesSet = cookieManager.setCookies(res, preferences, userId);

    res.cookie('cookie_preferences', JSON.stringify(preferences), {
      httpOnly: false, secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', maxAge: 365 * 24 * 60 * 60 * 1000
    });

    return ApiResponse.success(res, {
      preferences, cookiesSet: Object.keys(cookiesSet), consentId: consentData._id
    }, 'All cookies accepted! Your preferences have been saved.');
  },

  async rejectAll(req, res) {
    const preferences = { essential: true, analytics: false, marketing: false, personalization: false, consent: 'rejected' };
    const userId = req.user?.id || null;
    const sessionId = req.sessionId;

    const consentData = await CookieConsentRepository.createOrUpdate(
      userId || sessionId, preferences,
      { userAgent: req.get('User-Agent'), ip: req.ip }
    );

    cookieManager.removeNonEssentialCookies(res);
    const cookiesSet = cookieManager.setCookies(res, preferences, userId);

    res.cookie('cookie_preferences', JSON.stringify(preferences), {
      httpOnly: false, secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict', maxAge: 365 * 24 * 60 * 60 * 1000
    });

    return ApiResponse.success(res, {
      preferences, cookiesSet: Object.keys(cookiesSet), consentId: consentData._id
    }, 'All non-essential cookies rejected! Only essential cookies will be used.');
  },

  async getAnalytics(req, res) {
    if (req.user.role !== 'admin') {
      return ApiResponse.error(res, 'Admin access required', 403);
    }

    const stats = await CookieConsentRepository.getStatistics();
    const totalConsents = await CookieConsentRepository.countDocuments({ expiresAt: { $gt: new Date() } });
    const recentConsents = await CookieConsentRepository.countDocuments({ createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } });

    return ApiResponse.success(res, { statistics: stats, totalConsents, recentConsents, reportGenerated: new Date().toISOString() });
  },

  async clearPreferences(req, res) {
    const userId = req.user?.id || null;
    const sessionId = req.sessionId;

    if (userId) {
      await CookieConsentRepository.deleteByUserId(userId);
    } else {
      await CookieConsentRepository.deleteBySessionId(sessionId);
    }

    const allCookies = Object.keys(req.cookies || {});
    allCookies.forEach(cookieName => {
      res.clearCookie(cookieName, { path: '/', httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict' });
    });

    return ApiResponse.success(res, { cookiesRemoved: allCookies }, 'All cookie data has been cleared');
  },

  async trackEvent(req, res) {
    const { event, data } = req.body;
    const preferences = req.cookies?.cookie_preferences ? JSON.parse(req.cookies.cookie_preferences) : null;

    if (!preferences?.analytics) {
      return ApiResponse.error(res, 'Analytics tracking not consented', 400);
    }

    const tracked = cookieManager.trackAnalytics(req, { event, ...data });
    return ApiResponse.success(res, {}, tracked ? 'Event tracked successfully' : 'Failed to track event');
  }
};

module.exports = cookieController;
