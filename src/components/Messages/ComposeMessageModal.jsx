// components/Messages/ComposeMessageModal.jsx
import React, { useState, useEffect } from 'react';
import { XMarkIcon, PaperClipIcon, PaperAirplaneIcon, UserIcon } from '@heroicons/react/24/outline';

const ComposeMessageModal = ({ onClose, onSend, users = [], currentUserId }) => {
  const [formData, setFormData] = useState({
    recipientId: '',
    recipientName: '',
    subject: '',
    content: '',
    priority: 'medium',
    category: 'work'
  });
  
  const [errors, setErrors] = useState({});
  const [isSending, setIsSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Filter users based on search
  const filteredUsers = users.filter(user => 
    user._id !== currentUserId &&
    (user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
     user.email?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.recipientId) {
      newErrors.recipient = 'Please select a recipient';
    }
    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    }
    if (!formData.content.trim()) {
      newErrors.content = 'Message content is required';
    }
    if (formData.content.trim().length < 5) {
      newErrors.content = 'Message must be at least 5 characters';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSelectUser = (user) => {
    setFormData({
      ...formData,
      recipientId: user._id,
      recipientName: user.name
    });
    setSearchTerm(user.name);
    setShowUserDropdown(false);
    setErrors({ ...errors, recipient: '' });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    // Clear error for this field
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const handleRecipientChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setFormData({ ...formData, recipientId: '', recipientName: '' });
    setShowUserDropdown(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSending(true);
    
    try {
      const messageData = {
        recipientId: formData.recipientId,
        subject: formData.subject.trim(),
        content: formData.content.trim(),
        priority: formData.priority,
        category: formData.category
      };
      
      await onSend(messageData);
      onClose();
    } catch (error) {
      console.error('Error sending message:', error);
      setErrors({ submit: error.response?.data?.message || 'Failed to send message. Please try again.' });
    } finally {
      setIsSending(false);
    }
  };

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.recipient-container')) {
        setShowUserDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-900 to-blue-700 text-white flex justify-between items-center">
          <h2 className="text-xl font-semibold">Compose New Message</h2>
          <button 
            onClick={onClose} 
            className="p-1 hover:bg-blue-800 rounded-full transition"
            disabled={isSending}
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          <div className="space-y-4">
            {/* To Field with User Search */}
            <div className="recipient-container">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                To <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="relative">
                  <UserIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={handleRecipientChange}
                    onFocus={() => setShowUserDropdown(true)}
                    className={`w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                      errors.recipient ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Search user by name or email..."
                    disabled={isSending}
                  />
                </div>
                
                {/* User Dropdown */}
                {showUserDropdown && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map(user => (
                        <button
                          key={user._id}
                          type="button"
                          onClick={() => handleSelectUser(user)}
                          className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center space-x-3"
                        >
                          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-blue-800 flex items-center justify-center text-white font-bold text-xs">
                            {user.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{user.name}</p>
                            <p className="text-xs text-gray-500">{user.email}</p>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-sm text-gray-500">
                        No users found
                      </div>
                    )}
                  </div>
                )}
              </div>
              {errors.recipient && (
                <p className="mt-1 text-xs text-red-500">{errors.recipient}</p>
              )}
            </div>

            {/* Selected Recipient Display */}
            {formData.recipientName && (
              <div className="flex items-center space-x-2 p-2 bg-blue-50 rounded-lg">
                <span className="text-xs font-medium text-blue-600">To:</span>
                <span className="text-sm text-gray-700">{formData.recipientName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, recipientId: '', recipientName: '' });
                    setSearchTerm('');
                  }}
                  className="ml-auto text-gray-400 hover:text-red-500"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Subject */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Subject <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleInputChange}
                className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.subject ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Enter message subject"
                disabled={isSending}
              />
              {errors.subject && (
                <p className="mt-1 text-xs text-red-500">{errors.subject}</p>
              )}
            </div>

            {/* Priority and Category */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500"
                  disabled={isSending}
                >
                  <option value="low">🔵 Low</option>
                  <option value="medium">🟡 Medium</option>
                  <option value="high">🔴 High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500"
                  disabled={isSending}
                >
                  <option value="work">💼 Work</option>
                  <option value="personal">👤 Personal</option>
                  <option value="social">🎉 Social</option>
                  <option value="system">⚙️ System</option>
                </select>
              </div>
            </div>

            {/* Message Content */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Message <span className="text-red-500">*</span>
              </label>
              <textarea
                name="content"
                rows={6}
                value={formData.content}
                onChange={handleInputChange}
                className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                  errors.content ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Type your message here..."
                disabled={isSending}
              />
              {errors.content && (
                <p className="mt-1 text-xs text-red-500">{errors.content}</p>
              )}
              {formData.content && !errors.content && (
                <p className="mt-1 text-xs text-gray-400">
                  {formData.content.length} characters
                </p>
              )}
            </div>

            {/* Attachment (Optional) */}
            <div>
              <button
                type="button"
                className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition"
                disabled={isSending}
              >
                <PaperClipIcon className="h-4 w-4 mr-1" />
                Attach files (coming soon)
              </button>
            </div>
          </div>

          {/* Submit Error */}
          {errors.submit && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{errors.submit}</p>
            </div>
          )}

          {/* Buttons */}
          <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm transition"
              disabled={isSending}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Sending...
                </>
              ) : (
                <>
                  <PaperAirplaneIcon className="h-4 w-4 mr-2" />
                  Send Message
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ComposeMessageModal;