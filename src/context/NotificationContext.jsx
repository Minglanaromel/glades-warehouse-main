// context/NotificationContext.jsx - TEMPORARY FIX
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import notificationService from '../services/notificationService';
import { useAuth } from './AuthContext';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ type: 'all', category: 'all' });

  // TEMPORARY: Use mock data instead of API
  const fetchNotifications = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      // Mock data - para hindi mag-error
      const mockData = {
        notifications: [
          {
            _id: '1',
            title: 'Welcome to GLADES',
            message: 'Your account has been created successfully',
            type: 'success',
            category: 'system',
            isRead: false,
            createdAt: new Date().toISOString(),
            priority: 'medium',
            link: '/dashboard'
          },
          {
            _id: '2',
            title: 'Production Update',
            message: 'Plant 1 production target achieved',
            type: 'info',
            category: 'production',
            isRead: false,
            createdAt: new Date(Date.now() - 3600000).toISOString(),
            priority: 'high',
            link: '/production-dashboard'
          }
        ],
        unreadCount: 2,
        pagination: { page: 1, pages: 1, total: 2 }
      };
      
      setNotifications(mockData.notifications);
      setUnreadCount(mockData.unreadCount);
      setPagination(mockData.pagination);
      setError(null);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err.message || 'Failed to fetch notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  // TEMPORARY: Mock functions
  const markAsRead = async (id) => {
    setNotifications(prev => 
      prev.map(n => n._id === id ? { ...n, isRead: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = async () => {
    setNotifications(prev => 
      prev.map(n => ({ ...n, isRead: true }))
    );
    setUnreadCount(0);
  };

  const archiveNotification = async (id) => {
    setNotifications(prev => prev.filter(n => n._id !== id));
  };

  const deleteNotification = async (id) => {
    setNotifications(prev => prev.filter(n => n._id !== id));
    const deletedNotif = notifications.find(n => n._id === id);
    if (deletedNotif?.isRead === false) {
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  };

  const clearAllRead = async () => {
    setNotifications(prev => prev.filter(n => !n.isRead));
  };

  const getNotificationStats = async () => {
    return {
      byType: [
        { _id: 'success', count: 1 },
        { _id: 'info', count: 1 }
      ],
      unreadByCategory: [],
      totalUnread: unreadCount
    };
  };

  // TEMPORARY: Disable WebSocket
  // useEffect(() => {
  //   if (!user) return;
  //   // WebSocket code here...
  // }, [user]);

  // Initial load
  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user, fetchNotifications]);

  const value = {
    notifications,
    loading,
    error,
    unreadCount,
    pagination,
    filters,
    setFilters,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    deleteNotification,
    clearAllRead,
    getNotificationStats
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};