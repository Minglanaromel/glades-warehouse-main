// components/Notifications/NotificationsPage.jsx - COMPLETE FIXED VERSION
import React, { useState, useEffect } from 'react';
import {
  BellIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  InformationCircleIcon,
  ClockIcon,
  TrashIcon,
  CheckIcon,
  FunnelIcon,
  XMarkIcon,
  DocumentTextIcon,
  CalendarIcon,
  UserIcon,
  BuildingOfficeIcon,
  ArrowLeftIcon,
  Cog6ToothIcon,
  UsersIcon,
  ArrowTrendingUpIcon,
  TruckIcon,
  ChartBarIcon,
  CubeIcon,
  ArrowRightIcon,
  WrenchScrewdriverIcon,
  ArchiveBoxIcon
} from '@heroicons/react/24/outline';
import { formatDistanceToNow, format } from 'date-fns';
import { useNotifications } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';

const NotificationsPage = () => {
  const {
    notifications,
    loading,
    error,
    unreadCount,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    archiveNotification,
    deleteNotification,
    clearAllRead,
    getNotificationStats
  } = useNotifications();

  const { user } = useAuth();
  const [filter, setFilter] = useState('all');
  const [selectedNotification, setSelectedNotification] = useState(null);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [stats, setStats] = useState(null);

  // Load notifications on mount
  useEffect(() => {
    fetchNotifications();
    loadStats();
  }, []);

  const loadStats = async () => {
    const statsData = await getNotificationStats();
    if (statsData) {
      setStats(statsData);
    }
  };

  // Helper function to format time safely
  const formatTimeAgo = (date) => {
    if (!date) return '';
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch (error) {
      return 'recently';
    }
  };

  // Helper function to format date safely
  const formatDate = (date, dateFormat = 'MMMM d, yyyy') => {
    if (!date) return '';
    try {
      return format(new Date(date), dateFormat);
    } catch (error) {
      return 'Invalid date';
    }
  };

  const handleNotificationClick = async (notification) => {
    setSelectedNotification(notification);
    setNoteContent('');
    if (!notification.isRead) {
      await markAsRead(notification._id);
    }
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const handleDeleteNotification = async (id) => {
    await deleteNotification(id);
    if (selectedNotification?._id === id) {
      setSelectedNotification(null);
      setShowNoteModal(false);
    }
  };

  const handleClearAllRead = async () => {
    if (window.confirm('Are you sure you want to delete all read notifications?')) {
      await clearAllRead();
    }
  };

  const handleArchiveNotification = async (id) => {
    await archiveNotification(id);
    if (selectedNotification?._id === id) {
      setSelectedNotification(null);
    }
  };

  const handleAddNote = async () => {
    if (noteContent.trim()) {
      // TODO: Implement save note to backend
      console.log('Note added:', noteContent);
      alert(`Note added: ${noteContent}`);
      setNoteContent('');
      setShowNoteModal(false);
    }
  };

  // Filter notifications
  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'read') return n.isRead;
    return true;
  });

  // Get icon component based on type and category
  const getNotificationIcon = (notification) => {
    const icons = {
      success: CheckCircleIcon,
      warning: ExclamationCircleIcon,
      error: ExclamationCircleIcon,
      info: InformationCircleIcon,
      alert: ExclamationCircleIcon,
      reminder: ClockIcon
    };
    
    const categoryIcons = {
      stock: CubeIcon,
      order: TruckIcon,
      production: Cog6ToothIcon,
      maintenance: WrenchScrewdriverIcon,
      system: InformationCircleIcon,
      attendance: UserIcon,
      message: BellIcon
    };

    if (categoryIcons[notification.category]) {
      return categoryIcons[notification.category];
    }
    return icons[notification.type] || BellIcon;
  };

  const getIconColor = (notification) => {
    const colors = {
      success: 'text-green-600',
      warning: 'text-red-600',
      error: 'text-red-600',
      info: 'text-blue-600',
      alert: 'text-orange-600',
      reminder: 'text-purple-600'
    };
    
    const categoryColors = {
      stock: 'text-yellow-600',
      order: 'text-green-600',
      production: 'text-blue-600',
      maintenance: 'text-orange-600',
      system: 'text-gray-600',
      attendance: 'text-teal-600',
      message: 'text-indigo-600'
    };

    if (notification.priority === 'urgent') return 'text-red-600';
    if (notification.priority === 'high') return 'text-orange-600';
    
    return categoryColors[notification.category] || colors[notification.type] || 'text-gray-600';
  };

  const getBgColor = (notification) => {
    if (notification.priority === 'urgent') return 'bg-red-100';
    if (notification.priority === 'high') return 'bg-orange-100';
    
    const colors = {
      success: 'bg-green-100',
      warning: 'bg-red-100',
      error: 'bg-red-100',
      info: 'bg-blue-100',
      alert: 'bg-orange-100',
      reminder: 'bg-purple-100'
    };
    
    const categoryColors = {
      stock: 'bg-yellow-100',
      order: 'bg-green-100',
      production: 'bg-blue-100',
      maintenance: 'bg-orange-100',
      system: 'bg-gray-100',
      attendance: 'bg-teal-100',
      message: 'bg-indigo-100'
    };

    return categoryColors[notification.category] || colors[notification.type] || 'bg-gray-100';
  };

  if (loading && notifications.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading notifications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white p-6 rounded-lg shadow-lg">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center space-x-3">
            <BellIcon className="h-8 w-8" />
            <div>
              <h1 className="text-2xl font-bold">Notifications</h1>
              <p className="text-blue-100 mt-1">
                {unreadCount > 0 
                  ? `You have ${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` 
                  : 'No unread notifications'}
              </p>
            </div>
          </div>
          <div className="flex space-x-2">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="px-4 py-2 bg-white text-blue-900 rounded-lg hover:bg-blue-50 text-sm font-medium flex items-center transition"
              >
                <CheckIcon className="h-4 w-4 mr-2" />
                Mark all as read
              </button>
            )}
            <button
              onClick={handleClearAllRead}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium flex items-center transition"
            >
              <TrashIcon className="h-4 w-4 mr-2" />
              Clear read
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex items-center space-x-4 flex-wrap gap-2">
          <FunnelIcon className="h-5 w-5 text-gray-400" />
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition ${
              filter === 'all' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition ${
              filter === 'unread' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setFilter('read')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition ${
              filter === 'read' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Read ({notifications.length - unreadCount})
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      {stats && (
        <div className="bg-white rounded-lg shadow p-4">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {stats.byType?.map((stat) => (
              <div key={stat._id} className="text-center">
                <p className="text-2xl font-bold text-gray-900">{stat.count}</p>
                <p className="text-xs text-gray-500 capitalize">{stat._id}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-red-600">{error}</p>
          <button 
            onClick={fetchNotifications}
            className="mt-2 text-sm text-red-700 hover:text-red-800 font-medium"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Main Content - Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notifications List - Left Column */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow overflow-hidden h-[calc(100vh-400px)] overflow-y-auto">
          {filteredNotifications.length === 0 ? (
            <div className="p-12 text-center">
              <BellIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900">No notifications</h3>
              <p className="text-gray-500 mt-1">
                {filter === 'unread' 
                  ? 'You have no unread notifications' 
                  : filter === 'read'
                  ? 'No read notifications'
                  : 'No notifications to display'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {filteredNotifications.map((notification) => {
                const Icon = getNotificationIcon(notification);
                const iconColor = getIconColor(notification);
                const bgColor = getBgColor(notification);
                
                return (
                  <div
                    key={notification._id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${
                      !notification.isRead ? 'bg-blue-50/50' : ''
                    } ${selectedNotification?._id === notification._id ? 'border-l-4 border-blue-600 bg-blue-50' : ''}`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`p-2 rounded-full ${bgColor} ${iconColor} flex-shrink-0`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                          <h3 className="text-sm font-semibold text-gray-900 truncate">
                            {notification.title}
                          </h3>
                          {!notification.isRead && (
                            <span className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0"></span>
                          )}
                        </div>
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                          {notification.message}
                        </p>
                        <div className="flex items-center mt-2 text-xs flex-wrap gap-2">
                          <span className="text-gray-400">
                            {formatTimeAgo(notification.createdAt)}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                            notification.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                            notification.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                            notification.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {notification.priority || 'medium'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-full text-xs bg-gray-100 text-gray-800 capitalize">
                            {notification.category}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Notification Details - Right Column */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow overflow-hidden h-[calc(100vh-400px)] overflow-y-auto">
          {selectedNotification ? (
            <div className="p-6">
              <button 
                onClick={() => setSelectedNotification(null)}
                className="lg:hidden flex items-center text-sm text-gray-600 mb-4 hover:text-gray-900"
              >
                <ArrowLeftIcon className="h-4 w-4 mr-1" />
                Back to notifications
              </button>

              {/* Notification Header */}
              <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
                <div className="flex items-center space-x-4">
                  <div className={`p-4 rounded-full ${getBgColor(selectedNotification)} ${getIconColor(selectedNotification)}`}>
                    {React.createElement(getNotificationIcon(selectedNotification), { className: "h-8 w-8" })}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">{selectedNotification.title}</h2>
                    <p className="text-gray-600 mt-1">{selectedNotification.message}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleArchiveNotification(selectedNotification._id)}
                    className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    title="Archive"
                  >
                    <ArchiveBoxIcon className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => handleDeleteNotification(selectedNotification._id)}
                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Delete"
                  >
                    <TrashIcon className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Metadata */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Received</p>
                    <p className="text-sm font-medium text-gray-900">
                      {formatDate(selectedNotification.createdAt, 'MMMM d, yyyy')}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatDate(selectedNotification.createdAt, 'h:mm:ss a')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Category</p>
                    <p className="text-sm font-medium text-gray-900 capitalize mt-1">
                      {selectedNotification.category}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Priority</p>
                    <span className={`inline-block mt-1 px-2 py-1 rounded-full text-xs capitalize ${
                      selectedNotification.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                      selectedNotification.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                      selectedNotification.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedNotification.priority || 'medium'}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Status</p>
                    <p className="text-sm font-medium text-gray-900">
                      {selectedNotification.isRead ? 'Read' : 'Unread'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Link Button */}
              {selectedNotification.link && (
                <div className="mb-6">
                  <a
                    href={selectedNotification.link}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                  >
                    {selectedNotification.linkText || 'View Details'}
                    <ArrowRightIcon className="h-4 w-4 ml-2" />
                  </a>
                </div>
              )}

              {/* Metadata Content */}
              {selectedNotification.metadata && Object.keys(selectedNotification.metadata).length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Additional Information</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="space-y-3">
                      {Object.entries(selectedNotification.metadata).map(([key, value]) => (
                        <DetailRow key={key} label={key.replace(/([A-Z])/g, ' $1').trim()} value={String(value)} />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Notes Section */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Notes</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <textarea
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Add a note about this notification..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows="3"
                  />
                  <div className="flex justify-end mt-3">
                    <button
                      onClick={handleAddNote}
                      disabled={!noteContent.trim()}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      Add Note
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center p-12">
              <div className="text-center">
                <BellIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900">Select a notification</h3>
                <p className="text-gray-500 mt-1">
                  Click on a notification from the list to view details
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-sm text-gray-500 py-4">
        GLADES INTERNATIONAL CORPORATION © {new Date().getFullYear()} • Notification Center
      </div>
    </div>
  );
};

// Helper component for detail rows
const DetailRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start py-2">
    {Icon && <Icon className="h-5 w-5 text-gray-400 mr-3 flex-shrink-0" />}
    <div className="flex-1">
      <span className="text-xs text-gray-500 block">{label}</span>
      <span className="text-sm text-gray-900 font-medium">{value || '—'}</span>
    </div>
  </div>
);

export default NotificationsPage;