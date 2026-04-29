const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  try {
    let token;
    
    // Check for token in cookies
    if (req.cookies && req.cookies.jwt) {
      token = req.cookies.jwt;
    }
    
    // Check for token in Authorization header
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }
    
    try {
      // Verify token with explicit algorithm and claims validation
      const decoded = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256'],
        issuer: process.env.JWT_ISSUER || 'agent-router',
        audience: process.env.JWT_AUDIENCE || 'agent-router-api'
      });
      
      // Get user from token
      req.user = await User.findById(decoded.id);
      
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'User not found'
        });
      }
      
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Token is invalid or expired'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Server error in authentication'
    });
  }
};

// Generate JWT Access Token (short-lived)
const generateToken = (id) => {
  return jwt.sign(
    { id }, 
    process.env.JWT_SECRET, 
    {
      expiresIn: process.env.JWT_EXPIRE || '15m', // 15 minutes for access token
      issuer: process.env.JWT_ISSUER || 'agent-router',
      audience: process.env.JWT_AUDIENCE || 'agent-router-api',
      subject: id.toString()
    }
  );
};

// Generate Refresh Token (long-lived)
const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString('hex');
};

// Set JWT as HTTP-only cookie with refresh token
const sendTokenResponse = async (user, statusCode, res) => {
  const accessToken = generateToken(user._id);
  const refreshToken = generateRefreshToken();
  
  // Save refresh token to user
  await user.addRefreshToken(refreshToken);
  
  // Access token cookie (short-lived)
  const accessOptions = {
    expires: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
    httpOnly: true,
    secure: true, // Always use HTTPS
    sameSite: 'strict',
    path: '/'
  };
  
  // Refresh token cookie (long-lived)
  const refreshOptions = {
    expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    httpOnly: true,
    secure: true, // Always use HTTPS
    sameSite: 'strict',
    path: '/'
  };
  
  res.status(statusCode)
    .cookie('jwt', accessToken, accessOptions)
    .cookie('refreshToken', refreshToken, refreshOptions)
    .json({
      success: true,
      // Don't expose tokens in response body - rely on httpOnly cookies
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        permissions: user.permissions,
        isVerified: user.isVerified
      }
    });
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role '${req.user.role}' is not authorized to access this route`
      });
    }
    next();
  };
};

// Permission-based authorization middleware
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user.permissions || !req.user.permissions.includes(permission)) {
      return res.status(403).json({
        success: false,
        message: `User does not have the required permission: ${permission}`
      });
    }
    next();
  };
};

// Verify refresh token and generate new access token (with rotation)
const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.cookies;
    
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'No refresh token provided'
      });
    }
    
    // Find users with non-expired refresh tokens
    const users = await User.find({
      'refreshTokens.expiresAt': { $gt: Date.now() }
    });
    
    let user = null;
    let matchedToken = null;
    
    // Compare the token with hashed tokens
    const bcrypt = require('bcryptjs');
    for (const u of users) {
      for (const rt of u.refreshTokens) {
        if (rt.expiresAt > Date.now()) {
          const isValid = await bcrypt.compare(refreshToken, rt.token);
          if (isValid) {
            user = u;
            matchedToken = rt.token;
            break;
          }
        }
      }
      if (user) break;
    }
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired refresh token'
      });
    }
    
    // TOKEN ROTATION: Generate new refresh token
    const newRefreshToken = generateRefreshToken();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    
    // Remove old refresh token
    await User.updateOne(
      { _id: user._id },
      { $pull: { refreshTokens: { token: matchedToken } } }
    );
    
    // Hash and store new refresh token
    const newRefreshTokenHash = await bcrypt.hash(newRefreshToken, 10);
    user.refreshTokens.push({ token: newRefreshTokenHash, expiresAt });
    await user.save();
    
    // Generate new access token
    const accessToken = generateToken(user._id);
    
    // Set new cookies
    const accessOptions = {
      expires: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
      httpOnly: true,
      secure: true, // Always use HTTPS
      sameSite: 'strict',
      path: '/'
    };
    
    const refreshOptions = {
      expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      httpOnly: true,
      secure: true, // Always use HTTPS
      sameSite: 'strict',
      path: '/'
    };
    
    res.cookie('jwt', accessToken, accessOptions);
    res.cookie('refreshToken', newRefreshToken, refreshOptions);
    
    res.json({
      success: true
      // Don't expose access token in response
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error refreshing token'
    });
  }
};

module.exports = {
  protect,
  generateToken,
  generateRefreshToken,
  sendTokenResponse,
  authorize,
  requirePermission,
  refreshAccessToken
};
