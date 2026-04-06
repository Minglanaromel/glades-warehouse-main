// src/config/env.js - FIXED VERSION
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Helper function to validate required variables
const validateRequired = (varName, value) => {
  if (!value && process.env.NODE_ENV === 'production') {
    console.warn(`⚠️ WARNING: ${varName} is not set in .env file`);
    return false;
  }
  return true;
};

// Helper function to parse boolean from string
const parseBoolean = (value) => {
  if (value === undefined || value === null) return false;
  if (typeof value === 'boolean') return value;
  return value.toLowerCase() === 'true' || value === '1';
};

// Helper function to parse number with fallback
const parseNumber = (value, defaultValue, min = 0, max = Infinity) => {
  const num = parseInt(value, 10);
  if (isNaN(num)) return defaultValue;
  if (num < min) return min;
  if (num > max) return max;
  return num;
};

// Configuration object
const config = {
  // App Environment
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseNumber(process.env.PORT, 5000, 1000, 9999),
  
  // Database Configuration
  DB_HOST: process.env.DB_HOST || 'localhost',
  DB_PORT: parseNumber(process.env.DB_PORT, 3306, 1, 65535),
  DB_DATABASE: process.env.DB_DATABASE || 'glades_warehouse',
  DB_USERNAME: process.env.DB_USERNAME || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  
  // JWT Configuration
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRE: process.env.JWT_EXPIRE || '30d',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET || 'refresh-secret-key',
  JWT_REFRESH_EXPIRE: process.env.JWT_REFRESH_EXPIRE || '7d',
  
  // Client URLs (allow multiple origins)
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:3000',
  CLIENT_URL_ALT: process.env.CLIENT_URL_ALT || 'http://localhost:3001',
  CLIENT_URL_DEV: process.env.CLIENT_URL_DEV || 'http://localhost:3002',
  
  // File Upload Configuration
  MAX_FILE_SIZE: parseNumber(process.env.MAX_FILE_SIZE, 50 * 1024 * 1024, 1024 * 1024, 100 * 1024 * 1024), // Default 50MB
  ALLOWED_FILE_TYPES: process.env.ALLOWED_FILE_TYPES 
    ? process.env.ALLOWED_FILE_TYPES.split(',') 
    : ['.xlsx', '.xls', '.xlsm', '.csv'],
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
  
  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: parseNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: parseNumber(process.env.RATE_LIMIT_MAX_REQUESTS, 100, 10, 1000),
  
  // CORS
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean),
  
  // Email Configuration (Optional)
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: parseNumber(process.env.SMTP_PORT, 587),
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  SMTP_FROM: process.env.SMTP_FROM || 'noreply@glades.com',
  
  // WebSocket Configuration
  WS_PORT: parseNumber(process.env.WS_PORT, 5001, 1000, 9999),
  
  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  
  // Session
  SESSION_SECRET: process.env.SESSION_SECRET || process.env.JWT_SECRET || 'session-secret',
  
  // API Configuration
  API_VERSION: process.env.API_VERSION || 'v1',
  API_PREFIX: process.env.API_PREFIX || '/api',
};

// Validate required fields in production
if (config.NODE_ENV === 'production') {
  validateRequired('JWT_SECRET', config.JWT_SECRET);
  validateRequired('DB_PASSWORD', config.DB_PASSWORD);
}

// Build allowed origins array
const getAllowedOrigins = () => {
  const origins = [
    config.CLIENT_URL,
    config.CLIENT_URL_ALT,
    config.CLIENT_URL_DEV,
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    'http://192.168.1.100:3000',
    'http://192.168.1.100:3001'
  ];
  
  // Add custom allowed origins from env
  if (config.ALLOWED_ORIGINS.length > 0) {
    origins.push(...config.ALLOWED_ORIGINS);
  }
  
  // Filter out empty strings and duplicates
  return [...new Set(origins.filter(Boolean))];
};

config.ALLOWED_ORIGINS_LIST = getAllowedOrigins();

// Console log configuration (only in development)
if (config.NODE_ENV === 'development') {
  console.log('='.repeat(60));
  console.log('📋 ENVIRONMENT CONFIGURATION');
  console.log('='.repeat(60));
  console.log(`🌍 NODE_ENV: ${config.NODE_ENV}`);
  console.log(`🔌 PORT: ${config.PORT}`);
  console.log(`💾 Database: ${config.DB_USERNAME}@${config.DB_HOST}:${config.DB_PORT}/${config.DB_DATABASE}`);
  console.log(`🔑 JWT Secret: ${config.JWT_SECRET ? '✓ Set' : '✗ Not set'}`);
  console.log(`📁 Upload Dir: ${config.UPLOAD_DIR}`);
  console.log(`📎 Max File Size: ${(config.MAX_FILE_SIZE / (1024 * 1024)).toFixed(0)}MB`);
  console.log(`🌐 Client URLs: ${config.CLIENT_URL}, ${config.CLIENT_URL_ALT}`);
  console.log(`📊 Log Level: ${config.LOG_LEVEL}`);
  console.log('='.repeat(60));
}

module.exports = config;