// src/routes/excelRoutes.js - FIXED VERSION
const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const { protect, authorize } = require('../middleware/authMiddleware');
const { 
  uploadExcel, 
  getLatestData, 
  refreshData,
  getExcelTemplate,
  getUploadHistory,
  deleteUploadedFile
} = require('../controllers/excelController');

// ==================== MIDDLEWARE VALIDATION ====================

// Check if upload middleware is properly configured
const checkUploadMiddleware = (req, res, next) => {
  if (!upload || typeof upload.single !== 'function') {
    console.error('❌ Upload middleware not properly configured!');
    return res.status(500).json({
      success: false,
      message: 'Server configuration error: Upload middleware not available',
      error: 'UPLOAD_MIDDLEWARE_MISSING'
    });
  }
  console.log('✅ Upload middleware is properly configured');
  next();
};

// Error handler for multer upload errors
const handleUploadError = (err, req, res, next) => {
  if (err) {
    console.error('📁 Upload error:', err.message);
    console.error('📁 Error details:', err);
    
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum size is 50MB.',
        error: 'FILE_TOO_LARGE',
        maxSize: '50MB'
      });
    }
    
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Only one file allowed.',
        error: 'TOO_MANY_FILES'
      });
    }
    
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected field name. Please use "file" as the field name.',
        error: 'INVALID_FIELD_NAME',
        expectedField: 'file'
      });
    }
    
    if (err.message && err.message.includes('file type')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid file type. Only .xlsx, .xls, .xlsm, .csv files are allowed.',
        error: 'INVALID_FILE_TYPE',
        allowedTypes: ['.xlsx', '.xls', '.xlsm', '.csv']
      });
    }
    
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
      error: 'UPLOAD_ERROR'
    });
  }
  next();
};

// Log request details middleware
const logRequest = (req, res, next) => {
  const startTime = Date.now();
  console.log(`📡 ${req.method} ${req.originalUrl} - User: ${req.user?.email || 'unknown'}, Role: ${req.user?.role || 'none'}`);
  
  // Log response time
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(`✅ ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`);
  });
  
  next();
};

// Validate file presence
const validateFile = (req, res, next) => {
  if (!req.file) {
    console.warn('⚠️ No file received in request');
    return res.status(400).json({
      success: false,
      message: 'No file uploaded. Please select an Excel file (.xlsx, .xls, .xlsm, or .csv)',
      error: 'NO_FILE_UPLOADED'
    });
  }
  
  // Validate file extension
  const allowedExtensions = ['.xlsx', '.xls', '.xlsm', '.csv'];
  const fileExt = '.' + req.file.originalname.split('.').pop().toLowerCase();
  
  if (!allowedExtensions.includes(fileExt)) {
    return res.status(400).json({
      success: false,
      message: `Invalid file type. Allowed types: ${allowedExtensions.join(', ')}`,
      error: 'INVALID_FILE_EXTENSION',
      fileExtension: fileExt
    });
  }
  
  next();
};

// ==================== ROUTES ====================

// Apply authentication to all routes
router.use(protect);
router.use(logRequest);

// ==================== PUBLIC (Authenticated) ROUTES ====================

/**
 * GET /api/excel/latest
 * Get latest parsed Excel data
 * Access: All authenticated users
 */
router.get('/latest', (req, res, next) => {
  console.log('📊 Fetching latest Excel data...');
  console.log(`   - User: ${req.user?.email} (${req.user?.role})`);
  next();
}, getLatestData);

/**
 * GET /api/excel/template
 * Download Excel template
 * Access: All authenticated users
 */
router.get('/template', (req, res, next) => {
  console.log('📄 Downloading Excel template...');
  console.log(`   - User: ${req.user?.email} (${req.user?.role})`);
  next();
}, getExcelTemplate);

/**
 * GET /api/excel/test
 * Test endpoint to verify routes are working
 * Access: All authenticated users
 */
router.get('/test', (req, res) => {
  console.log('🧪 Excel test endpoint called');
  res.json({
    success: true,
    message: 'Excel routes are working',
    user: req.user ? { 
      id: req.user.id, 
      email: req.user.email,
      role: req.user.role 
    } : null,
    timestamp: new Date().toISOString(),
    endpoints: {
      upload: 'POST /api/excel/upload',
      latest: 'GET /api/excel/latest',
      refresh: 'POST /api/excel/refresh',
      template: 'GET /api/excel/template',
      history: 'GET /api/excel/history',
      delete: 'DELETE /api/excel/upload/:id',
      test: 'GET /api/excel/test',
      status: 'GET /api/excel/status'
    }
  });
});

/**
 * GET /api/excel/status
 * Get current upload status and configuration
 * Access: All authenticated users
 */
router.get('/status', (req, res) => {
  console.log('📊 Excel status endpoint called');
  
  const status = {
    success: true,
    uploadConfigured: !!(upload && typeof upload.single === 'function'),
    user: req.user ? {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role
    } : null,
    config: {
      maxFileSize: '50MB',
      allowedTypes: ['.xlsx', '.xls', '.xlsm', '.csv'],
      mimeTypes: [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv',
        'application/csv'
      ]
    },
    timestamp: new Date().toISOString()
  };
  
  res.json(status);
});

// ==================== ADMIN/MANAGER ROUTES ====================

/**
 * POST /api/excel/upload
 * Upload and parse Excel file
 * Access: admin, manager, supervisor
 */
router.post(
  '/upload', 
  authorize('admin', 'manager', 'supervisor'),
  checkUploadMiddleware,
  (req, res, next) => {
    console.log('📤 Processing file upload request...');
    console.log('   - Content-Type:', req.headers['content-type']);
    
    // Apply multer upload with error handling
    upload.single('file')(req, res, (err) => {
      if (err) {
        console.error('❌ Multer error:', err.message);
        return handleUploadError(err, req, res, next);
      }
      
      // Log file info after successful upload
      if (req.file) {
        console.log(`✅ File uploaded: ${req.file.originalname}`);
        console.log(`   - Size: ${(req.file.size / 1024).toFixed(2)} KB`);
        console.log(`   - MIME type: ${req.file.mimetype}`);
        console.log(`   - Path: ${req.file.path}`);
        next();
      } else {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded. Please select an Excel file (.xlsx, .xls, .xlsm, or .csv)',
          error: 'NO_FILE_UPLOADED'
        });
      }
    });
  },
  validateFile,
  uploadExcel
);

/**
 * POST /api/excel/refresh
 * Refresh data from saved file
 * Access: admin, manager
 */
router.post(
  '/refresh', 
  authorize('admin', 'manager'),
  (req, res, next) => {
    console.log('🔄 Refreshing Excel data...');
    console.log(`   - User: ${req.user?.email} (${req.user?.role})`);
    next();
  },
  refreshData
);

/**
 * GET /api/excel/history
 * Get upload history
 * Access: admin, manager
 */
router.get(
  '/history', 
  authorize('admin', 'manager'),
  (req, res, next) => {
    console.log('📜 Fetching upload history...');
    console.log(`   - User: ${req.user?.email} (${req.user?.role})`);
    console.log(`   - Query: page=${req.query.page || 1}, limit=${req.query.limit || 20}`);
    next();
  },
  getUploadHistory
);

// ==================== ADMIN ONLY ROUTES ====================

/**
 * DELETE /api/excel/upload/:id
 * Delete upload record
 * Access: admin only
 */
router.delete(
  '/upload/:id', 
  authorize('admin'),
  (req, res, next) => {
    console.log(`🗑️ Deleting upload record: ${req.params.id}`);
    console.log(`   - User: ${req.user?.email} (${req.user?.role})`);
    
    // Validate ID parameter
    if (!req.params.id || req.params.id === 'undefined' || req.params.id === 'null') {
      return res.status(400).json({
        success: false,
        message: 'Invalid upload ID provided',
        error: 'INVALID_ID'
      });
    }
    
    next();
  },
  deleteUploadedFile
);

// ==================== BULK OPERATIONS ====================

/**
 * DELETE /api/excel/clear-all
 * Clear all upload history (Admin only)
 */
router.delete(
  '/clear-all',
  authorize('admin'),
  async (req, res) => {
    console.log('🗑️ Clearing all upload history...');
    console.log(`   - User: ${req.user?.email} (${req.user?.role})`);
    
    try {
      // This should be implemented in the controller
      // For now, return not implemented
      res.status(501).json({
        success: false,
        message: 'Clear all functionality not implemented yet',
        error: 'NOT_IMPLEMENTED'
      });
    } catch (error) {
      console.error('❌ Error clearing history:', error);
      res.status(500).json({
        success: false,
        message: 'Error clearing upload history',
        error: error.message
      });
    }
  }
);

// ==================== DEBUG: Log all registered routes ====================
if (process.env.NODE_ENV === 'development') {
  console.log('\n📁 Excel routes registered:');
  const routes = [];
  
  if (router.stack) {
    router.stack.forEach(layer => {
      if (layer.route) {
        const methods = Object.keys(layer.route.methods).join(', ').toUpperCase();
        const path = layer.route.path;
        routes.push(`   - ${methods} /api/excel${path}`);
      }
    });
  }
  
  routes.sort().forEach(route => console.log(route));
  console.log('');
}

// ==================== 404 HANDLER FOR EXCEL ROUTES ====================

// Handle 404 for Excel routes
router.use('*', (req, res) => {
  console.log(`❌ Excel route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Excel route not found: ${req.method} ${req.originalUrl}`,
    error: 'ROUTE_NOT_FOUND',
    availableEndpoints: [
      'POST   /api/excel/upload',
      'GET    /api/excel/latest',
      'POST   /api/excel/refresh',
      'GET    /api/excel/template',
      'GET    /api/excel/history',
      'DELETE /api/excel/upload/:id',
      'DELETE /api/excel/clear-all',
      'GET    /api/excel/test',
      'GET    /api/excel/status'
    ]
  });
});

module.exports = router;