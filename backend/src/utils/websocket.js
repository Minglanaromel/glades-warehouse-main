// src/utils/websocket.js - FIXED VERSION
const socketio = require('socket.io');

let io;
let connectedClients = new Map(); // Track connected clients

/**
 * Initialize Socket.IO server
 * @param {http.Server} server - HTTP server instance
 * @returns {socketio.Server} Socket.IO instance
 */
const initializeSocket = (server) => {
  io = socketio(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization']
    },
    pingTimeout: 60000, // 60 seconds
    pingInterval: 25000, // 25 seconds
    transports: ['websocket', 'polling']
  });

  io.on('connection', (socket) => {
    console.log(`🔌 New client connected: ${socket.id}`);
    
    let currentUserId = null;

    // ==================== AUTHENTICATION ====================
    
    /**
     * Join user to their personal room
     */
    socket.on('join', (userId) => {
      if (userId) {
        // Leave previous room if exists
        if (currentUserId) {
          socket.leave(`user_${currentUserId}`);
          connectedClients.delete(currentUserId);
        }
        
        currentUserId = userId;
        socket.join(`user_${userId}`);
        connectedClients.set(userId, socket.id);
        
        console.log(`✅ User ${userId} joined room user_${userId}`);
        console.log(`📊 Active clients: ${connectedClients.size}`);
        
        // Send confirmation
        socket.emit('join_success', {
          userId,
          timestamp: new Date().toISOString()
        });
      }
    });

    // ==================== MESSAGE EVENTS ====================
    
    /**
     * Handle new message event (from frontend)
     */
    socket.on('new_message', (data) => {
      console.log(`📨 New message event from ${data.message?.fromUserId || 'unknown'}`);
      
      if (data.message && data.message.toUserId) {
        const recipientRoom = `user_${data.message.toUserId}`;
        
        // Send to recipient
        io.to(recipientRoom).emit('new_message', {
          type: 'NEW_MESSAGE',
          message: data.message,
          timestamp: new Date().toISOString()
        });
        
        // Also send to sender for confirmation
        if (data.message.fromUserId) {
          io.to(`user_${data.message.fromUserId}`).emit('message_sent', {
            type: 'MESSAGE_SENT',
            message: data.message,
            timestamp: new Date().toISOString()
          });
        }
        
        console.log(`📤 Message sent to user ${data.message.toUserId}`);
      }
    });

    /**
     * Handle message read event
     */
    socket.on('message_read', (data) => {
      console.log(`📖 Message read event: ${data.messageId}`);
      
      if (data.messageId && data.senderId) {
        io.to(`user_${data.senderId}`).emit('message_read', {
          type: 'MESSAGE_READ',
          messageId: data.messageId,
          userId: data.userId,
          readAt: new Date().toISOString()
        });
      }
    });

    /**
     * Handle messages read (multiple)
     */
    socket.on('messages_read', (data) => {
      console.log(`📖 Multiple messages read: ${data.messageIds?.length || 0} messages`);
      
      if (data.messageIds && data.senderId) {
        io.to(`user_${data.senderId}`).emit('messages_read', {
          type: 'MESSAGES_READ',
          messageIds: data.messageIds,
          userId: data.userId,
          readAt: new Date().toISOString()
        });
      }
    });

    /**
     * Handle message delete event
     */
    socket.on('message_delete', (data) => {
      console.log(`🗑️ Message delete event: ${data.messageId}`);
      
      if (data.messageId && data.otherUserId) {
        io.to(`user_${data.otherUserId}`).emit('message_deleted', {
          type: 'MESSAGE_DELETED',
          messageId: data.messageId,
          deletedAt: new Date().toISOString()
        });
      }
    });

    /**
     * Handle message archive event
     */
    socket.on('message_archive', (data) => {
      console.log(`📦 Message archive event: ${data.messageId}`);
      
      if (data.messageId && data.userId) {
        io.to(`user_${data.userId}`).emit('message_archived', {
          type: 'MESSAGE_ARCHIVED',
          messageId: data.messageId,
          archivedAt: new Date().toISOString()
        });
      }
    });

    // ==================== TYPING INDICATORS ====================
    
    /**
     * Handle typing indicator
     */
    socket.on('typing', (data) => {
      if (data.recipientId) {
        socket.to(`user_${data.recipientId}`).emit('user_typing', {
          userId: data.userId,
          userName: data.userName,
          isTyping: data.isTyping,
          timestamp: new Date().toISOString()
        });
      }
    });

    /**
     * Handle typing start
     */
    socket.on('typing_start', (data) => {
      if (data.recipientId) {
        socket.to(`user_${data.recipientId}`).emit('user_typing_start', {
          userId: data.userId,
          userName: data.userName,
          timestamp: new Date().toISOString()
        });
      }
    });

    /**
     * Handle typing stop
     */
    socket.on('typing_stop', (data) => {
      if (data.recipientId) {
        socket.to(`user_${data.recipientId}`).emit('user_typing_stop', {
          userId: data.userId,
          userName: data.userName,
          timestamp: new Date().toISOString()
        });
      }
    });

    // ==================== NOTIFICATION EVENTS ====================
    
    /**
     * Handle send notification
     */
    socket.on('send_notification', (data) => {
      console.log(`🔔 Notification sent to user ${data.userId}`);
      
      if (data.userId) {
        io.to(`user_${data.userId}`).emit('notification', {
          type: 'NOTIFICATION',
          id: data.id || Date.now().toString(),
          title: data.title,
          message: data.message,
          type_notif: data.type || 'info',
          link: data.link,
          timestamp: new Date().toISOString()
        });
      }
    });

    /**
     * Handle mark notification as read
     */
    socket.on('notification_read', (data) => {
      if (data.userId && data.notificationId) {
        io.to(`user_${data.userId}`).emit('notification_read_confirmed', {
          notificationId: data.notificationId,
          timestamp: new Date().toISOString()
        });
      }
    });

    // ==================== EXCEL/DASHBOARD EVENTS ====================
    
    /**
     * Handle excel update event
     */
    socket.on('excel_updated', (data) => {
      console.log(`📊 Excel data updated by user ${data.userId}`);
      
      // Broadcast to all dashboard users
      io.emit('excel-updated', data);
      io.to('dashboard').emit('dashboard-update', data.dashboardStats);
    });

    /**
     * Handle request for real-time data
     */
    socket.on('request_realtime_data', () => {
      socket.emit('realtime_data_response', {
        timestamp: new Date().toISOString(),
        message: 'Real-time data requested'
      });
    });

    // ==================== ROOM MANAGEMENT ====================
    
    /**
     * Join dashboard room
     */
    socket.on('join_dashboard', () => {
      socket.join('dashboard');
      console.log(`📊 Client ${socket.id} joined dashboard room`);
      socket.emit('dashboard_joined', { timestamp: new Date().toISOString() });
    });

    /**
     * Join admin room
     */
    socket.on('join_admin', (userId) => {
      if (userId) {
        socket.join('admin');
        console.log(`👑 Admin ${userId} joined admin room`);
      }
    });

    // ==================== HEARTBEAT / PING ====================
    
    /**
     * Handle ping from client
     */
    socket.on('ping', (callback) => {
      if (typeof callback === 'function') {
        callback({ timestamp: new Date().toISOString() });
      }
    });

    // ==================== DISCONNECT HANDLER ====================
    
    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
      
      if (currentUserId) {
        connectedClients.delete(currentUserId);
        console.log(`📊 User ${currentUserId} disconnected. Active clients: ${connectedClients.size}`);
      }
    });

    // ==================== ERROR HANDLER ====================
    
    socket.on('error', (error) => {
      console.error(`❌ Socket error for ${socket.id}:`, error);
    });
  });

  console.log('✅ Socket.IO server initialized');
  return io;
};

/**
 * Get Socket.IO instance
 * @returns {socketio.Server} Socket.IO instance
 */
const getIO = () => {
  if (!io) {
    console.warn('⚠️ Socket.io not initialized yet');
    return null;
  }
  return io;
};

/**
 * Emit event to specific user
 * @param {number|string} userId - User ID
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user_${userId}`).emit(event, data);
    console.log(`📡 Emitted ${event} to user ${userId}`);
  }
};

/**
 * Emit event to all connected clients
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToAll = (event, data) => {
  if (io) {
    io.emit(event, data);
    console.log(`📡 Emitted ${event} to all clients`);
  }
};

/**
 * Emit event to dashboard room
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToDashboard = (event, data) => {
  if (io) {
    io.to('dashboard').emit(event, data);
    console.log(`📡 Emitted ${event} to dashboard room`);
  }
};

/**
 * Emit event to admin room
 * @param {string} event - Event name
 * @param {object} data - Event data
 */
const emitToAdmin = (event, data) => {
  if (io) {
    io.to('admin').emit(event, data);
    console.log(`📡 Emitted ${event} to admin room`);
  }
};

/**
 * Get connected clients count
 * @returns {number} Number of connected clients
 */
const getConnectedClientsCount = () => {
  return connectedClients.size;
};

/**
 * Check if user is online
 * @param {number|string} userId - User ID
 * @returns {boolean} True if user is online
 */
const isUserOnline = (userId) => {
  return connectedClients.has(userId);
};

/**
 * Get all connected user IDs
 * @returns {Array} Array of connected user IDs
 */
const getConnectedUsers = () => {
  return Array.from(connectedClients.keys());
};

module.exports = {
  initializeSocket,
  getIO,
  emitToUser,
  emitToAll,
  emitToDashboard,
  emitToAdmin,
  getConnectedClientsCount,
  isUserOnline,
  getConnectedUsers
};