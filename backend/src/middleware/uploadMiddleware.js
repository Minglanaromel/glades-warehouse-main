// src/middleware/uploadMiddleware.js - FIXED VERSION
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ==================== DIRECTORY SETUP ====================
const uploadDir = path.join(__dirname, '../../uploads');
const excelDir = path.join(uploadDir, 'excel');
const imagesDir = path.join(uploadDir, 'images');
const documentsDir = path.join(uploadDir, 'documents');
const tempDir = path.join(uploadDir, 'temp');

// Create all required directories
const directories = [uploadDir, excelDir, imagesDir, documentsDir, tempDir];
directories.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`📁 Created upload directory: ${dir}`);
  }
});

// ==================== HELPER FUNCTIONS ====================
const sanitizeFilename = (filename) => {
  // Remove special characters and replace spaces with hyphens
  return filename
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

const generateUniqueFilename = (originalname) => {
  const timestamp = Date.now();
  const random = Math.round(Math.random() * 1E9);
  const ext = path.extname(originalname);
  const name = path.basename(originalname, ext);
  const sanitizedName = sanitizeFilename(name);
  return `${sanitizedName}-${timestamp}-${random}${ext}`;
};

// ==================== STORAGE CONFIGURATIONS ====================

// Main storage configuration
const mainStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    let destDir = uploadDir;
    
    // Determine destination based on file type
    const isExcel = file.mimetype.includes('spreadsheet') || 
                    file.mimetype.includes('excel') || 
                    ['.xlsx', '.xls', '.xlsm', '.csv'].includes(path.extname(file.originalname).toLowerCase());
    
    const isImage = file.mimetype.includes('image');
    
    if (isExcel) {
      destDir = excelDir;
    } else if (isImage) {
      destDir = imagesDir;
    } else {
      destDir = documentsDir;
    }
    
    cb(null, destDir);
  },
  filename: (req, file, cb) => {
    const uniqueFilename = generateUniqueFilename(file.originalname);
    cb(null, uniqueFilename);
  }
});

// Excel-specific storage
const excelStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, excelDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `excel-${timestamp}-${random}${ext}`);
  }
});

// Image-specific storage
const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, imagesDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `img-${timestamp}-${random}${ext}`);
  }
});

// Document storage
const documentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, documentsDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `doc-${timestamp}-${random}${ext}`);
  }
});

// Temporary storage (for processing before saving)
const tempStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, tempDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `temp-${timestamp}-${random}${ext}`);
  }
});

// ==================== FILE FILTERS ====================

// Main file filter
const mainFileFilter = (req, file, cb) => {
  const allowedMimes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
    'application/vnd.ms-excel', // .xls
    'text/csv', // .csv
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsm
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  
  const allowedExts = [
    '.xlsx', '.xls', '.xlsm', '.csv',
    '.jpg', '.jpeg', '.png', '.gif', '.webp',
    '.pdf', '.doc', '.docx'
  ];
  
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedMimes.includes(file.mimetype) || allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    const error = new Error(`File type not allowed. Allowed: ${allowedExts.join(', ')}`);
    error.code = 'INVALID_FILE_TYPE';
    cb(error, false);
  }
};

// Excel file filter
const excelFileFilter = (req, file, cb) => {
  const allowedExts = ['.xlsx', '.xls', '.xlsm', '.csv'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    const error = new Error(`Only Excel files are allowed. Allowed: ${allowedExts.join(', ')}`);
    error.code = 'INVALID_FILE_TYPE';
    cb(error, false);
  }
};

// Image file filter
const imageFileFilter = (req, file, cb) => {
  const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    const error = new Error(`Only image files are allowed. Allowed: ${allowedExts.join(', ')}`);
    error.code = 'INVALID_FILE_TYPE';
    cb(error, false);
  }
};

// Document file filter
const documentFileFilter = (req, file, cb) => {
  const allowedExts = ['.pdf', '.doc', '.docx', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    const error = new Error(`Only document files are allowed. Allowed: ${allowedExts.join(', ')}`);
    error.code = 'INVALID_FILE_TYPE';
    cb(error, false);
  }
};

// ==================== MULTER INSTANCES ====================

// Main upload instance (handles all file types)
const upload = multer({
  storage: mainStorage,
  limits: { 
    fileSize: 50 * 1024 * 1024, // 50MB
    files: 10 // Max 10 files per request
  },
  fileFilter: mainFileFilter
});

// Excel upload instance (excel files only)
const uploadExcel = multer({
  storage: excelStorage,
  limits: { 
    fileSize: 50 * 1024 * 1024, // 50MB for Excel files
    files: 5
  },
  fileFilter: excelFileFilter
});

// Image upload instance (images only)
const uploadImage = multer({
  storage: imageStorage,
  limits: { 
    fileSize: 10 * 1024 * 1024, // 10MB for images
    files: 20
  },
  fileFilter: imageFileFilter
});

// Document upload instance (documents only)
const uploadDocument = multer({
  storage: documentStorage,
  limits: { 
    fileSize: 20 * 1024 * 1024, // 20MB for documents
    files: 10
  },
  fileFilter: documentFileFilter
});

// Temporary upload instance (for processing)
const uploadTemp = multer({
  storage: tempStorage,
  limits: { 
    fileSize: 50 * 1024 * 1024,
    files: 10
  },
  fileFilter: mainFileFilter
});

// ==================== MULTER ERROR HANDLER ====================
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    console.error('❌ Multer error:', err.code, err.message);
    
    const errorMessages = {
      'LIMIT_FILE_SIZE': `File too large. Maximum size is ${err.field === 'file' ? '50MB' : '10MB'}.`,
      'LIMIT_FILE_COUNT': 'Too many files. Please reduce the number of files.',
      'LIMIT_FIELD_KEY': 'Field name too long.',
      'LIMIT_FIELD_VALUE': 'Field value too large.',
      'LIMIT_FIELD_COUNT': 'Too many fields.',
      'LIMIT_UNEXPECTED_FILE': `Unexpected field name. Please use "${err.field}" as the field name.`
    };
    
    return res.status(400).json({
      success: false,
      message: errorMessages[err.code] || err.message,
      code: err.code,
      field: err.field
    });
  }
  
  next(err);
};

// ==================== CLEANUP FUNCTION ====================
const cleanupTempFiles = () => {
  const oneHourAgo = Date.now() - (60 * 60 * 1000);
  
  fs.readdir(tempDir, (err, files) => {
    if (err) return;
    
    files.forEach(file => {
      const filePath = path.join(tempDir, file);
      fs.stat(filePath, (err, stats) => {
        if (err) return;
        if (stats.mtimeMs < oneHourAgo) {
          fs.unlink(filePath, (err) => {
            if (!err) console.log(`🗑️ Cleaned up temp file: ${file}`);
          });
        }
      });
    });
  });
};

// Run cleanup every hour
setInterval(cleanupTempFiles, 60 * 60 * 1000);

// ==================== EXPORTS ====================
module.exports = upload;
module.exports.uploadExcel = uploadExcel;
module.exports.uploadImage = uploadImage;
module.exports.uploadDocument = uploadDocument;
module.exports.uploadTemp = uploadTemp;
module.exports.handleMulterError = handleMulterError;
module.exports.excelDir = excelDir;
module.exports.imagesDir = imagesDir;
module.exports.documentsDir = documentsDir;
module.exports.tempDir = tempDir;
module.exports.sanitizeFilename = sanitizeFilename;
module.exports.generateUniqueFilename = generateUniqueFilename;