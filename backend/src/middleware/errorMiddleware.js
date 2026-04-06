// src/middleware/errorMiddleware.js - FIXED VERSION
const errorHandler = (err, req, res, next) => {
  // Log error with details
  console.error('='.repeat(60));
  console.error('❌ ERROR OCCURRED:');
  console.error(`   Time: ${new Date().toISOString()}`);
  console.error(`   URL: ${req.method} ${req.originalUrl}`);
  console.error(`   IP: ${req.ip}`);
  console.error(`   User: ${req.user?.email || 'unauthenticated'}`);
  console.error(`   Error Name: ${err.name}`);
  console.error(`   Error Message: ${err.message}`);
  console.error(`   Error Stack: ${err.stack}`);
  console.error('='.repeat(60));

  // Default error response
  let statusCode = err.statusCode || 500;
  let response = {
    success: false,
    message: err.message || 'Internal Server Error',
    code: err.code || 'SERVER_ERROR'
  };

  // ==================== SEQUELIZE ERRORS ====================
  
  // Validation error (e.g., required fields missing, invalid data types)
  if (err.name === 'SequelizeValidationError') {
    statusCode = 400;
    response = {
      success: false,
      message: 'Validation Error',
      code: 'VALIDATION_ERROR',
      errors: err.errors.map(e => ({
        field: e.path,
        message: e.message,
        type: e.type,
        value: e.value
      }))
    };
  }

  // Unique constraint error (duplicate entry)
  if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409;
    const fields = err.errors.map(e => e.path).join(', ');
    response = {
      success: false,
      message: `Duplicate entry: ${fields} already exists`,
      code: 'DUPLICATE_ENTRY',
      fields: err.errors.map(e => ({
        field: e.path,
        value: e.value,
        message: `${e.path} must be unique`
      }))
    };
  }

  // Foreign key constraint error
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 409;
    response = {
      success: false,
      message: 'Cannot delete or update because it is referenced by other records',
      code: 'FOREIGN_KEY_CONSTRAINT',
      table: err.table,
      detail: err.detail
    };
  }

  // Database connection error
  if (err.name === 'SequelizeConnectionError') {
    statusCode = 503;
    response = {
      success: false,
      message: 'Database connection error. Please try again later.',
      code: 'DATABASE_CONNECTION_ERROR'
    };
  }

  // Database timeout error
  if (err.name === 'SequelizeConnectionTimedOutError') {
    statusCode = 503;
    response = {
      success: false,
      message: 'Database connection timeout. Please try again later.',
      code: 'DATABASE_TIMEOUT'
    };
  }

  // ==================== JWT ERRORS ====================
  
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    response = {
      success: false,
      message: 'Invalid token. Please login again.',
      code: 'INVALID_TOKEN'
    };
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    response = {
      success: false,
      message: 'Token expired. Please login again.',
      code: 'TOKEN_EXPIRED'
    };
  }

  if (err.name === 'NotBeforeError') {
    statusCode = 401;
    response = {
      success: false,
      message: 'Token not active yet.',
      code: 'TOKEN_NOT_ACTIVE'
    };
  }

  // ==================== MULTER ERRORS (File Upload) ====================
  
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 400;
    response = {
      success: false,
      message: 'File too large. Maximum size is 50MB.',
      code: 'FILE_TOO_LARGE',
      maxSize: '50MB'
    };
  }

  if (err.code === 'LIMIT_FILE_COUNT') {
    statusCode = 400;
    response = {
      success: false,
      message: 'Too many files. Only one file allowed.',
      code: 'TOO_MANY_FILES'
    };
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    statusCode = 400;
    response = {
      success: false,
      message: 'Unexpected field name. Please use "file" as the field name.',
      code: 'INVALID_FIELD_NAME'
    };
  }

  // ==================== VALIDATION ERRORS ====================
  
  if (err.name === 'ValidationError') {
    statusCode = 400;
    response = {
      success: false,
      message: 'Validation Error',
      code: 'VALIDATION_ERROR',
      errors: Object.values(err.errors).map(e => ({
        field: e.path,
        message: e.message
      }))
    };
  }

  if (err.name === 'CastError') {
    statusCode = 400;
    response = {
      success: false,
      message: `Invalid value for ${err.path}: ${err.value}`,
      code: 'INVALID_VALUE'
    };
  }

  // ==================== AUTHENTICATION ERRORS ====================
  
  if (err.message === 'Not authorized, no token provided') {
    statusCode = 401;
    response = {
      success: false,
      message: 'Not authorized. Please login first.',
      code: 'NO_TOKEN'
    };
  }

  if (err.message === 'Not authorized, token failed') {
    statusCode = 401;
    response = {
      success: false,
      message: 'Invalid or expired token. Please login again.',
      code: 'INVALID_TOKEN'
    };
  }

  // ==================== NOT FOUND ERRORS ====================
  
  if (err.message === 'User not found') {
    statusCode = 404;
    response = {
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    };
  }

  if (err.message === 'Resource not found') {
    statusCode = 404;
    response = {
      success: false,
      message: 'Resource not found',
      code: 'RESOURCE_NOT_FOUND'
    };
  }

  // ==================== FORBIDDEN ERRORS ====================
  
  if (err.message === 'Not authorized as admin') {
    statusCode = 403;
    response = {
      success: false,
      message: 'Admin access required',
      code: 'ADMIN_REQUIRED'
    };
  }

  if (err.message && err.message.includes('is not authorized')) {
    statusCode = 403;
    response = {
      success: false,
      message: err.message,
      code: 'FORBIDDEN'
    };
  }

  // ==================== RATE LIMIT ERRORS ====================
  
  if (err.message === 'Too many requests from this IP, please try again later.') {
    statusCode = 429;
    response = {
      success: false,
      message: 'Too many requests. Please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfter: 15 * 60 // 15 minutes in seconds
    };
  }

  // ==================== FILE SYSTEM ERRORS ====================
  
  if (err.code === 'ENOENT') {
    statusCode = 404;
    response = {
      success: false,
      message: 'File or directory not found',
      code: 'FILE_NOT_FOUND'
    };
  }

  if (err.code === 'EACCES') {
    statusCode = 403;
    response = {
      success: false,
      message: 'Permission denied',
      code: 'PERMISSION_DENIED'
    };
  }

  // ==================== DEVELOPMENT ONLY DETAILS ====================
  
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
    response.details = err.details || null;
  }

  // ==================== SEND RESPONSE ====================
  
  res.status(statusCode).json(response);
};

// 404 Not Found handler (for routes that don't exist)
const notFound = (req, res, next) => {
  const error = new Error(`Route ${req.method} ${req.originalUrl} not found`);
  error.statusCode = 404;
  error.code = 'ROUTE_NOT_FOUND';
  next(error);
};

// Async handler wrapper to avoid try-catch in controllers
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Custom error class for API errors
class ApiError extends Error {
  constructor(message, statusCode, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || this.getDefaultCode(statusCode);
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  getDefaultCode(statusCode) {
    const codes = {
      400: 'BAD_REQUEST',
      401: 'UNAUTHORIZED',
      403: 'FORBIDDEN',
      404: 'NOT_FOUND',
      409: 'CONFLICT',
      422: 'UNPROCESSABLE_ENTITY',
      429: 'TOO_MANY_REQUESTS',
      500: 'INTERNAL_SERVER_ERROR',
      503: 'SERVICE_UNAVAILABLE'
    };
    return codes[statusCode] || 'UNKNOWN_ERROR';
  }

  static badRequest(message, code = 'BAD_REQUEST') {
    return new ApiError(message, 400, code);
  }

  static unauthorized(message = 'Unauthorized', code = 'UNAUTHORIZED') {
    return new ApiError(message, 401, code);
  }

  static forbidden(message = 'Forbidden', code = 'FORBIDDEN') {
    return new ApiError(message, 403, code);
  }

  static notFound(message = 'Not found', code = 'NOT_FOUND') {
    return new ApiError(message, 404, code);
  }

  static conflict(message = 'Conflict', code = 'CONFLICT') {
    return new ApiError(message, 409, code);
  }

  static validation(message = 'Validation error', code = 'VALIDATION_ERROR') {
    return new ApiError(message, 422, code);
  }

  static tooManyRequests(message = 'Too many requests', code = 'TOO_MANY_REQUESTS') {
    return new ApiError(message, 429, code);
  }

  static internal(message = 'Internal server error', code = 'INTERNAL_SERVER_ERROR') {
    return new ApiError(message, 500, code);
  }
}

module.exports = {
  errorHandler,
  notFound,
  asyncHandler,
  ApiError
};