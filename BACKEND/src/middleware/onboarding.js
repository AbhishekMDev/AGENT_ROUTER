const User = require('../models/User');

// Middleware to check if user has completed onboarding
const checkOnboarding = async (req, res, next) => {
  try {
    // Skip for non-authenticated requests (let auth middleware handle that)
    if (!req.user) {
      return next();
    }

    const user = await User.findById(req.user.id).select('onboarding');
    
    if (!user) {
      return next();
    }

    // Check if onboarding is completed
    const isCompleted = user.onboarding && user.onboarding.completedAt;

    // Attach to request for use in controllers/routes
    req.onboardingCompleted = !!isCompleted;
    
    next();
  } catch (error) {
    // If there's an error, just continue (don't block the request)
    console.error('Onboarding check error:', error);
    next();
  }
};

module.exports = { checkOnboarding };
