// controllers/notificationController.js
const Notification = require('../models/Notification');
const { getIO } = require('../utils/websocket');

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res) => {
  try {
    const pageSize = parseInt(req.query.limit) || 20;
    const page = parseInt(req.query.page) || 1;
    
    // Build filter
    const filter = { 
      user: req.user._id,
      isArchived: false
    };

    // Optional filters
    if (req.query.type && req.query.type !== 'all') {
      filter.type = req.query.type;
    }
    if (req.query.category && req.query.category !== 'all') {
      filter.category = req.query.category;
    }
    if (req.query.isRead === 'true') {
      filter.isRead = true;
    } else if (req.query.isRead === 'false') {
      filter.isRead = false;
    }

    const count = await Notification.countDocuments(filter);
    const notifications = await Notification.find(filter)
      .sort({ priority: -1, createdAt: -1 })
      .limit(pageSize)
      .skip(pageSize * (page - 1));

    const unreadCount = await Notification.getUnreadCount(req.user._id);

    res.json({
      success: true,
      notifications,
      pagination: {
        page,
        limit: pageSize,
        total: count,
        pages: Math.ceil(count / pageSize)
      },
      unreadCount
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch notifications',
      error: error.message 
    });
  }
};

// @desc    Get single notification
// @route   GET /api/notifications/:id
// @access  Private
const getNotificationById = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: 'Notification not found' 
      });
    }

    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized' 
      });
    }

    res.json({
      success: true,
      notification
    });
  } catch (error) {
    console.error('Get notification by ID error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch notification',
      error: error.message 
    });
  }
};

// @desc    Create a notification
// @route   POST /api/notifications
// @access  Private/Admin
const createNotification = async (req, res) => {
  try {
    const { userId, type, category, title, message, link, linkText, priority, metadata } = req.body;
    
    const notification = await Notification.create({
      user: userId || req.user._id,
      type: type || 'info',
      category: category || 'system',
      title,
      message,
      link: link || '',
      linkText: linkText || 'View Details',
      priority: priority || 'medium',
      metadata: metadata || {}
    });

    // Send real-time notification via WebSocket
    const io = getIO();
    if (io) {
      io.to(`user_${notification.user}`).emit('new_notification', {
        type: 'NEW_NOTIFICATION',
        notification: notification
      });
    }

    res.status(201).json({
      success: true,
      notification
    });
  } catch (error) {
    console.error('Create notification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create notification',
      error: error.message 
    });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: 'Notification not found' 
      });
    }

    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized' 
      });
    }

    await notification.markAsRead();

    // Notify via WebSocket about read status
    const io = getIO();
    if (io) {
      io.to(`user_${req.user._id}`).emit('notification_read', {
        type: 'NOTIFICATION_READ',
        notificationId: notification._id
      });
    }

    res.json({
      success: true,
      notification
    });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to mark notification as read',
      error: error.message 
    });
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res) => {
  try {
    const result = await Notification.markAllAsRead(req.user._id);

    // Notify via WebSocket
    const io = getIO();
    if (io) {
      io.to(`user_${req.user._id}`).emit('all_notifications_read', {
        type: 'ALL_NOTIFICATIONS_READ'
      });
    }

    res.json({
      success: true,
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to mark all as read',
      error: error.message 
    });
  }
};

// @desc    Archive notification
// @route   PUT /api/notifications/:id/archive
// @access  Private
const archiveNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: 'Notification not found' 
      });
    }

    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized' 
      });
    }

    await notification.archive();

    res.json({
      success: true,
      message: 'Notification archived'
    });
  } catch (error) {
    console.error('Archive notification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to archive notification',
      error: error.message 
    });
  }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    
    if (!notification) {
      return res.status(404).json({ 
        success: false, 
        message: 'Notification not found' 
      });
    }

    if (notification.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        success: false, 
        message: 'Not authorized' 
      });
    }

    await notification.deleteOne();

    res.json({
      success: true,
      message: 'Notification deleted'
    });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete notification',
      error: error.message 
    });
  }
};

// @desc    Get unread count
// @route   GET /api/notifications/unread/count
// @access  Private
const getUnreadCount = async (req, res) => {
  try {
    const unreadCount = await Notification.getUnreadCount(req.user._id);

    res.json({
      success: true,
      unreadCount
    });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get unread count',
      error: error.message 
    });
  }
};

// @desc    Get notification stats
// @route   GET /api/notifications/stats
// @access  Private
const getNotificationStats = async (req, res) => {
  try {
    const stats = await Notification.aggregate([
      { $match: { user: req.user._id, isArchived: false } },
      { $group: {
        _id: '$type',
        count: { $sum: 1 }
      }}
    ]);

    const categoryStats = await Notification.aggregate([
      { $match: { user: req.user._id, isArchived: false, isRead: false } },
      { $group: {
        _id: '$category',
        count: { $sum: 1 }
      }}
    ]);

    res.json({
      success: true,
      stats: {
        byType: stats,
        unreadByCategory: categoryStats,
        totalUnread: await Notification.getUnreadCount(req.user._id)
      }
    });
  } catch (error) {
    console.error('Get notification stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get stats',
      error: error.message 
    });
  }
};

module.exports = {
  getNotifications,
  getNotificationById,
  createNotification,
  markAsRead,
  markAllAsRead,
  archiveNotification,
  deleteNotification,
  getUnreadCount,
  getNotificationStats
};