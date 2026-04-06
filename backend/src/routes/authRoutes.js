// src/routes/authRoutes.js - FIXED VERSION
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { protect, authorize, optionalAuth } = require('../middleware/authMiddleware');

// ==================== VALIDATION RULES ====================

// Login validation
const validateLogin = [
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email'),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

// Register validation
const validateRegister = [
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('username')
    .notEmpty().withMessage('Username is required')
    .isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('fullName')
    .optional()
    .isLength({ min: 2 }).withMessage('Full name must be at least 2 characters'),
  body('role')
    .optional()
    .isIn(['user', 'supervisor', 'manager', 'admin']).withMessage('Invalid role')
];

// Update profile validation
const validateUpdateProfile = [
  body('fullName')
    .optional()
    .isLength({ min: 2 }).withMessage('Full name must be at least 2 characters'),
  body('phone')
    .optional()
    .isMobilePhone().withMessage('Please provide a valid phone number'),
  body('department')
    .optional()
    .isString().withMessage('Department must be a string'),
  body('position')
    .optional()
    .isString().withMessage('Position must be a string')
];

// Change password validation
const validateChangePassword = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your new password')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Passwords do not match')
];

// Update user by admin validation
const validateUpdateUser = [
  body('email')
    .optional()
    .isEmail().withMessage('Please provide a valid email'),
  body('role')
    .optional()
    .isIn(['user', 'supervisor', 'manager', 'admin']).withMessage('Invalid role'),
  body('fullName')
    .optional()
    .isLength({ min: 2 }).withMessage('Full name must be at least 2 characters')
];

// ==================== PUBLIC ROUTES ====================

/**
 * POST /api/auth/login
 * Login user
 * Public
 */
router.post('/login', validateLogin, authController.login);

/**
 * POST /api/auth/register
 * Register new user
 * Public (consider making it admin only in production)
 */
router.post('/register', validateRegister, authController.register);

/**
 * POST /api/auth/logout
 * Logout user
 * Public
 */
router.post('/logout', authController.logout);

/**
 * POST /api/auth/refresh-token
 * Refresh access token
 * Public
 */
router.post('/refresh-token', authController.refreshToken);

/**
 * POST /api/auth/forgot-password
 * Request password reset
 * Public
 */
router.post('/forgot-password', [
  body('email').isEmail().withMessage('Please provide a valid email')
], authController.forgotPassword);

/**
 * POST /api/auth/reset-password
 * Reset password with token
 * Public
 */
router.post('/reset-password', [
  body('token').notEmpty().withMessage('Reset token is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('confirmPassword').custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Passwords do not match')
], authController.resetPassword);

/**
 * GET /api/auth/verify-email/:token
 * Verify email address
 * Public
 */
router.get('/verify-email/:token', authController.verifyEmail);

/**
 * POST /api/auth/resend-verification
 * Resend verification email
 * Public
 */
router.post('/resend-verification', [
  body('email').isEmail().withMessage('Please provide a valid email')
], authController.resendVerification);

// ==================== PROTECTED ROUTES (Authenticated users) ====================

/**
 * GET /api/auth/me
 * Get current user info
 * Protected
 */
router.get('/me', protect, authController.getMe);

/**
 * GET /api/auth/profile
 * Get user profile
 * Protected
 */
router.get('/profile', protect, authController.getProfile);

/**
 * PUT /api/auth/profile
 * Update user profile
 * Protected
 */
router.put('/profile', validateUpdateProfile, protect, authController.updateProfile);

/**
 * PUT /api/auth/change-password
 * Change user password
 * Protected
 */
router.put('/change-password', validateChangePassword, protect, authController.changePassword);

/**
 * GET /api/auth/check
 * Check if user is authenticated
 * Protected
 */
router.get('/check', protect, (req, res) => {
  res.json({
    success: true,
    authenticated: true,
    user: req.user
  });
});

/**
 * GET /api/auth/permissions
 * Get user permissions
 * Protected
 */
router.get('/permissions', protect, authController.getPermissions);

/**
 * GET /api/auth/activity-log
 * Get user activity log
 * Protected
 */
router.get('/activity-log', protect, authController.getActivityLog);

// ==================== ADMIN ONLY ROUTES ====================

/**
 * GET /api/auth/users
 * Get all users
 * Admin only
 */
router.get('/users', protect, authorize('admin'), authController.getUsers);

/**
 * GET /api/auth/users/:id
 * Get user by ID
 * Admin only
 */
router.get('/users/:id', protect, authorize('admin'), authController.getUserById);

/**
 * POST /api/auth/users
 * Create new user (admin)
 * Admin only
 */
router.post('/users', protect, authorize('admin'), validateRegister, authController.createUser);

/**
 * PUT /api/auth/users/:id
 * Update user by ID
 * Admin only
 */
router.put('/users/:id', protect, authorize('admin'), validateUpdateUser, authController.updateUser);

/**
 * DELETE /api/auth/users/:id
 * Delete user by ID
 * Admin only
 */
router.delete('/users/:id', protect, authorize('admin'), authController.deleteUser);

/**
 * PATCH /api/auth/users/:id/toggle
 * Toggle user active status
 * Admin only
 */
router.patch('/users/:id/toggle', protect, authorize('admin'), authController.toggleUserActive);

/**
 * PATCH /api/auth/users/:id/role
 * Update user role
 * Admin only
 */
router.patch('/users/:id/role', protect, authorize('admin'), [
  body('role').isIn(['user', 'supervisor', 'manager', 'admin']).withMessage('Invalid role')
], authController.updateUserRole);

/**
 * POST /api/auth/users/:id/reset-password
 * Reset user password (admin)
 * Admin only
 */
router.post('/users/:id/reset-password', protect, authorize('admin'), authController.adminResetPassword);

/**
 * GET /api/auth/stats
 * Get user statistics
 * Admin only
 */
router.get('/stats', protect, authorize('admin'), authController.getUserStats);

/**
 * POST /api/auth/export
 * Export users data
 * Admin only
 */
router.post('/export', protect, authorize('admin'), authController.exportUsers);

// ==================== MANAGER ROUTES ====================

/**
 * GET /api/auth/team
 * Get team members (for managers)
 * Manager+ only
 */
router.get('/team', protect, authorize('manager', 'admin'), authController.getTeamMembers);

/**
 * GET /api/auth/team/:id
 * Get team member by ID
 * Manager+ only
 */
router.get('/team/:id', protect, authorize('manager', 'admin'), authController.getTeamMemberById);

// ==================== OPTIONAL AUTH ROUTES ====================

/**
 * GET /api/auth/session-info
 * Get session info (doesn't require auth)
 */
router.get('/session-info', optionalAuth, (req, res) => {
  res.json({
    success: true,
    authenticated: !!req.user,
    user: req.user || null,
    timestamp: new Date().toISOString()
  });
});

// ==================== DEBUG ROUTES (Development only) ====================
if (process.env.NODE_ENV === 'development') {
  /**
   * GET /api/auth/debug/routes
   * List all auth routes (dev only)
   */
  router.get('/debug/routes', (req, res) => {
    const routes = [];
    
    function extractRoutes(layer, prefix = '') {
      if (layer.route) {
        const methods = Object.keys(layer.route.methods).join(', ').toUpperCase();
        const path = prefix + layer.route.path;
        routes.push({ method: methods, path });
      } else if (layer.name === 'router' && layer.handle.stack) {
        const routerPath = layer.regexp.source
          .replace('\\/?(?=\\/|$)', '')
          .replace(/\\\//g, '/')
          .replace(/\^/, '')
          .replace(/\?.*$/, '');
        layer.handle.stack.forEach(stack => {
          extractRoutes(stack, routerPath);
        });
      }
    }
    
    router.stack.forEach(layer => extractRoutes(layer, '/api/auth'));
    
    res.json({
      success: true,
      routes: routes.sort((a, b) => a.path.localeCompare(b.path))
    });
  });
}

// ==================== 404 HANDLER ====================
router.use('*', (req, res) => {
  console.log(`❌ Auth route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Auth route not found: ${req.method} ${req.originalUrl}`,
    code: 'ROUTE_NOT_FOUND'
  });
});

module.exports = router;