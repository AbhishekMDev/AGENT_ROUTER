const jwt = require('jsonwebtoken');
const User = require('../models/User');

// 🔐 SIMPLE AUTHORIZATION SYSTEM

// 1. Basic authentication middleware
const simpleAuth = async (req, res, next) => {
  try {
    let token;
    
    // Check token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    // Check token in cookies
    if (!token && req.cookies && req.cookies.jwt) {
      token = req.cookies.jwt;
    }
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }
    
    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token. User not found.'
      });
    }
    
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid token.'
    });
  }
};

// 2. Simple role-based authorization
const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient permissions.'
      });
    }
    
    next();
  };
};

// 3. 🔥 MINIMAL RULE: Admin can access everything, Users only own data
const minimalAuth = (req, res, next) => {
  // If admin, allow everything
  if (req.user.role === 'admin') {
    return next();
  }
  
  // If user, only allow own data access
  // This should be combined with route-specific logic
  // Example: /users/:id should check if req.user.id === req.params.id
  return next();
};

// 4. Own data access checker
const allowOwnDataOnly = (req, res, next) => {
  // Admin can access all data
  if (req.user.role === 'admin') {
    return next();
  }
  
  // Users can only access their own data
  const requestedUserId = req.params.id || req.params.userId;
  
  if (requestedUserId && requestedUserId !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Access denied. You can only access your own data.'
    });
  }
  
  next();
};

// 5. Simple route permissions configuration
const ROUTE_PERMISSIONS = {
  // Public routes (no auth required)
  public: [
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password'
  ],
  
  // User routes (user or admin)
  user: [
    '/profile',
    '/profile/update',
    '/posts/create',
    '/posts/my-posts'
  ],
  
  // Admin only routes
  admin: [
    '/admin/dashboard',
    '/admin/users',
    '/users/delete',
    '/admin/system',
    '/admin/analytics'
  ]
};

// 6. Check route permission based on path
const checkRoutePermission = (req, res, next) => {
  const path = req.path;
  
  // Check if route is public
  if (ROUTE_PERMISSIONS.public.some(route => path.startsWith(route))) {
    return next();
  }
  
  // Check if route requires user role
  if (ROUTE_PERMISSIONS.user.some(route => path.startsWith(route))) {
    if (!req.user || (req.user.role !== 'user' && req.user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. User role required.'
      });
    }
    return next();
  }
  
  // Check if route requires admin role
  if (ROUTE_PERMISSIONS.admin.some(route => path.startsWith(route))) {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin role required.'
      });
    }
    return next();
  }
  
  // Default: allow access (or you could deny by default)
  next();
};

module.exports = {
  simpleAuth,
  authorizeRole,
  minimalAuth,
  allowOwnDataOnly,
  checkRoutePermission,
  ROUTE_PERMISSIONS
};
