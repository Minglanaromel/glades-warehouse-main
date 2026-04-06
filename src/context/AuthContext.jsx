// src/context/AuthContext.jsx - COMPLETE FIXED VERSION
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Load user from localStorage on initial load
  useEffect(() => {
    const loadUser = async () => {
      try {
        const token = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');
        
        if (token && storedUser) {
          // Set token in axios defaults
          api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          
          try {
            // Try to fetch fresh profile from backend
            const response = await api.get('/auth/profile');
            let userData = response.data;
            if (response.data.user) {
              userData = response.data.user;
            }
            console.log('✅ User loaded from backend:', userData);
            setUser(userData);
            localStorage.setItem('user', JSON.stringify(userData));
          } catch (err) {
            // If profile fetch fails, use stored user
            console.warn('⚠️ Could not fetch profile, using stored user');
            const parsedUser = JSON.parse(storedUser);
            setUser(parsedUser);
            
            // If it's a 401 error, clear invalid data
            if (err.response?.status === 401) {
              console.log('🔒 Token invalid, clearing auth data');
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              delete api.defaults.headers.common['Authorization'];
              setUser(null);
            }
          }
        }
      } catch (error) {
        console.error('Failed to load user:', error);
      } finally {
        setLoading(false);
      }
    };
    
    loadUser();
  }, []);

  // Login function
  const login = async (credentials) => {
    try {
      const response = await api.post('/auth/login', {
        email: credentials.email,
        password: credentials.password
      });
      
      let userData = response.data;
      let token = response.data.token;
      
      if (response.data.user) {
        userData = response.data.user;
        token = response.data.token;
      }
      
      // Store token and user
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(userData));
      
      // Set token in axios defaults
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      setUser(userData);
      setRefreshTrigger(prev => prev + 1);
      toast.success(`Welcome back, ${userData.username || userData.name || userData.email}!`);
      
      return { success: true, user: userData };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Login failed';
      toast.error(errorMessage);
      throw error;
    }
  };

  // ============ REGISTER FUNCTION - FIXED ============
  const register = async (userData) => {
    try {
      console.log('📝 Registering user with data:', userData);
      
      const response = await api.post('/auth/register', {
        username: userData.username,  // FIXED: changed from 'name' to 'username'
        email: userData.email,
        password: userData.password,
        role: userData.role || 'user',
        department: userData.department || ''
      });
      
      console.log('✅ Registration response:', response.data);
      
      let registeredUser = response.data;
      let token = response.data.token;
      
      if (response.data.user) {
        registeredUser = response.data.user;
        token = response.data.token;
      }
      
      if (token) {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(registeredUser));
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        setUser(registeredUser);
        setRefreshTrigger(prev => prev + 1);
        toast.success(`Welcome, ${registeredUser.username || registeredUser.name}!`);
      } else {
        toast.success('Registration successful! Please login.');
      }
      
      return { success: true, user: registeredUser };
    } catch (error) {
      console.error('❌ Registration error:', error.response?.data);
      const errorMessage = error.response?.data?.message || 'Registration failed';
      toast.error(errorMessage);
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    try {
      // Clear all auth data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      delete api.defaults.headers.common['Authorization'];
      setUser(null);
      setRefreshTrigger(prev => prev + 1);
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // ============ UPDATE PROFILE FUNCTION ============
  const updateProfile = async (profileData) => {
    try {
      console.log('🟡 Updating profile with:', profileData);
      
      // Make API call to update profile
      const response = await api.put('/auth/profile', profileData);
      console.log('🟢 Update response:', response.data);
      
      // Extract updated user data
      let updatedUser = response.data;
      if (response.data.user) {
        updatedUser = response.data.user;
      }
      
      // Merge with existing user data to preserve any fields not returned
      updatedUser = {
        ...user,
        ...updatedUser,
        username: profileData.username || updatedUser.username || user?.username,
        name: profileData.name || updatedUser.name || user?.name,
        role: profileData.role || updatedUser.role || user?.role,
        email: profileData.email || updatedUser.email || user?.email,
        department: profileData.department || updatedUser.department || user?.department
      };
      
      console.log('🔵 Final updated user:', updatedUser);
      
      // Update localStorage
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      // Update user state - this will trigger re-render in all components
      setUser(updatedUser);
      setRefreshTrigger(prev => prev + 1);
      
      toast.success('Profile updated successfully!');
      
      return { success: true, user: updatedUser };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Update failed';
      toast.error(errorMessage);
      console.error('🔴 Update error:', error);
      throw error;
    }
  };

  // ============ CHANGE PASSWORD FUNCTION ============
  const changePassword = async (passwordData) => {
    try {
      const response = await api.put('/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      
      toast.success('Password changed successfully!');
      return { success: true };
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Failed to change password';
      toast.error(errorMessage);
      throw error;
    }
  };

  // Force refresh function - useful after profile updates
  const forceRefresh = useCallback(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setRefreshTrigger(prev => prev + 1);
      console.log('🔄 Force refresh triggered, user:', parsedUser);
    }
  }, []);

  // Reload user from backend
  const reloadUser = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      
      const response = await api.get('/auth/profile');
      let userData = response.data;
      if (response.data.user) {
        userData = response.data.user;
      }
      
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
      setRefreshTrigger(prev => prev + 1);
      console.log('🔄 User reloaded from backend:', userData);
      
      return userData;
    } catch (error) {
      console.error('Failed to reload user:', error);
      return null;
    }
  }, []);

  // Check if token is valid
  const isTokenValid = useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token) return false;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expirationTime = payload.exp * 1000;
      return Date.now() < expirationTime;
    } catch (e) {
      return true;
    }
  }, []);

  // Get user initials for avatar
  const getUserInitials = useCallback(() => {
    if (!user) return '?';
    // Try username first, then name, then email
    const displayName = user.username || user.name || user.email;
    if (displayName) {
      const parts = displayName.split(' ');
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return displayName.substring(0, 2).toUpperCase();
    }
    return 'U';
  }, [user]);

  // Get full name or username or email
  const getUserDisplayName = useCallback(() => {
    if (!user) return 'User';
    if (user.username) return user.username;
    if (user.name) return user.name;
    if (user.email) return user.email.split('@')[0];
    return 'User';
  }, [user]);

  // Get user role badge color
  const getUserRoleColor = useCallback(() => {
    if (!user) return 'bg-gray-500';
    switch (user.role) {
      case 'admin':
        return 'bg-red-500';
      case 'manager':
        return 'bg-blue-500';
      case 'supervisor':
        return 'bg-green-500';
      default:
        return 'bg-gray-500';
    }
  }, [user]);

  const value = {
    // State
    user,
    loading,
    refreshTrigger,
    
    // User info helpers
    getUserInitials,
    getUserDisplayName,
    getUserRoleColor,
    
    // Auth functions
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    forceRefresh,
    reloadUser,
    
    // Checkers
    isAuthenticated: !!user && isTokenValid(),
    isAdmin: user?.role === 'admin',
    isManager: user?.role === 'manager',
    isSupervisor: user?.role === 'supervisor',
    hasRole: (roles) => {
      if (!user) return false;
      if (Array.isArray(roles)) {
        return roles.includes(user.role);
      }
      return user.role === roles;
    }
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;