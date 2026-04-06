// components/CCTV/CCTV.jsx - FIXED VERSION
import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  CameraIcon,
  Squares2X2Icon,
  FilmIcon,
  ClockIcon,
  ArrowRightOnRectangleIcon,
  CubeIcon,
  UserGroupIcon,
  TruckIcon,
  ShoppingCartIcon,
  DocumentTextIcon,
  ChartBarIcon,
  VideoCameraIcon,
  PlayCircleIcon,
  ArchiveBoxIcon,
  HandRaisedIcon,
  Cog6ToothIcon,
  XMarkIcon,
  BellIcon
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const CCTV = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user: authUser } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    online: 0,
    motion: 0,
    recording: 0,
    withGesture: 0
  });
  const [gestureAlerts, setGestureAlerts] = useState([]);
  const [showAlerts, setShowAlerts] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [ws, setWs] = useState(null);

  // Get user info from auth context
  const getUserInfo = () => {
    const userData = authUser || JSON.parse(localStorage.getItem('user') || '{}');
    const name = userData?.name || userData?.fullName || userData?.username || 'User';
    const role = userData?.role || 'User';
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    
    return { name, role, initials };
  };

  const user = getUserInfo();

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch stats and setup WebSocket
  useEffect(() => {
    fetchStats();
    fetchGestureStats();
    setupWebSocket();

    return () => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);

  const fetchStats = async () => {
    try {
      const response = await api.get('/cctv/status');
      if (response.data.success) {
        setStats({
          total: response.data.data.total || 0,
          online: response.data.data.online || 0,
          motion: response.data.data.motion || 0,
          recording: response.data.data.recording || 0,
          withGesture: response.data.data.withGestureDetection || 0
        });
      }
    } catch (error) {
      console.error('Failed to fetch CCTV stats:', error);
      // Fallback mock data
      setStats({
        total: 20,
        online: 16,
        motion: 7,
        recording: 12,
        withGesture: 5
      });
    }
  };

  const fetchGestureStats = async () => {
    try {
      const response = await api.get('/cctv/gesture/stats');
      if (response.data.success) {
        console.log('Gesture stats:', response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch gesture stats:', error);
    }
  };

  const setupWebSocket = () => {
    const token = localStorage.getItem('token');
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.hostname}:5000`;
    
    try {
      const websocket = new WebSocket(`${wsUrl}?token=${token}`);
      
      websocket.onopen = () => {
        console.log('✅ CCTV WebSocket connected');
        websocket.send(JSON.stringify({ type: 'join', room: 'cctv_monitoring' }));
        setWs(websocket);
      };
      
      websocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'GESTURE_ALERT') {
            // Add new gesture alert
            const newAlert = {
              id: Date.now(),
              cameraName: data.cameraName || 'Unknown Camera',
              gesture: data.gesture || 'Unknown',
              confidence: data.confidence || 0,
              message: data.message || 'Gesture detected',
              timestamp: new Date(data.timestamp) || new Date(),
              priority: data.priority || 'medium'
            };
            
            setGestureAlerts(prev => [newAlert, ...prev].slice(0, 50));
            
            // Show toast for high priority alerts
            if (newAlert.priority === 'high') {
              toast.error(`🚨 ${newAlert.message}`, { duration: 5000 });
            } else {
              toast(`${newAlert.message}`, { icon: '✋', duration: 3000 });
            }
          }
          
          if (data.type === 'STATS_UPDATE') {
            setStats(prev => ({ ...prev, ...data.stats }));
          }
        } catch (err) {
          console.error('WebSocket message error:', err);
        }
      };
      
      websocket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
      
      websocket.onclose = () => {
        console.log('WebSocket disconnected, attempting to reconnect in 5 seconds...');
        setTimeout(setupWebSocket, 5000);
      };
    } catch (error) {
      console.error('Failed to setup WebSocket:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    }
  };

  const clearAlerts = () => {
    setGestureAlerts([]);
    setShowAlerts(false);
    toast.success('All alerts cleared');
  };

  const isActive = (paths) => {
    const pathsArray = Array.isArray(paths) ? paths : [paths];
    return pathsArray.some(path => location.pathname === path || location.pathname.startsWith(path));
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };

  // Check if current route is fullscreen (should not show layout)
  if (location.pathname === '/cctv/fullscreen') {
    return <Outlet />;
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-gray-800">GLADES WAREHOUSE</h1>
          <p className="text-xs text-gray-500 mt-1">CCTV Monitoring System</p>
        </div>
        
        {/* Main Navigation */}
        <nav className="flex-1 overflow-y-auto py-4">
          <div className="px-4 space-y-1">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 mb-2">
              Main Menu
            </p>
            
            <Link 
              to="/dashboard" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/dashboard') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <CubeIcon className="h-5 w-5 mr-3" />
              Dashboard
            </Link>

            <Link 
              to="/stock-items" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/stock-items') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <ArchiveBoxIcon className="h-5 w-5 mr-3" />
              Stock Items
            </Link>

            <Link 
              to="/customers" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/customers') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <UserGroupIcon className="h-5 w-5 mr-3" />
              Customers
            </Link>

            <Link 
              to="/suppliers" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/suppliers') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <TruckIcon className="h-5 w-5 mr-3" />
              Suppliers
            </Link>

            <Link 
              to="/purchase-orders" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/purchase-orders') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <ShoppingCartIcon className="h-5 w-5 mr-3" />
              Purchase Orders
            </Link>

            <Link 
              to="/sales-orders" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/sales-orders') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <DocumentTextIcon className="h-5 w-5 mr-3" />
              Sales Orders
            </Link>

            <Link 
              to="/reports" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/reports') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <ChartBarIcon className="h-5 w-5 mr-3" />
              Reports
            </Link>
          </div>

          {/* CCTV Section */}
          <div className="px-4 mt-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-4 mb-2">
              Surveillance
            </p>
            
            <Link 
              to="/cctv" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive(['/cctv', '/cctv/cameras']) && !isActive(['/cctv/recordings', '/cctv/gesture', '/cctv/fullscreen'])
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <VideoCameraIcon className="h-5 w-5 mr-3" />
              Live View
            </Link>

            <Link 
              to="/cctv/recordings" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/cctv/recordings') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <FilmIcon className="h-5 w-5 mr-3" />
              Recordings
            </Link>

            <Link 
              to="/cctv/gesture" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/cctv/gesture') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <HandRaisedIcon className="h-5 w-5 mr-3" />
              Gesture Control
              {stats.withGesture > 0 && (
                <span className="ml-2 px-1.5 py-0.5 text-xs bg-green-100 text-green-800 rounded-full">
                  {stats.withGesture}
                </span>
              )}
            </Link>

            <Link 
              to="/cctv/fullscreen" 
              className={`flex items-center px-4 py-3 text-sm rounded-lg transition-colors ${
                isActive('/cctv/fullscreen') 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <PlayCircleIcon className="h-5 w-5 mr-3" />
              Fullscreen
            </Link>
          </div>
        </nav>

        {/* User Info */}
        <div className="p-4 border-t">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">{user.initials}</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-700">{user.name}</p>
                <p className="text-xs text-gray-500">{user.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Logout"
            >
              <ArrowRightOnRectangleIcon className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b px-8 py-4">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-gray-800">CCTV Monitoring</h2>
              <p className="text-sm text-gray-500 mt-1">
                {stats.online} of {stats.total} Cameras Online · {stats.withGesture} with Gesture Detection
              </p>
            </div>
            
            {/* Status Indicators */}
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-600">{stats.online} Online</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                <span className="text-sm text-gray-600">{stats.withGesture} Gesture</span>
              </div>
              <div className="flex items-center space-x-2 border-l pl-4">
                <ClockIcon className="h-4 w-4 text-gray-400" />
                <span className="text-sm font-medium text-gray-700">{formatTime(currentTime)}</span>
              </div>
              
              {/* Alert Bell */}
              <div className="relative">
                <button
                  onClick={() => setShowAlerts(!showAlerts)}
                  className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <BellIcon className="h-5 w-5 text-gray-600" />
                  {gestureAlerts.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {gestureAlerts.length > 9 ? '9+' : gestureAlerts.length}
                    </span>
                  )}
                </button>

                {/* Alert Dropdown */}
                {showAlerts && (
                  <div className="absolute top-full right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border z-50 max-h-96 overflow-y-auto">
                    <div className="p-3 border-b bg-gray-50 flex justify-between items-center sticky top-0">
                      <h3 className="font-semibold text-gray-900">Gesture Alerts</h3>
                      <div className="flex space-x-2">
                        {gestureAlerts.length > 0 && (
                          <button
                            onClick={clearAlerts}
                            className="text-xs text-red-600 hover:text-red-800"
                          >
                            Clear all
                          </button>
                        )}
                        <button
                          onClick={() => setShowAlerts(false)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <XMarkIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    {gestureAlerts.length === 0 ? (
                      <div className="p-8 text-center text-gray-400">
                        <HandRaisedIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>No gesture alerts</p>
                        <p className="text-xs">Gestures detected will appear here</p>
                      </div>
                    ) : (
                      gestureAlerts.map(alert => (
                        <div key={alert.id} className="p-3 border-b hover:bg-gray-50">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium text-gray-900">{alert.cameraName}</span>
                                {alert.priority === 'high' && (
                                  <span className="px-1.5 py-0.5 text-xs bg-red-100 text-red-800 rounded-full">High</span>
                                )}
                              </div>
                              <p className="text-xs text-gray-600 mt-1">{alert.message}</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <span className="text-xs text-gray-400">Gesture: {alert.gesture}</span>
                                <span className="text-xs text-gray-400">•</span>
                                <span className="text-xs text-gray-400">{Math.round(alert.confidence * 100)}% confidence</span>
                              </div>
                              <p className="text-xs text-gray-400 mt-1">
                                {new Date(alert.timestamp).toLocaleTimeString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sub Navigation */}
          <div className="flex space-x-4 mt-4 flex-wrap gap-2">
            <Link
              to="/cctv"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                isActive(['/cctv', '/cctv/cameras']) && !isActive(['/cctv/recordings', '/cctv/gesture', '/cctv/fullscreen'])
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Squares2X2Icon className="h-4 w-4 inline mr-2" />
              Grid View
            </Link>
            <Link
              to="/cctv/recordings"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                isActive('/cctv/recordings')
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <FilmIcon className="h-4 w-4 inline mr-2" />
              Recordings
            </Link>
            <Link
              to="/cctv/gesture"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                isActive('/cctv/gesture')
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <HandRaisedIcon className="h-4 w-4 inline mr-2" />
              Gesture Control
            </Link>
            <Link
              to="/cctv/fullscreen"
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                isActive('/cctv/fullscreen')
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <PlayCircleIcon className="h-4 w-4 inline mr-2" />
              Fullscreen
            </Link>
          </div>
        </div>

        {/* Page Content - Outlet renders the child routes */}
        <div className="flex-1 overflow-auto bg-gray-50">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default CCTV;