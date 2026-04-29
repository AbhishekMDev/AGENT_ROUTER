const cookieParser = require('cookie-parser');
const crypto = require('crypto');

// 🍪 Cookie Management & Session Handler
class CookieManager {
    constructor() {
        this.defaultOptions = {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/'
        };
    }

    // Parse and validate cookie preferences
    parseCookiePreferences(req) {
        const preferences = req.body || {};
        
        return {
            essential: true, // Always required
            analytics: preferences.analytics === true,
            marketing: preferences.marketing === true,
            personalization: preferences.personalization === true,
            consent: preferences.consent || 'rejected',
            timestamp: new Date().toISOString(),
            userAgent: req.get('User-Agent'),
            ip: req.ip
        };
    }

    // Set cookies based on user preferences
    setCookies(res, preferences, userId = null) {
        const cookies = {};

        // Essential cookies (always set)
        cookies.session_id = {
            value: this.generateSecureToken(),
            options: { ...this.defaultOptions, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
        };

        // Authentication cookie (if user is logged in)
        if (userId) {
            cookies.auth_token = {
                value: this.generateSecureToken(),
                options: { ...this.defaultOptions, maxAge: 15 * 60 * 1000 } // 15 minutes
            };
        }

        // Analytics cookies
        if (preferences.analytics) {
            cookies.analytics_enabled = {
                value: 'true',
                options: { ...this.defaultOptions, maxAge: 365 * 24 * 60 * 60 * 1000 } // 1 year
            };
            
            cookies.user_tracking_id = {
                value: this.generateTrackingId(),
                options: { ...this.defaultOptions, maxAge: 365 * 24 * 60 * 60 * 1000 }
            };
        }

        // Marketing cookies
        if (preferences.marketing) {
            cookies.marketing_consent = {
                value: 'true',
                options: { ...this.defaultOptions, maxAge: 180 * 24 * 60 * 60 * 1000 } // 6 months
            };
            
            cookies.ad_tracking_id = {
                value: this.generateAdTrackingId(),
                options: { ...this.defaultOptions, maxAge: 180 * 24 * 60 * 60 * 1000 }
            };
        }

        // Personalization cookies
        if (preferences.personalization) {
            cookies.preferences_saved = {
                value: 'true',
                options: { ...this.defaultOptions, maxAge: 365 * 24 * 60 * 60 * 1000 }
            };
        }

        // Set all cookies
        Object.entries(cookies).forEach(([name, cookie]) => {
            res.cookie(name, cookie.value, cookie.options);
        });

        return cookies;
    }

    // Remove non-essential cookies
    removeNonEssentialCookies(res) {
        const cookiesToRemove = [
            'analytics_enabled',
            'user_tracking_id',
            'marketing_consent',
            'ad_tracking_id',
            'preferences_saved',
            'theme',
            'language',
            'user_preferences'
        ];

        cookiesToRemove.forEach(name => {
            res.clearCookie(name, { 
                path: '/', 
                httpOnly: true, 
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict'
            });
        });
    }

    // Generate secure random tokens
    generateSecureToken() {
        return crypto.randomBytes(32).toString('hex');
    }

    generateTrackingId() {
        return 'track_' + crypto.randomBytes(16).toString('hex');
    }

    generateAdTrackingId() {
        return 'ad_' + crypto.randomBytes(16).toString('hex');
    }

    // Validate session
    validateSession(req) {
        const sessionId = req.cookies?.session_id;
        
        if (!sessionId) {
            return { valid: false, reason: 'No session cookie' };
        }

        // Here you would typically validate against your session store
        // For now, we'll just check if it exists and has valid format
        if (sessionId.length !== 64) { // 32 bytes * 2 (hex)
            return { valid: false, reason: 'Invalid session format' };
        }

        return { valid: true, sessionId };
    }

    // Session management middleware
    sessionMiddleware() {
        return (req, res, next) => {
            const sessionValidation = this.validateSession(req);
            
            if (!sessionValidation.valid) {
                // Create new session
                const newSessionId = this.generateSecureToken();
                res.cookie('session_id', newSessionId, {
                    ...this.defaultOptions,
                    maxAge: 24 * 60 * 60 * 1000
                });
                req.sessionId = newSessionId;
            } else {
                req.sessionId = sessionValidation.sessionId;
            }

            next();
        };
    }

    // Cookie preferences middleware
    cookiePreferencesMiddleware() {
        return (req, res, next) => {
            // Get user's cookie preferences from database or cookies
            const preferencesCookie = req.cookies?.cookie_preferences;
            
            if (preferencesCookie) {
                try {
                    req.cookiePreferences = JSON.parse(preferencesCookie);
                } catch (error) {
                    req.cookiePreferences = {
                        essential: true,
                        analytics: false,
                        marketing: false,
                        personalization: false,
                        consent: 'rejected'
                    };
                }
            } else {
                // Default preferences
                req.cookiePreferences = {
                    essential: true,
                    analytics: false,
                    marketing: false,
                    personalization: false,
                    consent: 'pending'
                };
            }

            next();
        };
    }

    // Analytics tracking (only if consented)
    trackAnalytics(req, data) {
        if (!req.cookiePreferences?.analytics) {
            return false;
        }

        // Log analytics data
        const analyticsData = {
            sessionId: req.sessionId,
            trackingId: req.cookies?.user_tracking_id,
            timestamp: new Date().toISOString(),
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            ...data
        };

        // Here you would send this to your analytics service
        console.log('Analytics Event:', analyticsData);
        
        return true;
    }

    // Marketing tracking (only if consented)
    trackMarketing(req, data) {
        if (!req.cookiePreferences?.marketing) {
            return false;
        }

        const marketingData = {
            adTrackingId: req.cookies?.ad_tracking_id,
            sessionId: req.sessionId,
            timestamp: new Date().toISOString(),
            ...data
        };

        // Here you would send this to your marketing platform
        console.log('Marketing Event:', marketingData);
        
        return true;
    }

    // Store user preferences
    async storeUserPreferences(userId, preferences) {
        try {
            // Here you would save to your database
            // For now, we'll just log it
            console.log(`Storing preferences for user ${userId}:`, preferences);
            
            return {
                success: true,
                message: 'Preferences stored successfully'
            };
        } catch (error) {
            console.error('Error storing preferences:', error);
            return {
                success: false,
                message: 'Failed to store preferences'
            };
        }
    }

    // Get user preferences
    async getUserPreferences(userId) {
        try {
            // Here you would retrieve from your database
            // For now, return default
            return {
                essential: true,
                analytics: false,
                marketing: false,
                personalization: false,
                consent: 'pending'
            };
        } catch (error) {
            console.error('Error retrieving preferences:', error);
            return null;
        }
    }
}

// Export singleton instance
const cookieManager = new CookieManager();

// Middleware functions
const handleCookiePreferences = async (req, res) => {
    try {
        const preferences = cookieManager.parseCookiePreferences(req);
        const userId = req.user?.id || null;

        // Store preferences
        if (userId) {
            await cookieManager.storeUserPreferences(userId, preferences);
        }

        // Set cookies based on preferences
        const cookiesSet = cookieManager.setCookies(res, preferences, userId);

        // Store preferences in cookie for client-side access
        res.cookie('cookie_preferences', JSON.stringify(preferences), {
            ...cookieManager.defaultOptions,
            maxAge: 365 * 24 * 60 * 60 * 1000
        });

        // If rejected, remove non-essential cookies
        if (preferences.consent === 'rejected') {
            cookieManager.removeNonEssentialCookies(res);
        }

        res.json({
            success: true,
            message: 'Cookie preferences saved successfully',
            preferences,
            cookiesSet: Object.keys(cookiesSet)
        });

    } catch (error) {
        console.error('Cookie preference error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to save cookie preferences'
        });
    }
};

const getCookieStatus = (req, res) => {
    const preferences = req.cookiePreferences || {};
    const cookies = req.cookies || {};

    res.json({
        success: true,
        preferences,
        currentCookies: Object.keys(cookies),
        sessionId: req.sessionId
    });
};

module.exports = {
    CookieManager,
    cookieManager,
    handleCookiePreferences,
    getCookieStatus
};
