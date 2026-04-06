// routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getNotifications,
  getNotificationById,
  createNotification,
  markAsRead,
  markAllAsRead,
  archiveNotification,
  deleteNotification,
  getUnreadCount,
  getNotificationStats
} = require('../controllers/notificationController');

// All routes require authentication
router.use(protect);

// Notification endpoints
router.get('/', getNotifications);
router.get('/unread/count', getUnreadCount);
router.get('/stats', getNotificationStats);  // New stats endpoint
router.get('/:id', getNotificationById);

// Create notification (Admin only - add authorize middleware if needed)
router.post('/', createNotification);

// Update operations
router.put('/:id/read', markAsRead);           // Changed from PATCH to PUT
router.put('/:id/archive', archiveNotification); // New archive endpoint
router.put('/read-all', markAllAsRead);        // Changed from PATCH to PUT

// Delete
router.delete('/:id', deleteNotification);

module.exports = router;