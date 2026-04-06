// context/MessageContext.jsx
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';

const MessageContext = createContext();

export const useMessages = () => {
  const context = useContext(MessageContext);
  if (!context) {
    throw new Error('useMessages must be used within a MessageProvider');
  }
  return context;
};

export const MessageProvider = ({ children }) => {
  // State declarations
  const [messages, setMessages] = useState([]);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [composeModal, setComposeModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Load messages from localStorage on mount
  useEffect(() => {
    loadMessagesFromStorage();
  }, []);

  const loadMessagesFromStorage = () => {
    setLoading(true);
    try {
      const storedMessages = localStorage.getItem('glades_messages');
      if (storedMessages) {
        setMessages(JSON.parse(storedMessages));
      } else {
        // Default sample messages
        const defaultMessages = [
          {
            _id: '1',
            from: { _id: 'user1', name: 'John Santos', avatar: 'JS' },
            to: 'currentUser',
            subject: 'Production Schedule Update',
            content: 'Please review the updated production schedule for next week. We have made some adjustments to accommodate the new orders. Let me know if you have any questions.',
            category: 'work',
            priority: 'high',
            read: false,
            createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            archived: false
          },
          {
            _id: '2',
            from: { _id: 'user2', name: 'Maria Cruz', avatar: 'MC' },
            to: 'currentUser',
            subject: 'Quality Report - Plant 2',
            content: 'The quality report for Plant 2 shows improvement in defect rates. We are now at 98.5% quality rate. Great job team!',
            category: 'work',
            priority: 'medium',
            read: true,
            createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            archived: false
          },
          {
            _id: '3',
            from: { _id: 'user3', name: 'HR Department', avatar: 'HR' },
            to: 'currentUser',
            subject: 'Team Building Activity',
            content: 'We are organizing a team building activity on Friday at 3 PM at the main conference room. Please confirm your attendance.',
            category: 'social',
            priority: 'low',
            read: false,
            createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
            archived: false
          },
          {
            _id: '4',
            from: { _id: 'user4', name: 'Maintenance Team', avatar: 'MT' },
            to: 'currentUser',
            subject: 'Equipment Maintenance Schedule',
            content: 'Scheduled maintenance for Plant 1 equipment will be on Saturday. Please ensure all machines are properly shut down by Friday end of shift.',
            category: 'work',
            priority: 'high',
            read: true,
            createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            archived: false
          },
          {
            _id: '5',
            from: { _id: 'user5', name: 'Admin', avatar: 'AD' },
            to: 'currentUser',
            subject: 'System Update Notification',
            content: 'The system will be undergoing maintenance on Sunday from 2 AM to 4 AM. Please save all your work before logging out on Saturday.',
            category: 'system',
            priority: 'medium',
            read: false,
            createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
            archived: false
          }
        ];
        setMessages(defaultMessages);
        localStorage.setItem('glades_messages', JSON.stringify(defaultMessages));
      }
    } catch (err) {
      console.error('Error loading messages:', err);
      setError('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  // Save messages to localStorage whenever they change
  const saveMessagesToStorage = useCallback((newMessages) => {
    try {
      localStorage.setItem('glades_messages', JSON.stringify(newMessages));
    } catch (err) {
      console.error('Error saving messages:', err);
    }
  }, []);

  // Mark message as read
  const markAsRead = useCallback((messageId) => {
    setMessages(prevMessages => {
      const updatedMessages = prevMessages.map(msg =>
        msg._id === messageId ? { ...msg, read: true } : msg
      );
      saveMessagesToStorage(updatedMessages);
      return updatedMessages;
    });
  }, [saveMessagesToStorage]);

  // Delete message
  const deleteMessage = useCallback((messageId) => {
    setMessages(prevMessages => {
      const updatedMessages = prevMessages.filter(msg => msg._id !== messageId);
      saveMessagesToStorage(updatedMessages);
      return updatedMessages;
    });
    
    if (selectedMessage?._id === messageId) {
      setSelectedMessage(null);
      setShowMessageModal(false);
    }
  }, [selectedMessage, saveMessagesToStorage]);

  // Archive message
  const archiveMessage = useCallback((messageId) => {
    setMessages(prevMessages => {
      const updatedMessages = prevMessages.map(msg =>
        msg._id === messageId ? { ...msg, archived: true } : msg
      );
      saveMessagesToStorage(updatedMessages);
      return updatedMessages;
    });
    
    if (selectedMessage?._id === messageId) {
      setShowMessageModal(false);
      setSelectedMessage(null);
    }
  }, [selectedMessage, saveMessagesToStorage]);

  // Send new message
  const sendMessage = useCallback((newMessage) => {
    const message = {
      _id: Date.now().toString(),
      from: { _id: 'currentUser', name: 'You', avatar: 'YO' },
      to: newMessage.recipientId || 'user1',
      subject: newMessage.subject,
      content: newMessage.content,
      category: newMessage.category || 'work',
      priority: newMessage.priority || 'medium',
      read: true,
      createdAt: new Date().toISOString(),
      archived: false
    };
    
    setMessages(prevMessages => {
      const updatedMessages = [message, ...prevMessages];
      saveMessagesToStorage(updatedMessages);
      return updatedMessages;
    });
    
    // Close compose modal
    setComposeModal(false);
    
    // Show success notification
    return message;
  }, [saveMessagesToStorage]);

  // Filter messages based on search and category
  const getFilteredMessages = useCallback(() => {
    let filtered = messages.filter(msg => !msg.archived);
    
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(msg =>
        msg.subject?.toLowerCase().includes(query) ||
        msg.from?.name?.toLowerCase().includes(query) ||
        msg.content?.toLowerCase().includes(query)
      );
    }
    
    // Apply category filter
    if (filterCategory !== 'all') {
      filtered = filtered.filter(msg => msg.category === filterCategory);
    }
    
    // Sort by date (newest first)
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    return filtered;
  }, [messages, searchQuery, filterCategory]);

  // Get unread count
  const getUnreadCount = useCallback(() => {
    return messages.filter(msg => !msg.read && !msg.archived).length;
  }, [messages]);

  // Clear all messages
  const clearAllMessages = useCallback(() => {
    if (window.confirm('Are you sure you want to clear all messages? This cannot be undone.')) {
      setMessages([]);
      saveMessagesToStorage([]);
      setSelectedMessage(null);
      setShowMessageModal(false);
    }
  }, [saveMessagesToStorage]);

  const value = {
    // State
    messages: getFilteredMessages(),
    allMessages: messages,
    selectedMessage,
    setSelectedMessage,
    showMessageModal,
    setShowMessageModal,
    composeModal,
    setComposeModal,
    searchQuery,
    setSearchQuery,
    filterCategory,
    setFilterCategory,
    loading,
    error,
    unreadCount: getUnreadCount(),
    
    // Functions
    markAsRead,
    deleteMessage,
    archiveMessage,
    sendMessage,
    clearAllMessages,
    refreshMessages: loadMessagesFromStorage
  };

  return (
    <MessageContext.Provider value={value}>
      {children}
    </MessageContext.Provider>
  );
};