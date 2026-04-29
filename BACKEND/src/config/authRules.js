// 🛡️ SIMPLE AUTHORIZATION RULES CONFIGURATION

// Route-based permissions
const AUTH_RULES = {
  // Public routes (no authentication required)
  PUBLIC: [
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/health',
    '/'
  ],
  
  // User routes (user or admin can access)
  USER: [
    '/profile',
    '/profile/update',
    '/profile/settings',
    '/posts/create',
    '/posts/my-posts',
    '/posts/update',
    '/dashboard',
    '/notifications'
  ],
  
  // Admin only routes
  ADMIN: [
    '/admin/dashboard',
    '/admin/users',
    '/admin/users/create',
    '/admin/users/:id',
    '/admin/users/:id/delete',
    '/admin/analytics',
    '/admin/settings',
    '/admin/system',
    '/users/delete',
    '/admin/reports',
    '/admin/logs'
  ]
};

// Role-based permissions matrix
const ROLE_PERMISSIONS = {
  user: [
    'read_own_data',
    'update_own_profile',
    'create_posts',
    'read_own_posts',
    'update_own_posts'
  ],
  
  admin: [
    'read_all_users',
    'delete_users',
    'manage_system',
    'read_analytics',
    'manage_settings',
    'read_logs',
    'manage_permissions',
    // Admin gets all user permissions too
    'read_own_data',
    'update_own_profile',
    'create_posts',
    'read_own_posts',
    'update_own_posts'
  ]
};

// Check if a role has permission for an action
const hasPermission = (role, action) => {
  return ROLE_PERMISSIONS[role]?.includes(action) || false;
};

// Get allowed roles for a route
const getAllowedRoles = (route) => {
  for (const [role, routes] of Object.entries(AUTH_RULES)) {
    if (routes.some(r => route.startsWith(r))) {
      switch (role) {
        case 'PUBLIC': return ['user', 'admin']; // No auth needed, but if authenticated, any role
        case 'USER': return ['user', 'admin'];
        case 'ADMIN': return ['admin'];
        default: return [];
      }
    }
  }
  return ['user', 'admin']; // Default: allow authenticated users
};

// Simple permission checker for minimal rule implementation
const checkMinimalPermission = (userRole, isOwnData = false) => {
  // 🔥 MINIMAL RULE: Admin can access everything
  if (userRole === 'admin') {
    return true;
  }
  
  // Users can only access their own data
  if (userRole === 'user' && isOwnData) {
    return true;
  }
  
  return false;
};

module.exports = {
  AUTH_RULES,
  ROLE_PERMISSIONS,
  hasPermission,
  getAllowedRoles,
  checkMinimalPermission
};
