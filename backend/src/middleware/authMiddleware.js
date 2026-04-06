// src/middleware/authMiddleware.js - FIXED VERSION
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const usersFilePath = path.join(__dirname, '../data/users.json');

// Load users from JSON file
const loadUsers = () => {
  try {
    if (fs.existsSync(usersFilePath)) {
      const data = fs.readFileSync(usersFilePath, 'utf8');
      const users = JSON.parse(data);
      console.log(`📁 Loaded ${users.length} users from JSON file`);
      return users;
    } else {
      console.log('📁 No users file found, creating empty array');
      return [];
    }
  } catch (error) {
    console.error('Error loading users:', error.message);
    return [];
  }
};

// Save users to JSON file
const saveUsers = (users) => {
  try {
    const dataDir = path.dirname(usersFilePath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
    console.log(`💾 Saved ${users.length} users to JSON file`);
    return true;
  } catch (error) {
    console.error('Error saving users:', error.message);
    return false;
  }
};

// Find user by ID - Convert both to string for comparison
const findUserById = (id) => {
  const users = loadUsers();
  const user = users.find(u => String(u.id) === String(id));
  if (user) {
    console.log(`🔍 Found user by ID: ${user.email}`);
  } else {
    console.log(`⚠️ User not found with ID: ${id}`);
  }
  return user;
};

// Find user by email
const findUserByEmail = (email) => {
  const users = loadUsers();
  const user = users.find(u => u.email === email);
  if (user) {
    console.log(`🔍 Found user by email: ${email}`);
  } else {
    console.log(`⚠️ User not found with email: ${email}`);
  }
  return user;
};

// Find user by username
const findUserByUsername = (username) => {
  const users = loadUsers();
  const user = users.find(u => u.username === username);
  if (user) {
    console.log(`🔍 Found user by username: ${username}`);
  } else {
    console.log(`⚠️ User not found with username: ${username}`);
  }
  return user;
};

// Get JWT secret with fallback
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === 'production') {
    console.error('❌ JWT_SECRET is not set in production environment!');
  }
  return secret || 'development-secret-key-do-not-use-in-production';
};

// Generate token with expiration
const generateToken = (userId, expiresIn = '30d') => {
  const secret = getJwtSecret();
  const token = jwt.sign({ id: userId }, secret, { expiresIn });
  console.log(`🔑 Generated token for user ${userId}, expires in ${expiresIn}`);
  return token;
};

// Verify token with better error handling
const verifyToken = (token) => {
  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret);
    return { valid: true, decoded };
  } catch (error) {
    console.error('Token verification failed:', error.message);
    return { valid: false, error: error.message, errorName: error.name };
  }
};

// Main protect middleware with better error handling
const protect = async (req, res, next) => {
  let token;
  
  console.log('='.repeat(40));
  console.log('🔐 Auth middleware - Checking authorization');
  console.log(`📡 Request: ${req.method} ${req.originalUrl}`);
  
  // Check if authorization header exists
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      console.log(`🔑 Token received: ${token.substring(0, 20)}...${token.substring(token.length - 10)}`);
      
      // Verify token
      const secret = getJwtSecret();
      const decoded = jwt.verify(token, secret);
      console.log('✅ Token verified successfully');
      console.log(`📋 Decoded token: id=${decoded.id}, exp=${new Date(decoded.exp * 1000).toISOString()}`);
      
      // Check if token is expired
      if (decoded.exp && decoded.exp * 1000 < Date.now()) {
        console.log('❌ Token expired');
        return res.status(401).json({ 
          success: false, 
          message: 'Token expired. Please login again.',
          code: 'TOKEN_EXPIRED'
        });
      }
      
      // Find user by ID
      const user = findUserById(decoded.id);
      
      if (!user) {
        console.log('❌ User not found for ID:', decoded.id);
        return res.status(401).json({ 
          success: false, 
          message: 'User not found. Please login again.',
          code: 'USER_NOT_FOUND'
        });
      }
      
      console.log(`✅ User found: ${user.email} (${user.role})`);
      
      // Check if user is active
      if (user.isActive === false) {
        console.log('❌ Account is disabled for user:', user.email);
        return res.status(401).json({ 
          success: false, 
          message: 'Account is disabled. Please contact administrator.',
          code: 'ACCOUNT_DISABLED'
        });
      }
      
      // Check if user is locked
      if (user.isLocked === true) {
        console.log('❌ Account is locked for user:', user.email);
        return res.status(401).json({ 
          success: false, 
          message: 'Account is locked due to multiple failed attempts. Please contact administrator.',
          code: 'ACCOUNT_LOCKED'
        });
      }
      
      // Remove password from user object
      const { password, ...userWithoutPassword } = user;
      req.user = userWithoutPassword;
      
      console.log(`✅ Authentication successful for: ${user.email} (${user.role})`);
      console.log('='.repeat(40));
      next();
    } catch (error) {
      console.error('❌ Auth error:', error.message);
      console.error('Error stack:', error.stack);
      
      // Handle specific JWT errors
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid token. Please login again.',
          code: 'INVALID_TOKEN'
        });
      }
      
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          success: false, 
          message: 'Token expired. Please login again.',
          code: 'TOKEN_EXPIRED'
        });
      }
      
      if (error.name === 'NotBeforeError') {
        return res.status(401).json({ 
          success: false, 
          message: 'Token not active yet.',
          code: 'TOKEN_NOT_ACTIVE'
        });
      }
      
      res.status(401).json({ 
        success: false, 
        message: 'Not authorized, token failed',
        code: 'AUTH_FAILED',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  } else {
    console.log('❌ No token provided in request');
    console.log('📋 Authorization header:', req.headers.authorization);
    res.status(401).json({ 
      success: false, 
      message: 'Not authorized, no token provided',
      code: 'NO_TOKEN'
    });
  }
};

// Optional auth - doesn't require token but will set user if present
const optionalAuth = async (req, res, next) => {
  let token;
  
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const secret = getJwtSecret();
      const decoded = jwt.verify(token, secret);
      const user = findUserById(decoded.id);
      
      if (user && user.isActive !== false) {
        const { password, ...userWithoutPassword } = user;
        req.user = userWithoutPassword;
        console.log(`✅ Optional auth: User ${user.email} authenticated`);
      }
    } catch (error) {
      // Don't fail if token is invalid for optional auth
      console.log('⚠️ Optional auth: Invalid token provided');
    }
  }
  
  next();
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      console.log('❌ No user in request');
      return res.status(401).json({ 
        success: false, 
        message: 'Not authorized - Please login first',
        code: 'NO_USER'
      });
    }
    
    console.log(`🔐 Checking role authorization. User role: ${req.user.role}, Allowed roles: [${roles.join(', ')}]`);
    
    if (!roles.includes(req.user.role)) {
      console.log(`❌ Role ${req.user.role} not authorized for this route`);
      return res.status(403).json({ 
        success: false, 
        message: `Role ${req.user.role} is not authorized to access this route`,
        code: 'FORBIDDEN',
        requiredRoles: roles,
        userRole: req.user.role
      });
    }
    
    console.log(`✅ Role ${req.user.role} authorized`);
    next();
  };
};

// Admin middleware (alias for authorize('admin'))
const admin = (req, res, next) => {
  if (!req.user) {
    console.log('❌ No user in request for admin check');
    return res.status(401).json({ 
      success: false, 
      message: 'Not authorized - Please login first',
      code: 'NO_USER'
    });
  }
  
  console.log(`🔐 Checking admin authorization. User role: ${req.user.role}`);
  
  if (req.user && req.user.role === 'admin') {
    console.log('✅ Admin authorized');
    next();
  } else {
    console.log('❌ User is not admin');
    res.status(403).json({ 
      success: false, 
      message: 'Admin access required',
      code: 'ADMIN_REQUIRED'
    });
  }
};

// Check if user has permission for specific resource
const checkPermission = (resource, action) => {
  return (req, res, next) => {
    const userRole = req.user?.role;
    
    // Permission matrix
    const permissions = {
      admin: ['*'],
      manager: [
        'view_dashboard', 'view_machines', 'view_attendance', 'view_reports',
        'upload_excel', 'manage_stock', 'manage_suppliers', 'view_analytics',
        'export_data', 'manage_users_readonly'
      ],
      supervisor: [
        'view_dashboard', 'view_machines', 'view_attendance',
        'update_stock', 'report_issues', 'view_reports'
      ],
      user: [
        'view_dashboard', 'view_machines', 'view_attendance'
      ]
    };
    
    const userPermissions = permissions[userRole] || permissions.user;
    const requiredPermission = `${action}_${resource}`;
    
    if (userPermissions.includes('*') || userPermissions.includes(requiredPermission)) {
      console.log(`✅ Permission granted: ${requiredPermission} for ${userRole}`);
      next();
    } else {
      console.log(`❌ Permission denied: ${requiredPermission} for ${userRole}`);
      res.status(403).json({
        success: false,
        message: `You don't have permission to ${action} ${resource}`,
        code: 'INSUFFICIENT_PERMISSIONS',
        required: requiredPermission,
        userRole: userRole
      });
    }
  };
};

// Rate limiting for failed attempts (simple in-memory store)
const failedAttempts = new Map();

const checkAccountLockout = (username) => {
  const attempts = failedAttempts.get(username) || { count: 0, lastAttempt: Date.now() };
  
  // Reset after 15 minutes
  if (Date.now() - attempts.lastAttempt > 15 * 60 * 1000) {
    failedAttempts.delete(username);
    return { locked: false };
  }
  
  // Lock after 5 failed attempts
  if (attempts.count >= 5) {
    return { locked: true, remainingTime: 15 * 60 * 1000 - (Date.now() - attempts.lastAttempt) };
  }
  
  return { locked: false };
};

const recordFailedAttempt = (username) => {
  const attempts = failedAttempts.get(username) || { count: 0, lastAttempt: Date.now() };
  attempts.count++;
  attempts.lastAttempt = Date.now();
  failedAttempts.set(username, attempts);
  console.log(`⚠️ Failed login attempt ${attempts.count}/5 for ${username}`);
};

const resetFailedAttempts = (username) => {
  failedAttempts.delete(username);
  console.log(`✅ Reset failed attempts for ${username}`);
};

module.exports = { 
  protect,
  optionalAuth,
  authorize,
  admin,
  checkPermission,
  findUserByEmail,
  findUserByUsername,
  findUserById,
  loadUsers,
  saveUsers,
  generateToken,
  verifyToken,
  checkAccountLockout,
  recordFailedAttempt,
  resetFailedAttempts
};