// backend/src/server.js - FIXED VERSION
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

// Load environment variables - FIXED PATH
const dotenv = require('dotenv');

// Try multiple possible paths for .env
const possiblePaths = [
  path.join(__dirname, '../.env'),     // if server.js is in src/, .env in backend/
  path.join(__dirname, '.env'),        // if server.js is in root
  path.join(process.cwd(), '.env'),    // current working directory
];

let envLoaded = false;
for (const envPath of possiblePaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    console.log('✅ .env file loaded from:', envPath);
    envLoaded = true;
    break;
  }
}

if (!envLoaded) {
  console.log('⚠️ .env file not found in any location');
  dotenv.config(); // Try default
}

// Debug: Check if JWT_SECRET is loaded
console.log('\n🔍 Environment Variables Check:');
console.log('JWT_SECRET exists:', !!process.env.JWT_SECRET);
console.log('JWT_SECRET length:', process.env.JWT_SECRET ? process.env.JWT_SECRET.length : 0);
console.log('JWT_SECRET first 10 chars:', process.env.JWT_SECRET ? process.env.JWT_SECRET.substring(0, 10) + '...' : 'NOT SET');
console.log('NODE_ENV:', process.env.NODE_ENV || 'development');
console.log('PORT:', process.env.PORT || 5000);
console.log('-----------------------------------\n');

// If JWT_SECRET is still not set, set a default for development
if (!process.env.JWT_SECRET) {
  console.warn('⚠️ JWT_SECRET not found in environment! Setting default for development.');
  console.warn('⚠️ Please create .env file in backend folder with JWT_SECRET=your_secret_key');
  process.env.JWT_SECRET = 'glades_super_secret_key_2026_secure';
  process.env.JWT_EXPIRE = '30d';
}

// Import routes - adjust paths since server.js is in src/
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const excelRoutes = require('./routes/excelRoutes');
const userRoutes = require('./routes/userRoutes');
const stockItemRoutes = require('./routes/stockItemRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const purchaseOrderRoutes = require('./routes/purchaseOrderRoutes');
const salesOrderRoutes = require('./routes/salesOrderRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'],
    credentials: true
  }
});

const PORT = process.env.PORT || 5000;

// Ensure data directories exist - use correct paths
const dataDir = path.join(__dirname, '../data');
const uploadsDir = path.join(__dirname, '../uploads');

const ensureDirectories = () => {
  const dirs = [
    dataDir,
    path.join(dataDir, 'users'),
    path.join(dataDir, 'stock'),
    path.join(dataDir, 'excel'),
    uploadsDir,
    path.join(uploadsDir, 'excel'),
    path.join(uploadsDir, 'images'),
    path.join(uploadsDir, 'documents')
  ];
  
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`Created directory: ${dir}`);
    }
  });
};

ensureDirectories();

// Initialize data files if they don't exist
const initializeDataFiles = () => {
  const usersPath = path.join(dataDir, 'users.json');
  if (!fs.existsSync(usersPath)) {
    fs.writeFileSync(usersPath, JSON.stringify([], null, 2));
    console.log('Created users.json');
  }
  
  const stockPath = path.join(dataDir, 'stock/items.json');
  if (!fs.existsSync(stockPath)) {
    fs.writeFileSync(stockPath, JSON.stringify([], null, 2));
    console.log('Created stock/items.json');
  }
  
  const excelDataPath = path.join(dataDir, 'excel-data.json');
  if (!fs.existsSync(excelDataPath)) {
    fs.writeFileSync(excelDataPath, JSON.stringify({
      capacityUtilization: [],
      machineStatus: [],
      downtime: [],
      attendance: { shiftA: {}, shiftB: {} },
      hourlyProduction: [],
      troubleReports: [],
      otif: {},
      dashboardStats: {
        machines: { total: 0, running: 0, idle: 0, breakdown: 0, maintenance: 0, availability: 0 },
        plants: { plant1: { total: 0, running: 0, utilization: 0 }, plant2: { total: 0, running: 0, utilization: 0 } },
        production: { totalOutput: 0, avgUtilization: 0, hourlyTotal: 0, capacityCount: 0 },
        downtime: { total: 0, events: 0 },
        attendance: { totalPlanned: 0, totalActual: 0, rate: 0 },
        troubleReports: { total: 0, critical: 0 }
      },
      lastUpdate: new Date().toISOString()
    }, null, 2));
    console.log('Created excel-data.json');
  }
};

initializeDataFiles();

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: false
}));

app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(morgan('dev'));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.',
  skip: (req) => req.path === '/api/health' || req.path === '/api/test'
});
app.use('/api/', limiter);

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Make io and uploads path available to routes
app.use((req, res, next) => {
  req.io = io;
  req.uploadPath = path.join(__dirname, '../uploads');
  next();
});

// Routes
console.log('📡 Mounting routes...');
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/excel', excelRoutes);
app.use('/api/users', userRoutes);
app.use('/api/stock-items', stockItemRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/sales-orders', salesOrderRoutes);
app.use('/api/reports', reportRoutes);

console.log('✅ Routes mounted');

// Socket.io connection with authentication
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (token) {
    try {
      const jwt = require('jsonwebtoken');
      const secret = process.env.JWT_SECRET;
      const decoded = jwt.verify(token, secret);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      console.error('Socket auth error:', err.message);
      next(new Error('Authentication error'));
    }
  } else {
    next(new Error('Authentication required'));
  }
});

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}, User: ${socket.userId}`);
  
  if (socket.userId) {
    socket.join(`user_${socket.userId}`);
  }
  
  socket.on('join-dashboard', () => {
    socket.join('dashboard');
    console.log('Client joined dashboard room');
  });
  
  socket.on('leave-dashboard', () => {
    socket.leave('dashboard');
    console.log('Client left dashboard room');
  });
  
  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    success: true,
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    jwtConfigured: !!process.env.JWT_SECRET
  });
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ 
    success: true,
    message: 'API is working!', 
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File too large. Maximum size is 10MB.'
    });
  }
  
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// 404 handler
app.use((req, res) => {
  console.log(`❌ 404: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`📁 Data directory: ${dataDir}`);
  console.log(`📁 Uploads directory: ${uploadsDir}`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔐 JWT Secret: ${process.env.JWT_SECRET ? '✓ Configured' : '⚠️ Using default secret'}`);
  console.log(`\n✅ Server ready!`);
  console.log(`🔗 Test: http://localhost:${PORT}/api/test\n`);
});

module.exports = { app, server, io };