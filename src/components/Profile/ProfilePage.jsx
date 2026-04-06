// src/components/Profile/ProfilePage.jsx - NO POPUP, NO PROFILE PICTURE
import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  EnvelopeIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  UserIcon,
  KeyIcon
} from '@heroicons/react/24/outline';

const ProfilePage = () => {
  const { user, updateProfile, changePassword, forceRefresh } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    department: '',
    location: ''
  });
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Load user data
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        department: user.department || '',
        location: user.location || ''
      });
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Diretso save - walang popup message
  const handleSave = async () => {
    try {
      setIsSaving(true);
      
      const updateData = {
        name: formData.name,
        phone: formData.phone,
        department: formData.department,
        location: formData.location
      };
      
      const result = await updateProfile(updateData);
      
      if (result && result.success) {
        setIsEditing(false);
        forceRefresh(); // Update sidebar
        // WALA NG TOAST MESSAGE - diretso lang
      }
      
    } catch (error) {
      console.error('Save error:', error);
      // Silent fail - walang error message
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      // Silent fail - walang error message
      setIsSaving(false);
      return;
    }
    
    if (passwordData.newPassword.length < 6) {
      setIsSaving(false);
      return;
    }
    
    try {
      setIsSaving(true);
      
      const result = await changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      
      if (result && result.success) {
        setIsChangingPassword(false);
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        // WALA NG TOAST MESSAGE
      }
      
    } catch (error) {
      console.error('Password error:', error);
      // Silent fail
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        department: user.department || '',
        location: user.location || ''
      });
    }
    setIsEditing(false);
  };

  const handleCancelPassword = () => {
    setIsChangingPassword(false);
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header - Simple */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-700 text-white p-6 rounded-lg shadow-lg">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">Profile</h1>
            <p className="text-blue-100 mt-1">Manage your personal information</p>
          </div>
          <div className="flex space-x-2">
            {!isEditing && !isChangingPassword && (
              <>
                <button
                  onClick={() => setIsChangingPassword(true)}
                  className="flex items-center px-4 py-2 bg-white/20 text-white rounded-lg hover:bg-white/30 transition"
                >
                  <KeyIcon className="h-5 w-5 mr-2" />
                  Change Password
                </button>
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center px-4 py-2 bg-white text-blue-900 rounded-lg hover:bg-blue-50 transition"
                >
                  <PencilIcon className="h-5 w-5 mr-2" />
                  Edit
                </button>
              </>
            )}
            {(isEditing || isChangingPassword) && (
              <>
                <button
                  onClick={isEditing ? handleSave : handleChangePassword}
                  disabled={isSaving}
                  className="flex items-center px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition disabled:opacity-50"
                >
                  {isSaving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : (
                    <CheckIcon className="h-5 w-5 mr-2" />
                  )}
                  Save
                </button>
                <button
                  onClick={isEditing ? handleCancel : handleCancelPassword}
                  disabled={isSaving}
                  className="flex items-center px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
                >
                  <XMarkIcon className="h-5 w-5 mr-2" />
                  Cancel
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Employee ID Display */}
      <div className="bg-white rounded-lg shadow-lg p-4 border border-gray-200">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500">Employee ID</p>
            <p className="text-lg font-bold text-gray-800">GLD-2024-001</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Role</p>
            <p className="text-md font-semibold text-blue-600 capitalize">{user?.role || 'User'}</p>
          </div>
        </div>
      </div>

      {/* Profile Form - No Profile Picture */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        {!isEditing && !isChangingPassword ? (
          // View Mode
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 block">Full Name</label>
                <p className="text-sm text-gray-900 font-medium">{formData.name || 'Not set'}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500 block">Email</label>
                <p className="text-sm text-gray-900">{formData.email}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500 block">Phone</label>
                <p className="text-sm text-gray-900">{formData.phone || 'Not set'}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500 block">Department</label>
                <p className="text-sm text-gray-900">{formData.department || 'Not set'}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500 block">Location</label>
                <p className="text-sm text-gray-900">{formData.location || 'Not set'}</p>
              </div>
            </div>
          </div>
        ) : isEditing ? (
          // Edit Mode
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 block">Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  disabled
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500"
                />
                <p className="text-[10px] text-gray-400 mt-1">Email cannot be changed</p>
              </div>
              <div>
                <label className="text-xs text-gray-500 block">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="+63 XXX XXX XXXX"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block">Department</label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Production, Maintenance"
                />
              </div>
              <div>
                <label className="text-xs text-gray-500 block">Location</label>
                <select
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Location</option>
                  <option value="Plant 1 - Main Office">Plant 1 - Main Office</option>
                  <option value="Plant 1 - Production Area">Plant 1 - Production Area</option>
                  <option value="Plant 2 - Main Office">Plant 2 - Main Office</option>
                  <option value="Plant 2 - Production Area">Plant 2 - Production Area</option>
                </select>
              </div>
            </div>
          </div>
        ) : (
          // Change Password Mode
          <div className="space-y-4 max-w-md">
            <div>
              <label className="text-xs text-gray-500 block">Current Password</label>
              <input
                type="password"
                name="currentPassword"
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter current password"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block">New Password</label>
              <input
                type="password"
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Min. 6 characters"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 block">Confirm New Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Confirm new password"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;