// services/notificationService.js
import api from './api';

const notificationService = {
  // Get all notifications
  getNotifications: async (params = {}) => {
    try {
      const { page = 1, limit = 20, type, category, isRead } = params;
      const response = await api.get('/notifications', {
        params: { 
          page, 
          limit,
          ...(type && type !== 'all' && { type }),
          ...(category && category !== 'all' && { category }),
          ...(isRead !== undefined && { isRead })
        }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get single notification
  getNotificationById: async (id) => {
    try {
      const response = await api.get(`/notifications/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Create notification
  createNotification: async (notificationData) => {
    try {
      const response = await api.post('/notifications', notificationData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Mark as read
  markAsRead: async (id) => {
    try {
      const response = await api.put(`/notifications/${id}/read`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Mark all as read
  markAllAsRead: async () => {
    try {
      const response = await api.put('/notifications/read-all');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Archive notification
  archiveNotification: async (id) => {
    try {
      const response = await api.put(`/notifications/${id}/archive`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Delete notification
  deleteNotification: async (id) => {
    try {
      const response = await api.delete(`/notifications/${id}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get unread count
  getUnreadCount: async () => {
    try {
      const response = await api.get('/notifications/unread/count');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get stats
  getNotificationStats: async () => {
    try {
      const response = await api.get('/notifications/stats');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Delete all read notifications
  deleteAllRead: async () => {
    try {
      const response = await api.delete('/notifications/read-all');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

export default notificationService;