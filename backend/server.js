// server.js - COMPLETE FIXED VERSION with WebSocket
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const http = require('http');

const { connectDB } = require('./config/database');
const { PORT, NODE_ENV, CLIENT_URL, CLIENT_URL_ALT } = require('./config/env');
const errorHandler = require('./middleware/errorMiddleware');
const { initializeSocket, getIO } = require('./utils/websocket');

// Import routes
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const excelRoutes = require('./routes/excelRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const machineStatusRoutes = require('./routes/machineStatusRoutes');
const downtimeRoutes = require('./routes/downtimeRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const capacityRoutes = require('./routes/capacityRoutes');
const otifRoutes = require('./routes/otifRoutes');
const productionRoutes = require('./routes/productionRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const messageRoutes = require('./routes/messageRoutes');
const reportRoutes = require('./routes/reportRoutes');
const stockItemRoutes = require('./routes/stockItemRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const customerRoutes = require('./routes/customerRoutes');
const purchaseOrderRoutes = require('./routes/purchaseOrderRoutes');
const salesOrderRoutes = require('./routes/salesOrderRoutes');
const cctvRoutes = require('./routes/cctvRoutes');

// Connect to database
connectDB();

const app = express();
const server = http.createServer(app);

// ============ INITIALIZE WEBSOCKET ============
const io = initializeSocket(server);
console.log('✅ WebSocket initialized');

// Make io available to routes via middleware
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Rate limiting configuration
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: NODE_ENV === 'development' ? 1000 : 100,
  message: 'Too many requests from this IP, please try again later.',
  skipSuccessfulRequests: true,
});

const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  message: 'Too many login attempts, please try again later.',
  skipSuccessfulRequests: true,
});

// CORS configuration
const allowedOrigins = [
  CLIENT_URL, 
  CLIENT_URL_ALT, 
  'http://localhost:3000', 
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://192.168.1.100:3000',
  'http://192.168.1.100:3001'
];

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginOpenerPolicy: { policy: "unsafe-none" }
}));
app.use(cors({
  origin: function(origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || NODE_ENV === 'development') {
      return callback(null, true);
    }
    console.log('❌ Blocked origin:', origin);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Apply rate limiting
app.use('/api/', limiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ============ API ROUTES ============
// Auth & Users
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// Excel Management
app.use('/api/excel', excelRoutes);

// Dashboard Data
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/machine-status', machineStatusRoutes);
app.use('/api/downtime', downtimeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/capacity', capacityRoutes);
app.use('/api/otif', otifRoutes);
app.use('/api/production', productionRoutes);

// Notifications & Messages
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);

// Reports
app.use('/api/reports', reportRoutes);

// Inventory & Supply Chain
app.use('/api/stock-items', stockItemRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/sales-orders', salesOrderRoutes);

// CCTV
app.use('/api/cctv', cctvRoutes);

// ============ HEALTH CHECK ============
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date(),
    environment: NODE_ENV,
    database: 'MySQL Connected',
    websocket: io ? 'Connected' : 'Not initialized',
    websocketClients: io?.engine?.clientsCount || 0,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    rateLimit: NODE_ENV === 'development' ? '1000 requests/15min' : '100 requests/15min'
  });
});

// ============ WEBSOCKET INFO ENDPOINT ============
app.get('/api/websocket/status', (req, res) => {
  res.json({
    success: true,
    status: io ? 'connected' : 'disconnected',
    clients: io?.engine?.clientsCount || 0,
    rooms: io?.sockets?.adapter?.rooms?.size || 0
  });
});

// ============ ROOT ENDPOINT ============
app.get('/', (req, res) => {
  res.json({
    name: 'GLADES Warehouse Management API',
    version: '1.0.0',
    status: 'running',
    websocket: io ? 'enabled' : 'disabled',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      excel: '/api/excel',
      dashboard: '/api/dashboard',
      messages: '/api/messages',
      websocketStatus: '/api/websocket/status'
    }
  });
});

// ============ ERROR HANDLERS ============
// 404 handler - for undefined routes
app.use((req, res) => {
  res.status(404).json({ 
    success: false,
    message: `Route ${req.method} ${req.url} not found`,
    availableEndpoints: [
      '/api/auth/login',
      '/api/auth/register',
      '/api/excel/upload',
      '/api/excel/latest',
      '/api/messages',
      '/api/notifications',
      '/api/cctv',
      '/health',
      '/api/websocket/status'
    ]
  });
});

// Global error handler
app.use(errorHandler);

// ============ WEBSOCKET EVENT HANDLERS ============
io.on('connection', (socket) => {
  console.log('🔌 New WebSocket client connected:', socket.id);
  console.log(`📊 Total clients: ${io.engine.clientsCount}`);
  
  // Handle authentication via token
  socket.on('authenticate', (token) => {
    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.join(`user_${decoded.id}`);
      console.log(`✅ User ${decoded.id} authenticated via WebSocket`);
      socket.emit('authenticated', { success: true, userId: decoded.id });
    } catch (error) {
      console.error('❌ WebSocket authentication failed:', error.message);
      socket.emit('authenticated', { success: false, error: error.message });
    }
  });
  
  // Join user room
  socket.on('join', (userId) => {
    if (userId) {
      socket.join(`user_${userId}`);
      socket.userId = userId;
      console.log(`👤 User ${userId} joined their room`);
      socket.emit('joined', { success: true, userId });
    }
  });
  
  // Handle new message
  socket.on('new_message', (data) => {
    console.log(`📨 New message from ${data.fromUserId} to ${data.toUserId}`);
    io.to(`user_${data.toUserId}`).emit('new_message', data);
    io.to(`user_${data.fromUserId}`).emit('message_sent', data);
  });
  
  // Handle message read
  socket.on('message_read', (data) => {
    console.log(`📖 Message ${data.messageId} read by ${data.userId}`);
    io.to(`user_${data.senderId}`).emit('message_read', data);
  });
  
  // Handle typing indicator
  socket.on('typing', (data) => {
    socket.to(`user_${data.recipientId}`).emit('user_typing', {
      userId: data.userId,
      userName: data.userName,
      isTyping: data.isTyping
    });
  });
  
  // Handle notification
  socket.on('send_notification', (data) => {
    console.log(`🔔 Notification to user ${data.userId}`);
    io.to(`user_${data.userId}`).emit('notification', data);
  });
  
  // Handle Excel update
  socket.on('excel_updated', (data) => {
    console.log(`📊 Excel data updated`);
    io.emit('excel-updated', data);
    io.to('dashboard').emit('dashboard-update', data.dashboardStats);
  });
  
  // Handle dashboard join
  socket.on('join_dashboard', () => {
    socket.join('dashboard');
    console.log(`📊 Client ${socket.id} joined dashboard room`);
    socket.emit('dashboard_joined', { timestamp: new Date().toISOString() });
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('🔌 WebSocket client disconnected:', socket.id);
    if (socket.userId) {
      console.log(`👤 User ${socket.userId} disconnected`);
    }
    console.log(`📊 Total clients: ${io.engine.clientsCount}`);
  });
  
  // Handle errors
  socket.on('error', (error) => {
    console.error(`❌ WebSocket error for ${socket.id}:`, error);
  });
});

// ============ START SERVER ============
server.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log(`🚀 GLADES API Server running`);
  console.log(`📡 Environment: ${NODE_ENV}`);
  console.log(`🔌 Port: ${PORT}`);
  console.log(`🌐 URL: http://localhost:${PORT}`);
  console.log(`❤️ Health check: http://localhost:${PORT}/health`);
  console.log(`🔌 WebSocket: Enabled and ready`);
  console.log(`🔌 WebSocket endpoint: ws://localhost:${PORT}`);
  console.log(`🔗 Allowed origins: ${allowedOrigins.filter(Boolean).join(', ')}`);
  console.log(`🛡️ Rate limit: ${NODE_ENV === 'development' ? '1000' : '100'} requests/15min`);
  console.log('='.repeat(60));
});

// ============ PROCESS HANDLERS ============
process.on('unhandledRejection', (err) => {
  console.error('❌ UNHANDLED REJECTION:', err);
  server.close(() => {
    console.error('Server closed due to unhandled rejection');
    process.exit(1);
  });
});

process.on('uncaughtException', (err) => {
  console.error('❌ UNCAUGHT EXCEPTION:', err);
  server.close(() => {
    console.error('Server closed due to uncaught exception');
    process.exit(1);
  });
});

process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

module.exports = { app, server, io };