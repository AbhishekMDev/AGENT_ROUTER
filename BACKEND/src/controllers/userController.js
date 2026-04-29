const User = require('../models/User');
const logger = require('../utils/logger');
const SentryService = require('../services/sentryService');

// @desc    Save onboarding data
// @route   POST /api/user/onboarding
// @access  Private
exports.saveOnboarding = async (req, res) => {
  try {
    const userId = req.user.id;
    const { source, use_case, team_size, project_type, idea_clarity } = req.body;

    // Validate required fields
    if (!source || !use_case || !team_size || !project_type || !idea_clarity) {
      return res.status(400).json({
        success: false,
        message: 'All onboarding fields are required'
      });
    }

    // Validate use_case is an array with 1-3 items
    if (!Array.isArray(use_case) || use_case.length < 1 || use_case.length > 3) {
      return res.status(400).json({
        success: false,
        message: 'Please select between 1 and 3 use cases'
      });
    }

    // Validate project_type
    if (!['personal', 'company'].includes(project_type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid project type'
      });
    }

    // Validate idea_clarity
    if (!['clear', 'need_help'].includes(idea_clarity)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid idea clarity selection'
      });
    }

    // Update user with onboarding data
    const user = await User.findByIdAndUpdate(
      userId,
      {
        onboarding: {
          source,
          use_case,
          team_size,
          project_type,
          idea_clarity,
          completedAt: new Date()
        }
      },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    logger.info('Onboarding data saved successfully', {
      userId,
      source,
      use_case,
      team_size,
      project_type,
      idea_clarity
    });

    res.status(200).json({
      success: true,
      message: 'Onboarding data saved successfully',
      data: {
        onboarding: user.onboarding
      }
    });
  } catch (error) {
    logger.error('Save onboarding error', {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id
    });
    SentryService.captureException(error);
    
    res.status(500).json({
      success: false,
      message: 'Server error while saving onboarding data'
    });
  }
};

// @desc    Get onboarding data
// @route   GET /api/user/onboarding
// @access  Private
exports.getOnboarding = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select('onboarding');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        onboarding: user.onboarding
      }
    });
  } catch (error) {
    logger.error('Get onboarding error', {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id
    });
    SentryService.captureException(error);
    
    res.status(500).json({
      success: false,
      message: 'Server error while fetching onboarding data'
    });
  }
};

// @desc    Check if onboarding is completed
// @route   GET /api/user/onboarding/status
// @access  Private
exports.getOnboardingStatus = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).select('onboarding');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const isCompleted = !!(user.onboarding && user.onboarding.completedAt);

    res.status(200).json({
      success: true,
      data: {
        completed: isCompleted,
        onboarding: user.onboarding
      }
    });
  } catch (error) {
    logger.error('Get onboarding status error', {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id
    });
    SentryService.captureException(error);
    
    res.status(500).json({
      success: false,
      message: 'Server error while checking onboarding status'
    });
  }
};
