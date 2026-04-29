const mongoose = require('mongoose');

// 🍪 Cookie Consent Model
const cookieConsentSchema = new mongoose.Schema({
    // User identifier (if logged in)
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false,
        sparse: true // Allow multiple entries for anonymous users
    },
    
    // Session identifier (for anonymous users)
    sessionId: {
        type: String,
        required: false,
        sparse: true
    },
    
    // Cookie preferences
    preferences: {
        essential: {
            type: Boolean,
            default: true,
            required: true
        },
        analytics: {
            type: Boolean,
            default: false
        },
        marketing: {
            type: Boolean,
            default: false
        },
        personalization: {
            type: Boolean,
            default: false
        },
        consent: {
            type: String,
            enum: ['accepted', 'rejected', 'custom', 'pending'],
            default: 'pending'
        }
    },
    
    // Metadata
    userAgent: {
        type: String,
        required: false
    },
    
    ip: {
        type: String,
        required: false
    },
    
    // Consent history
    consentHistory: [{
        action: {
            type: String,
            enum: ['accepted', 'rejected', 'modified'],
            required: true
        },
        preferences: {
            essential: Boolean,
            analytics: Boolean,
            marketing: Boolean,
            personalization: Boolean
        },
        timestamp: {
            type: Date,
            default: Date.now
        },
        userAgent: String,
        ip: String
    }],
    
    // Timestamps
    createdAt: {
        type: Date,
        default: Date.now
    },
    
    updatedAt: {
        type: Date,
        default: Date.now
    },
    
    // When consent expires (1 year by default)
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
    }
}, {
    timestamps: true
});

// Indexes for efficient queries
cookieConsentSchema.index({ userId: 1 });
cookieConsentSchema.index({ sessionId: 1 });
cookieConsentSchema.index({ expiresAt: 1 });
cookieConsentSchema.index({ 'preferences.consent': 1 });

// Methods

// Check if consent is still valid
cookieConsentSchema.methods.isConsentValid = function() {
    return this.expiresAt > new Date();
};

// Update consent with history tracking
cookieConsentSchema.methods.updateConsent = function(newPreferences, metadata = {}) {
    // Add to history
    this.consentHistory.push({
        action: this.preferences.consent === 'pending' ? 'accepted' : 'modified',
        preferences: { ...this.preferences },
        timestamp: new Date(),
        userAgent: metadata.userAgent || this.userAgent,
        ip: metadata.ip || this.ip
    });
    
    // Update preferences
    this.preferences = { ...this.preferences, ...newPreferences };
    
    // Update expiration
    this.expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    
    // Update metadata
    if (metadata.userAgent) this.userAgent = metadata.userAgent;
    if (metadata.ip) this.ip = metadata.ip;
    
    return this.save();
};

// Get current consent status
cookieConsentSchema.methods.getConsentStatus = function() {
    return {
        valid: this.isConsentValid(),
        preferences: this.preferences,
        expiresAt: this.expiresAt,
        lastUpdated: this.updatedAt
    };
};

// Static methods

// Find by user or session
cookieConsentSchema.statics.findByUserOrSession = function(userId, sessionId) {
    return this.findOne({
        $or: [
            { userId: userId },
            { sessionId: sessionId }
        ]
    }).sort({ createdAt: -1 });
};

// Create or update consent
cookieConsentSchema.statics.createOrUpdateConsent = function(identifier, preferences, metadata = {}) {
    const isUserId = mongoose.Types.ObjectId.isValid(identifier);
    const query = isUserId ? { userId: identifier } : { sessionId: identifier };
    
    return this.findOneAndUpdate(
        query,
        {
            preferences,
            userAgent: metadata.userAgent,
            ip: metadata.ip,
            updatedAt: new Date(),
            expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
            $push: {
                consentHistory: {
                    action: 'accepted',
                    preferences,
                    timestamp: new Date(),
                    userAgent: metadata.userAgent,
                    ip: metadata.ip
                }
            }
        },
        {
            upsert: true,
            new: true,
            setDefaultsOnInsert: true
        }
    );
};

// Clean expired consents
cookieConsentSchema.statics.cleanExpiredConsents = function() {
    return this.deleteMany({
        expiresAt: { $lt: new Date() }
    });
};

// Get consent statistics
cookieConsentSchema.statics.getConsentStatistics = function() {
    return this.aggregate([
        {
            $match: {
                expiresAt: { $gt: new Date() }
            }
        },
        {
            $group: {
                _id: '$preferences.consent',
                count: { $sum: 1 }
            }
        }
    ]);
};

// Middleware to update timestamps
cookieConsentSchema.pre('save', function(next) {
    this.updatedAt = new Date();
    next();
});

module.exports = mongoose.model('CookieConsent', cookieConsentSchema);
