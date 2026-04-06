// src/controllers/authController.js - FIXED VERSION
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const USERS_PATH = path.join(__dirname, '../data/users.json');
const RESET_TOKENS_PATH = path.join(__dirname, '../data/reset-tokens.json');
const ACTIVITY_LOG_PATH = path.join(__dirname, '../data/activity-log.json');

// ==================== HELPER FUNCTIONS ====================

// Load users from JSON file
const loadUsers = () => {
  try {
    if (fs.existsSync(USERS_PATH)) {
      const data = fs.readFileSync(USERS_PATH, 'utf8');
      const users = JSON.parse(data);
      console.log(`📁 Loaded ${users.length} users from JSON file`);
      return users;
    }
  } catch (error) {
    console.error('Error loading users:', error.message);
  }
  return [];
};

// Save users to JSON file
const saveUsers = (users) => {
  try {
    const dataDir = path.dirname(USERS_PATH);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(USERS_PATH, JSON.stringify(users, null, 2));
    console.log(`💾 Saved ${users.length} users to JSON file`);
    return true;
  } catch (error) {
    console.error('Error saving users:', error.message);
    return false;
  }
};

// Load reset tokens
const loadResetTokens = () => {
  try {
    if (fs.existsSync(RESET_TOKENS_PATH)) {
      const data = fs.readFileSync(RESET_TOKENS_PATH, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading reset tokens:', error.message);
  }
  return {};
};

// Save reset tokens
const saveResetTokens = (tokens) => {
  try {
    const dataDir = path.dirname(RESET_TOKENS_PATH);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    fs.writeFileSync(RESET_TOKENS_PATH, JSON.stringify(tokens, null, 2));
  } catch (error) {
    console.error('Error saving reset tokens:', error.message);
  }
};

// Log activity
const logActivity = (userId, action, details = {}) => {
  try {
    let logs = [];
    if (fs.existsSync(ACTIVITY_LOG_PATH)) {
      logs = JSON.parse(fs.readFileSync(ACTIVITY_LOG_PATH, 'utf8'));
    }
    
    logs.unshift({
      id: Date.now().toString(),
      userId,
      action,
      details,
      timestamp: new Date().toISOString(),
      ip: details.ip || 'unknown'
    });
    
    // Keep only last 1000 logs
    if (logs.length > 1000) {
      logs = logs.slice(0, 1000);
    }
    
    fs.writeFileSync(ACTIVITY_LOG_PATH, JSON.stringify(logs, null, 2));
  } catch (error) {
    console.error('Error logging activity:', error.message);
  }
};

// Find user by ID
const findUserById = (id) => {
  const users = loadUsers();
  const user = users.find(u => String(u.id) === String(id));
  return user;
};

// Find user by email
const findUserByEmail = (email) => {
  const users = loadUsers();
  return users.find(u => u.email === email);
};

// Find user by username or email
const findUserByUsernameOrEmail = (usernameOrEmail) => {
  const users = loadUsers();
  return users.find(u => u.username === usernameOrEmail || u.email === usernameOrEmail);
};

// Generate JWT Token
const generateToken = (user) => {
  const secret = process.env.JWT_SECRET;
  
  if (!secret) {
    console.error('❌ JWT_SECRET is missing from environment variables!');
    throw new Error('JWT_SECRET is not configured');
  }
  
  const payload = {
    id: String(user.id),
    email: user.email,
    username: user.username,
    role: user.role
  };
  
  const token = jwt.sign(payload, secret, { expiresIn: process.env.JWT_EXPIRE || '30d' });
  console.log(`✅ Token generated for user ${user.email}`);
  return token;
};

// Generate refresh token
const generateRefreshToken = (user) => {
  const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
  const payload = { id: String(user.id), type: 'refresh' };
  return jwt.sign(payload, secret, { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' });
};

// Create default admin user if no users exist
const createDefaultAdmin = async () => {
  const users = loadUsers();
  
  if (users.length === 0) {
    console.log('📝 No users found, creating default admin user...');
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);
    
    const adminUser = {
      id: 1,
      username: 'admin',
      email: 'admin@glades.com',
      name: 'Administrator',
      fullName: 'System Administrator',
      password: hashedPassword,
      role: 'admin',
      department: 'IT',
      plant: 'Both',
      phone: '09123456789',
      isActive: true,
      isLocked: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLogin: null
    };
    
    users.push(adminUser);
    saveUsers(users);
    console.log('✅ Default admin user created:');
    console.log('   Email: admin@glades.com');
    console.log('   Password: admin123');
    console.log('   Role: admin');
  }
};

// Call this when module loads
createDefaultAdmin().catch(err => {
  console.error('❌ Failed to create default admin:', err);
});

// ==================== CONTROLLER FUNCTIONS ====================

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const loginIdentifier = username || email;
    
    console.log('🔐 Login attempt for:', loginIdentifier);
    
    if (!loginIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide username/email and password',
        code: 'MISSING_CREDENTIALS'
      });
    }
    
    const user = findUserByUsernameOrEmail(loginIdentifier);
    
    if (!user) {
      console.log('❌ User not found:', loginIdentifier);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS'
      });
    }
    
    console.log('👤 User found:', user.email, 'Role:', user.role);
    
    // Check if user is active
    if (user.isActive === false) {
      console.log('❌ Account disabled:', user.email);
      return res.status(401).json({
        success: false,
        message: 'Account is disabled. Please contact administrator.',
        code: 'ACCOUNT_DISABLED'
      });
    }
    
    // Check if account is locked
    if (user.isLocked === true) {
      console.log('❌ Account locked:', user.email);
      return res.status(401).json({
        success: false,
        message: 'Account is locked. Please contact administrator.',
        code: 'ACCOUNT_LOCKED'
      });
    }
    
    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    
    if (!isPasswordValid) {
      console.log('❌ Invalid password for:', user.email);
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
        code: 'INVALID_CREDENTIALS'
      });
    }
    
    console.log('✅ Password valid for:', user.email);
    
    // Update last login
    const users = loadUsers();
    const userIndex = users.findIndex(u => String(u.id) === String(user.id));
    if (userIndex !== -1) {
      users[userIndex].lastLogin = new Date().toISOString();
      saveUsers(users);
    }
    
    // Log activity
    logActivity(user.id, 'LOGIN', { ip: req.ip });
    
    // Generate tokens
    const token = generateToken(user);
    const refreshToken = generateRefreshToken(user);
    
    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    
    console.log('✅ Login successful for:', user.email);
    
    res.json({
      success: true,
      token,
      refreshToken,
      user: userWithoutPassword
    });
  } catch (error) {
    console.error('❌ Error in login:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to login',
      code: 'SERVER_ERROR'
    });
  }
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const { username, email, password, name, fullName, role = 'user', department, plant, phone } = req.body;
    
    console.log('📝 Register attempt for:', email);
    
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide username, email and password',
        code: 'MISSING_FIELDS'
      });
    }
    
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
        code: 'WEAK_PASSWORD'
      });
    }
    
    const users = loadUsers();
    
    // Check if user exists
    if (users.find(u => u.email === email)) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered',
        code: 'EMAIL_EXISTS'
      });
    }
    
    if (users.find(u => u.username === username)) {
      return res.status(400).json({
        success: false,
        message: 'Username already taken',
        code: 'USERNAME_EXISTS'
      });
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // Generate new ID
    const newId = users.length > 0 ? Math.max(...users.map(u => parseInt(u.id) || 0)) + 1 : 1;
    
    // Create new user
    const newUser = {
      id: newId,
      username,
      email,
      name: name || username,
      fullName: fullName || name || username,
      password: hashedPassword,
      role: role || 'user',
      department: department || '',
      plant: plant || 'Both',
      phone: phone || '',
      isActive: true,
      isLocked: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLogin: null
    };
    
    users.push(newUser);
    saveUsers(users);
    
    // Log activity
    logActivity(newUser.id, 'REGISTER', { ip: req.ip });
    
    // Generate token
    const token = generateToken(newUser);
    const refreshToken = generateRefreshToken(newUser);
    
    // Return user without password
    const { password: _, ...userWithoutPassword } = newUser;
    
    console.log('✅ User registered successfully:', email);
    
    res.status(201).json({
      success: true,
      token,
      refreshToken,
      user: userWithoutPassword,
      message: 'Registration successful'
    });
  } catch (error) {
    console.error('❌ Error in register:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to register user',
      code: 'SERVER_ERROR'
    });
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Public
const logout = async (req, res) => {
  try {
    if (req.user) {
      logActivity(req.user.id, 'LOGOUT', { ip: req.ip });
    }
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('❌ Error in logout:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to logout'
    });
  }
};

// @desc    Refresh token
// @route   POST /api/auth/refresh-token
// @access  Public
const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: 'Refresh token required',
        code: 'MISSING_TOKEN'
      });
    }
    
    const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET;
    const decoded = jwt.verify(refreshToken, secret);
    
    if (decoded.type !== 'refresh') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token type',
        code: 'INVALID_TOKEN'
      });
    }
    
    const user = findUserById(decoded.id);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    const newToken = generateToken(user);
    
    res.json({
      success: true,
      token: newToken
    });
  } catch (error) {
    console.error('❌ Error in refreshToken:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid or expired refresh token',
      code: 'INVALID_TOKEN'
    });
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required',
        code: 'MISSING_EMAIL'
      });
    }
    
    const user = findUserByEmail(email);
    
    if (!user) {
      // Don't reveal that user doesn't exist for security
      return res.json({
        success: true,
        message: 'If your email is registered, you will receive a reset link'
      });
    }
    
    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokens = loadResetTokens();
    resetTokens[resetToken] = {
      userId: user.id,
      expiresAt: Date.now() + 3600000 // 1 hour
    };
    saveResetTokens(resetTokens);
    
    // Log activity
    logActivity(user.id, 'PASSWORD_RESET_REQUESTED', { ip: req.ip });
    
    console.log(`🔐 Password reset token generated for ${email}: ${resetToken}`);
    
    // In a real app, send email here
    res.json({
      success: true,
      message: 'If your email is registered, you will receive a reset link',
      // Only include token in development
      resetToken: process.env.NODE_ENV === 'development' ? resetToken : undefined
    });
  } catch (error) {
    console.error('❌ Error in forgotPassword:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to process request'
    });
  }
};

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Token and new password are required',
        code: 'MISSING_FIELDS'
      });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters',
        code: 'WEAK_PASSWORD'
      });
    }
    
    const resetTokens = loadResetTokens();
    const resetData = resetTokens[token];
    
    if (!resetData || resetData.expiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token',
        code: 'INVALID_TOKEN'
      });
    }
    
    const users = loadUsers();
    const userIndex = users.findIndex(u => String(u.id) === String(resetData.userId));
    
    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    // Hash new password
    const salt = await bcrypt.genSalt(10);
    users[userIndex].password = await bcrypt.hash(newPassword, salt);
    users[userIndex].updatedAt = new Date().toISOString();
    saveUsers(users);
    
    // Delete used token
    delete resetTokens[token];
    saveResetTokens(resetTokens);
    
    // Log activity
    logActivity(resetData.userId, 'PASSWORD_RESET', { ip: req.ip });
    
    res.json({
      success: true,
      message: 'Password reset successfully'
    });
  } catch (error) {
    console.error('❌ Error in resetPassword:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to reset password'
    });
  }
};

// @desc    Verify email
// @route   GET /api/auth/verify-email/:token
// @access  Public
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    
    // Implementation would depend on your verification system
    res.json({
      success: true,
      message: 'Email verified successfully'
    });
  } catch (error) {
    console.error('❌ Error in verifyEmail:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to verify email'
    });
  }
};

// @desc    Resend verification email
// @route   POST /api/auth/resend-verification
// @access  Public
const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }
    
    res.json({
      success: true,
      message: 'Verification email sent'
    });
  } catch (error) {
    console.error('❌ Error in resendVerification:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to send verification'
    });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = findUserById(req.user.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    const { password, ...userWithoutPassword } = user;
    
    res.json({
      success: true,
      data: userWithoutPassword
    });
  } catch (error) {
    console.error('❌ Error in getMe:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get user'
    });
  }
};

// @desc    Get user profile (alias for getMe)
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  return getMe(req, res);
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const users = loadUsers();
    const index = users.findIndex(u => String(u.id) === String(req.user.id));
    
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    // Update allowed fields
    const updateData = {
      name: req.body.name || users[index].name,
      fullName: req.body.fullName || users[index].fullName || users[index].name,
      phone: req.body.phone || users[index].phone,
      department: req.body.department || users[index].department,
      plant: req.body.plant || users[index].plant,
      updatedAt: new Date().toISOString()
    };
    
    users[index] = { ...users[index], ...updateData };
    saveUsers(users);
    
    // Log activity
    logActivity(req.user.id, 'PROFILE_UPDATED', { ip: req.ip });
    
    const { password, ...userWithoutPassword } = users[index];
    
    res.json({
      success: true,
      data: userWithoutPassword,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('❌ Error in updateProfile:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update profile'
    });
  }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current and new password',
        code: 'MISSING_FIELDS'
      });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters',
        code: 'WEAK_PASSWORD'
      });
    }
    
    const users = loadUsers();
    const index = users.findIndex(u => String(u.id) === String(req.user.id));
    
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    const isPasswordValid = await bcrypt.compare(currentPassword, users[index].password);
    
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
        code: 'INVALID_PASSWORD'
      });
    }
    
    const salt = await bcrypt.genSalt(10);
    users[index].password = await bcrypt.hash(newPassword, salt);
    users[index].updatedAt = new Date().toISOString();
    saveUsers(users);
    
    // Log activity
    logActivity(req.user.id, 'PASSWORD_CHANGED', { ip: req.ip });
    
    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('❌ Error in changePassword:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to change password'
    });
  }
};

// @desc    Get user permissions
// @route   GET /api/auth/permissions
// @access  Private
const getPermissions = async (req, res) => {
  const rolePermissions = {
    admin: ['*'],
    manager: ['view_dashboard', 'view_machines', 'view_attendance', 'view_reports', 'upload_excel', 'manage_stock'],
    supervisor: ['view_dashboard', 'view_machines', 'view_attendance', 'update_stock', 'report_issues'],
    user: ['view_dashboard', 'view_machines', 'view_attendance']
  };
  
  const permissions = rolePermissions[req.user?.role] || rolePermissions.user;
  
  res.json({
    success: true,
    data: {
      role: req.user?.role,
      permissions
    }
  });
};

// @desc    Get activity log
// @route   GET /api/auth/activity-log
// @access  Private
const getActivityLog = async (req, res) => {
  try {
    let logs = [];
    if (fs.existsSync(ACTIVITY_LOG_PATH)) {
      logs = JSON.parse(fs.readFileSync(ACTIVITY_LOG_PATH, 'utf8'));
    }
    
    // Filter for current user unless admin
    if (req.user.role !== 'admin') {
      logs = logs.filter(log => String(log.userId) === String(req.user.id));
    }
    
    const { page = 1, limit = 20 } = req.query;
    const start = (parseInt(page) - 1) * parseInt(limit);
    const paginated = logs.slice(start, start + parseInt(limit));
    
    res.json({
      success: true,
      data: paginated,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: logs.length,
        pages: Math.ceil(logs.length / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('❌ Error in getActivityLog:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get activity log'
    });
  }
};

// ==================== ADMIN FUNCTIONS ====================

// @desc    Get all users (Admin only)
// @route   GET /api/auth/users
// @access  Private/Admin
const getUsers = async (req, res) => {
  try {
    const users = loadUsers();
    const usersWithoutPassword = users.map(({ password, ...rest }) => rest);
    
    res.json({
      success: true,
      data: usersWithoutPassword
    });
  } catch (error) {
    console.error('❌ Error in getUsers:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get users'
    });
  }
};

// @desc    Get user by ID (Admin only)
// @route   GET /api/auth/users/:id
// @access  Private/Admin
const getUserById = async (req, res) => {
  try {
    const user = findUserById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    const { password, ...userWithoutPassword } = user;
    
    res.json({
      success: true,
      data: userWithoutPassword
    });
  } catch (error) {
    console.error('❌ Error in getUserById:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get user'
    });
  }
};

// @desc    Create new user (Admin only)
// @route   POST /api/auth/users
// @access  Private/Admin
const createUser = async (req, res) => {
  try {
    const { username, email, password, name, fullName, role, department, plant, phone } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, email and password are required',
        code: 'MISSING_FIELDS'
      });
    }
    
    const users = loadUsers();
    
    if (users.find(u => u.email === email)) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists',
        code: 'EMAIL_EXISTS'
      });
    }
    
    if (users.find(u => u.username === username)) {
      return res.status(400).json({
        success: false,
        message: 'Username already exists',
        code: 'USERNAME_EXISTS'
      });
    }
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    const newId = Math.max(...users.map(u => parseInt(u.id) || 0), 0) + 1;
    
    const newUser = {
      id: newId,
      username,
      email,
      name: name || username,
      fullName: fullName || name || username,
      password: hashedPassword,
      role: role || 'user',
      department: department || '',
      plant: plant || 'Both',
      phone: phone || '',
      isActive: true,
      isLocked: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLogin: null
    };
    
    users.push(newUser);
    saveUsers(users);
    
    // Log activity
    logActivity(req.user.id, 'USER_CREATED', { targetUser: newUser.id, ip: req.ip });
    
    const { password: _, ...userWithoutPassword } = newUser;
    
    res.status(201).json({
      success: true,
      data: userWithoutPassword,
      message: 'User created successfully'
    });
  } catch (error) {
    console.error('❌ Error in createUser:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create user'
    });
  }
};

// @desc    Update user (Admin only)
// @route   PUT /api/auth/users/:id
// @access  Private/Admin
const updateUser = async (req, res) => {
  try {
    const users = loadUsers();
    const index = users.findIndex(u => String(u.id) === String(req.params.id));
    
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    // Update allowed fields
    const updateData = {
      name: req.body.name || users[index].name,
      fullName: req.body.fullName || users[index].fullName,
      email: req.body.email || users[index].email,
      role: req.body.role || users[index].role,
      department: req.body.department || users[index].department,
      plant: req.body.plant || users[index].plant,
      phone: req.body.phone || users[index].phone,
      isActive: req.body.isActive !== undefined ? req.body.isActive : users[index].isActive,
      updatedAt: new Date().toISOString()
    };
    
    users[index] = { ...users[index], ...updateData };
    saveUsers(users);
    
    // Log activity
    logActivity(req.user.id, 'USER_UPDATED', { targetUser: users[index].id, ip: req.ip });
    
    const { password, ...userWithoutPassword } = users[index];
    
    res.json({
      success: true,
      data: userWithoutPassword,
      message: 'User updated successfully'
    });
  } catch (error) {
    console.error('❌ Error in updateUser:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update user'
    });
  }
};

// @desc    Delete user (Admin only)
// @route   DELETE /api/auth/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
  try {
    const users = loadUsers();
    const userToDelete = users.find(u => String(u.id) === String(req.params.id));
    
    if (!userToDelete) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    // Don't allow deleting yourself
    if (String(userToDelete.id) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
        code: 'CANNOT_DELETE_SELF'
      });
    }
    
    const filteredUsers = users.filter(u => String(u.id) !== String(req.params.id));
    saveUsers(filteredUsers);
    
    // Log activity
    logActivity(req.user.id, 'USER_DELETED', { targetUser: userToDelete.id, ip: req.ip });
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error in deleteUser:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete user'
    });
  }
};

// @desc    Toggle user active status (Admin only)
// @route   PATCH /api/auth/users/:id/toggle
// @access  Private/Admin
const toggleUserActive = async (req, res) => {
  try {
    const users = loadUsers();
    const index = users.findIndex(u => String(u.id) === String(req.params.id));
    
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    users[index].isActive = !users[index].isActive;
    users[index].updatedAt = new Date().toISOString();
    saveUsers(users);
    
    // Log activity
    logActivity(req.user.id, `USER_${users[index].isActive ? 'ACTIVATED' : 'DEACTIVATED'}`, { targetUser: users[index].id, ip: req.ip });
    
    const { password, ...userWithoutPassword } = users[index];
    
    res.json({
      success: true,
      data: userWithoutPassword,
      message: `User ${userWithoutPassword.isActive ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('❌ Error in toggleUserActive:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to toggle user status'
    });
  }
};

// @desc    Update user role (Admin only)
// @route   PATCH /api/auth/users/:id/role
// @access  Private/Admin
const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const validRoles = ['user', 'supervisor', 'manager', 'admin'];
    
    if (!role || !validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Must be one of: ${validRoles.join(', ')}`,
        code: 'INVALID_ROLE'
      });
    }
    
    const users = loadUsers();
    const index = users.findIndex(u => String(u.id) === String(req.params.id));
    
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    users[index].role = role;
    users[index].updatedAt = new Date().toISOString();
    saveUsers(users);
    
    // Log activity
    logActivity(req.user.id, 'USER_ROLE_UPDATED', { targetUser: users[index].id, newRole: role, ip: req.ip });
    
    const { password, ...userWithoutPassword } = users[index];
    
    res.json({
      success: true,
      data: userWithoutPassword,
      message: `User role updated to ${role}`
    });
  } catch (error) {
    console.error('❌ Error in updateUserRole:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update user role'
    });
  }
};

// @desc    Admin reset user password
// @route   POST /api/auth/users/:id/reset-password
// @access  Private/Admin
const adminResetPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    const defaultPassword = newPassword || 'password123';
    
    const users = loadUsers();
    const index = users.findIndex(u => String(u.id) === String(req.params.id));
    
    if (index === -1) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    const salt = await bcrypt.genSalt(10);
    users[index].password = await bcrypt.hash(defaultPassword, salt);
    users[index].updatedAt = new Date().toISOString();
    saveUsers(users);
    
    // Log activity
    logActivity(req.user.id, 'USER_PASSWORD_RESET', { targetUser: users[index].id, ip: req.ip });
    
    res.json({
      success: true,
      message: `Password reset successfully. New password: ${defaultPassword}`
    });
  } catch (error) {
    console.error('❌ Error in adminResetPassword:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to reset password'
    });
  }
};

// @desc    Get user statistics (Admin only)
// @route   GET /api/auth/stats
// @access  Private/Admin
const getUserStats = async (req, res) => {
  try {
    const users = loadUsers();
    
    const stats = {
      total: users.length,
      byRole: {
        admin: users.filter(u => u.role === 'admin').length,
        manager: users.filter(u => u.role === 'manager').length,
        supervisor: users.filter(u => u.role === 'supervisor').length,
        user: users.filter(u => u.role === 'user').length
      },
      active: users.filter(u => u.isActive === true).length,
      inactive: users.filter(u => u.isActive === false).length,
      byPlant: {
        P1: users.filter(u => u.plant === 'P1' || u.plant === 'Plant 1').length,
        P2: users.filter(u => u.plant === 'P2' || u.plant === 'Plant 2').length,
        Both: users.filter(u => u.plant === 'Both').length
      },
      recentRegistrations: users
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5)
        .map(u => ({ id: u.id, email: u.email, role: u.role, createdAt: u.createdAt }))
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('❌ Error in getUserStats:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get user stats'
    });
  }
};

// @desc    Export users (Admin only)
// @route   POST /api/auth/export
// @access  Private/Admin
const exportUsers = async (req, res) => {
  try {
    const users = loadUsers();
    const exportData = users.map(({ password, ...rest }) => rest);
    
    res.json({
      success: true,
      data: exportData,
      count: exportData.length,
      exportedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('❌ Error in exportUsers:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to export users'
    });
  }
};

// @desc    Get team members (for managers)
// @route   GET /api/auth/team
// @access  Private/Manager
const getTeamMembers = async (req, res) => {
  try {
    const users = loadUsers();
    // For manager, get users with same plant or department
    const team = users.filter(u => 
      u.plant === req.user.plant || 
      u.department === req.user.department ||
      u.role === 'user' || u.role === 'supervisor'
    ).map(({ password, ...rest }) => rest);
    
    res.json({
      success: true,
      data: team
    });
  } catch (error) {
    console.error('❌ Error in getTeamMembers:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get team members'
    });
  }
};

// @desc    Get team member by ID (for managers)
// @route   GET /api/auth/team/:id
// @access  Private/Manager
const getTeamMemberById = async (req, res) => {
  try {
    const user = findUserById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }
    
    const { password, ...userWithoutPassword } = user;
    
    res.json({
      success: true,
      data: userWithoutPassword
    });
  } catch (error) {
    console.error('❌ Error in getTeamMemberById:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get team member'
    });
  }
};

module.exports = {
  login,
  register,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
  getProfile,
  getMe,
  updateProfile,
  changePassword,
  getPermissions,
  getActivityLog,
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  toggleUserActive,
  updateUserRole,
  adminResetPassword,
  getUserStats,
  exportUsers,
  getTeamMembers,
  getTeamMemberById
};