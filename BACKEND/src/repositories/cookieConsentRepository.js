const CookieConsent = require('../models/CookieConsent');

class CookieConsentRepository {
  static async createOrUpdate(identifier, preferences, meta) {
    return CookieConsent.createOrUpdateConsent(identifier, preferences, meta);
  }

  static async findByUserOrSession(userId, sessionId) {
    return CookieConsent.findByUserOrSession(userId, sessionId);
  }

  static async countDocuments(query = {}) {
    return CookieConsent.countDocuments(query);
  }

  static async deleteByUserId(userId) {
    return CookieConsent.deleteMany({ userId });
  }

  static async deleteBySessionId(sessionId) {
    return CookieConsent.deleteMany({ sessionId });
  }

  static async getStatistics() {
    return CookieConsent.getConsentStatistics();
  }
}

module.exports = CookieConsentRepository;
