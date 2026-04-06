// src/routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const Notification = require('../models/Notification');
const { getIO } = require('../utils/websocket');

// All routes require authentication
router.use(protect);

/**
 * GET /api/notifications
 * Get all notifications for user
 */
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, includeRead = false, includeArchived = false, category } = req.query;
    
    const result = await Notification.getUserNotifications(req.user.id, {
      page: parseInt(page),
      limit: parseInt(limit),
      includeRead: includeRead === 'true',
      includeArchived: includeArchived === 'true',
      category
    });
    
    const unreadCount = await Notification.getUnreadCount(req.user.id);
    
    res.json({
      success: true,
      notifications: result.notifications,
      pagination: result.pagination,
      unreadCount
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/notifications/unread/count
 * Get unread notification count
 */
router.get('/unread/count', async (req, res) => {
  try {
    const count = await Notification.getUnreadCount(req.user.id);
    res.json({ success: true, count });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/notifications/:id
 * Get single notification
 */
router.get('/:id', async (req, res) => {
  try {
    const notification = await Notification.getUserNotificationById(req.user.id, req.params.id);
    
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    
    res.json({ success: true, notification });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PUT /api/notifications/:id/read
 * Mark notification as read
 */
router.put('/:id/read', async (req, res) => {
  try {
    const notification = await Notification.getUserNotificationById(req.user.id, req.params.id);
    
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    
    await notification.markAsRead();
    
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PUT /api/notifications/read/all
 * Mark all notifications as read
 */
router.put('/read/all', async (req, res) => {
  try {
    const count = await Notification.markAllAsRead(req.user.id);
    res.json({ success: true, message: `${count} notifications marked as read` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * PUT /api/notifications/:id/archive
 * Archive notification
 */
router.put('/:id/archive', async (req, res) => {
  try {
    const notification = await Notification.getUserNotificationById(req.user.id, req.params.id);
    
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    
    await notification.archive();
    
    res.json({ success: true, message: 'Notification archived' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * DELETE /api/notifications/:id
 * Delete notification
 */
router.delete('/:id', async (req, res) => {
  try {
    const notification = await Notification.getUserNotificationById(req.user.id, req.params.id);
    
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    
    await notification.destroy();
    
    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * DELETE /api/notifications/clear/all
 * Clear all notifications (admin only)
 */
router.delete('/clear/all', authorize('admin'), async (req, res) => {
  try {
    const deleted = await Notification.destroy({ where: { userId: req.user.id } });
    res.json({ success: true, message: `${deleted} notifications cleared` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;