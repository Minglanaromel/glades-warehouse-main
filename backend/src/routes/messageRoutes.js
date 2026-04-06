// src/routes/messageRoutes.js - FIXED VERSION
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { body } = require('express-validator');
const {
  getMessages,
  getMessageById,
  sendMessage,
  markAsRead,
  archiveMessage,
  deleteMessage,
  getConversations,
  replyToMessage,
  getUnreadCount,
  markMultipleAsRead,
  deleteMultiple,
  getMessageStats
} = require('../controllers/messageController');

// ==================== VALIDATION RULES ====================

const validateSendMessage = [
  body('toUserId')
    .notEmpty().withMessage('Recipient is required')
    .isInt().withMessage('Invalid recipient ID'),
  body('subject')
    .notEmpty().withMessage('Subject is required')
    .isLength({ min: 1, max: 255 }).withMessage('Subject must be between 1 and 255 characters'),
  body('content')
    .notEmpty().withMessage('Message content is required')
    .isLength({ min: 1 }).withMessage('Message content cannot be empty'),
  body('category')
    .optional()
    .isIn(['work', 'personal', 'social', 'system']).withMessage('Invalid category'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high']).withMessage('Invalid priority')
];

const validateReplyMessage = [
  body('content')
    .notEmpty().withMessage('Reply content is required')
    .isLength({ min: 1 }).withMessage('Reply content cannot be empty'),
  body('priority')
    .optional()
    .isIn(['low', 'medium', 'high']).withMessage('Invalid priority')
];

const validateMarkMultiple = [
  body('messageIds')
    .isArray().withMessage('messageIds must be an array')
    .notEmpty().withMessage('messageIds cannot be empty')
];

// ==================== MIDDLEWARE ====================
// All routes require authentication
router.use(protect);

// ==================== MAIN MESSAGE ENDPOINTS ====================

/**
 * GET /api/messages
 * Get all messages for authenticated user
 * Query params: page, limit, type (inbox|sent|archived), category, priority
 */
router.get('/', getMessages);

/**
 * GET /api/messages/conversations
 * Get all conversations (grouped by user)
 */
router.get('/conversations', getConversations);

/**
 * GET /api/messages/unread/count
 * Get unread message count
 */
router.get('/unread/count', getUnreadCount);

/**
 * GET /api/messages/stats
 * Get message statistics
 */
router.get('/stats', getMessageStats);

/**
 * GET /api/messages/:id
 * Get single message by ID
 */
router.get('/:id', getMessageById);

// ==================== SEND MESSAGE ENDPOINTS ====================

/**
 * POST /api/messages
 * Send a new message
 */
router.post('/', validateSendMessage, sendMessage);

/**
 * POST /api/messages/:id/reply
 * Reply to an existing message
 */
router.post('/:id/reply', validateReplyMessage, replyToMessage);

// ==================== BULK OPERATIONS ====================

/**
 * PUT /api/messages/read/multiple
 * Mark multiple messages as read
 */
router.put('/read/multiple', validateMarkMultiple, markMultipleAsRead);

/**
 * DELETE /api/messages/delete/multiple
 * Delete multiple messages
 */
router.delete('/delete/multiple', validateMarkMultiple, deleteMultiple);

// ==================== SINGLE MESSAGE OPERATIONS ====================

/**
 * PUT /api/messages/:id/read
 * Mark a single message as read
 */
router.put('/:id/read', markAsRead);

/**
 * PUT /api/messages/:id/unread
 * Mark a single message as unread
 */
router.put('/:id/unread', markAsRead);

/**
 * PUT /api/messages/:id/archive
 * Archive a message
 */
router.put('/:id/archive', archiveMessage);

/**
 * PUT /api/messages/:id/restore
 * Restore an archived message
 */
router.put('/:id/restore', archiveMessage);

/**
 * DELETE /api/messages/:id
 * Delete a message (soft delete)
 */
router.delete('/:id', deleteMessage);

// ==================== ADMIN ONLY ROUTES ====================

/**
 * GET /api/messages/admin/all
 * Get all messages (admin only)
 */
router.get('/admin/all', authorize('admin'), async (req, res) => {
  try {
    const Message = require('../models/Message');
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    
    const { count, rows } = await Message.findAndCountAll({
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit),
      offset
    });
    
    res.json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Error getting all messages:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get messages'
    });
  }
});

/**
 * DELETE /api/messages/admin/:id
 * Hard delete a message (admin only)
 */
router.delete('/admin/:id', authorize('admin'), async (req, res) => {
  try {
    const Message = require('../models/Message');
    const message = await Message.findByPk(req.params.id);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }
    
    await message.destroy({ force: true });
    
    res.json({
      success: true,
      message: 'Message permanently deleted'
    });
  } catch (error) {
    console.error('Error hard deleting message:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete message'
    });
  }
});

// ==================== DEBUG ENDPOINTS (Development only) ====================

if (process.env.NODE_ENV === 'development') {
  /**
   * GET /api/messages/debug/routes
   * List all message routes (dev only)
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
    
    router.stack.forEach(layer => extractRoutes(layer, '/api/messages'));
    
    res.json({
      success: true,
      routes: routes.sort((a, b) => a.path.localeCompare(b.path))
    });
  });
}

// ==================== 404 HANDLER ====================
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Message route not found: ${req.method} ${req.originalUrl}`,
    availableEndpoints: [
      'GET    /api/messages',
      'GET    /api/messages/conversations',
      'GET    /api/messages/unread/count',
      'GET    /api/messages/stats',
      'GET    /api/messages/:id',
      'POST   /api/messages',
      'POST   /api/messages/:id/reply',
      'PUT    /api/messages/read/multiple',
      'DELETE /api/messages/delete/multiple',
      'PUT    /api/messages/:id/read',
      'PUT    /api/messages/:id/unread',
      'PUT    /api/messages/:id/archive',
      'PUT    /api/messages/:id/restore',
      'DELETE /api/messages/:id',
      'GET    /api/messages/admin/all (admin)',
      'DELETE /api/messages/admin/:id (admin)'
    ]
  });
});

module.exports = router;