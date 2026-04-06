// components/Layout/Sidebar.jsx - WITHOUT PROFILE SECTION
import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMessages } from '../../context/MessageContext';
import {
  HomeIcon,
  CubeIcon,
  UserGroupIcon,
  TruckIcon,
  ShoppingCartIcon,
  DocumentTextIcon,
  ChartBarIcon,
  CogIcon,
  UsersIcon,
  VideoCameraIcon,
  ChartPieIcon,
  ClockIcon,
  WrenchScrewdriverIcon,
  CalendarIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ArrowRightOnRectangleIcon,
  BellIcon,
  EnvelopeIcon,
  ComputerDesktopIcon,
  PresentationChartLineIcon,
  BeakerIcon,
  PrinterIcon,
  FireIcon,
  CpuChipIcon,
  ServerIcon,
  DocumentArrowUpIcon,
  LinkIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';
import gladesLogo from '../../assets/images/image.png';

const Sidebar = () => {
  const { user, logout, refreshTrigger } = useAuth();
  const { messages } = useMessages();
  const location = useLocation();
  
  // Force re-render when refreshTrigger changes
  useEffect(() => {
    console.log('🟠 Sidebar - User updated:', user);
  }, [user, refreshTrigger]);
  
  const [openMenus, setOpenMenus] = useState({
    main: location.pathname === '/dashboard',
    mis: location.pathname.includes('/mis-dashboard') || 
         location.pathname.includes('/capacity') || 
         location.pathname.includes('/machine') || 
         location.pathname.includes('/downtime') || 
         location.pathname.includes('/attendance') ||
         location.pathname.includes('/otif'),
    thermoPrintExtr: location.pathname.includes('/thermo-print-extr'),
    injIcmLabeling: location.pathname.includes('/inj-icm-labeling'),
    production: location.pathname.includes('/production-dashboard') || 
                location.pathname.includes('/stock-items') ||
                location.pathname.includes('/excel-upload'),
    cctv: location.pathname.includes('/cctv'),
    reports: location.pathname.includes('/reports'),
  });
  const [logoError, setLogoError] = useState(false);

  const unreadMessagesCount = messages.filter(m => !m.read).length;
  const unreadNotificationsCount = 4;

  const toggleMenu = (menu) => {
    setOpenMenus(prev => ({
      ...prev,
      [menu]: !prev[menu]
    }));
  };

  const navigation = [
    // Main Dashboard
    { name: 'Dashboard', to: '/dashboard', icon: HomeIcon, end: true },
    { name: 'Notifications', to: '/notifications', icon: BellIcon },
    { name: 'Messages', to: '/messages', icon: EnvelopeIcon },
    
    // ========== PRODUCTION DASHBOARDS ==========
    {
      name: '📊 PRODUCTION DASHBOARDS',
      icon: ChartPieIcon,
      key: 'main',
      isHeader: true,
    },
    
    // Thermo-Print-Extrusion Dashboard
    {
      name: 'Thermo-Print-Extrusion',
      icon: FireIcon,
      key: 'thermoPrintExtr',
      children: [
        { 
          name: 'Thermo-Print-Extr Dashboard', 
          to: '/thermo-print-extr', 
          icon: FireIcon, 
          description: 'Thermoforming, Printing & Extrusion' 
        },
      ],
    },
    
    // INJ.-ICM-Labeling Dashboard
    {
      name: 'INJ.-ICM-Labeling',
      icon: BeakerIcon,
      key: 'injIcmLabeling',
      children: [
        { 
          name: 'INJ.-ICM-Labeling Dashboard', 
          to: '/inj-icm-labeling', 
          icon: BeakerIcon, 
          description: 'Injection, ICM & Labeling' 
        },
      ],
    },
    
    // ========== MANAGEMENT INFORMATION SYSTEMS ==========
    {
      name: '📈 MANAGEMENT INFORMATION SYSTEMS',
      icon: PresentationChartLineIcon,
      key: 'mis',
      isHeader: true,
    },
    
    {
      name: 'MIS Dashboard',
      icon: PresentationChartLineIcon,
      key: 'mis',
      children: [
        { name: 'MIS Overview', to: '/mis-dashboard', icon: ComputerDesktopIcon, description: 'Main Production Overview' },
        { name: 'Capacity Utilization', to: '/capacity-utilization', icon: ChartBarIcon, description: 'Machine Capacity Analysis' },
        { name: 'Machine Status', to: '/machine-status', icon: WrenchScrewdriverIcon, description: 'Real-time Machine Status' },
        { name: 'Downtime Monitor', to: '/downtime-monitor', icon: ClockIcon, description: 'Downtime Tracking' },
        { name: 'Attendance', to: '/attendance', icon: UserGroupIcon, description: 'Workforce Attendance' },
        { name: 'OTIF Dashboard', to: '/otif-dashboard', icon: TruckIcon, description: 'On-Time In-Full Delivery' },
      ],
    },
    
    // ========== DATA MANAGEMENT ==========
    {
      name: '📁 DATA MANAGEMENT',
      icon: ServerIcon,
      key: 'production',
      isHeader: true,
    },
    
    {
      name: 'Data Management',
      icon: CubeIcon,
      key: 'production',
      children: [
        { 
          name: 'Excel Upload', 
          to: '/excel-upload', 
          icon: DocumentArrowUpIcon, 
          description: 'Upload Excel Files & Manage Data Sources' 
        },
        { 
          name: 'Production Data', 
          to: '/production-dashboard', 
          icon: ChartPieIcon, 
          description: 'View Production Data' 
        },
        { 
          name: 'Stock Items', 
          to: '/stock-items', 
          icon: CubeIcon, 
          description: 'Inventory Management' 
        },
      ],
    },
    
    // ========== SECURITY & MONITORING ==========
    {
      name: '🎥 SECURITY & MONITORING',
      icon: VideoCameraIcon,
      key: 'cctv',
      isHeader: true,
    },
    
    {
      name: 'CCTV',
      icon: VideoCameraIcon,
      key: 'cctv',
      children: [
        { name: 'Live View', to: '/cctv', icon: VideoCameraIcon, description: 'Camera Live Feed' },
        { name: 'Recordings', to: '/cctv/recordings', icon: DocumentTextIcon, description: 'Saved Recordings' },
        { name: 'Fullscreen', to: '/cctv/fullscreen', icon: ComputerDesktopIcon, description: 'Fullscreen Mode' },
      ],
    },
    
    // ========== REPORTS ==========
    {
      name: '📄 REPORTS',
      icon: DocumentTextIcon,
      key: 'reports',
      isHeader: true,
    },
    
    {
      name: 'Reports',
      icon: ChartBarIcon,
      key: 'reports',
      children: [
        { name: 'Daily Activity', to: '/reports/daily-activity', icon: CalendarIcon, description: 'Daily Production Report' },
        { name: 'Low Stock', to: '/reports/low-stock', icon: CubeIcon, description: 'Low Stock Items' },
      ],
    },
  ];

  if (user?.role === 'admin') {
    navigation.push({ name: 'User Management', to: '/users', icon: UsersIcon });
  }

  navigation.push({ name: 'Settings', to: '/settings', icon: CogIcon });

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="w-64 bg-gradient-to-b from-gray-900 to-gray-800 text-white shadow-xl flex flex-col h-screen">
      {/* Company Logo */}
      <div className="p-6 border-b border-gray-700 bg-gradient-to-r from-blue-600 to-blue-800">
        <div className="flex items-center space-x-3">
          <div className="h-12 w-12 bg-white rounded-lg flex items-center justify-center overflow-hidden">
            {!logoError ? (
              <img 
                src={gladesLogo} 
                alt="GLADES Logo" 
                className="h-10 w-10 object-contain"
                onError={() => setLogoError(true)}
              />
            ) : (
              <BuildingOfficeIcon className="h-8 w-8 text-blue-900" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-wider leading-tight">GLADES</h1>
            <p className="text-xs text-blue-200 font-medium tracking-wide">INTERNATIONAL CORPORATION</p>
          </div>
        </div>
        <p className="text-xs text-blue-200 mt-2 flex items-center">
          <span className="inline-block w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
          Production Management System
        </p>
      </div>

      {/* NO PROFILE SECTION - REMOVED */}
      
      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-3">
          {navigation.map((item, idx) => (
            <li key={idx}>
              {item.isHeader ? (
                // Header section
                <div className="px-4 py-2 mt-2 mb-1">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center">
                    <item.icon className="h-3 w-3 mr-2" />
                    {item.name}
                  </p>
                </div>
              ) : item.children ? (
                // Menu with children
                <div className="mb-1">
                  <button
                    onClick={() => toggleMenu(item.key)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-sm rounded-lg transition-all ${
                      openMenus[item.key]
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center">
                      <item.icon className="mr-3 h-5 w-5" />
                      <span className="font-medium">{item.name}</span>
                    </div>
                    {openMenus[item.key] ? (
                      <ChevronDownIcon className="h-4 w-4" />
                    ) : (
                      <ChevronRightIcon className="h-4 w-4" />
                    )}
                  </button>
                  {openMenus[item.key] && (
                    <ul className="ml-8 mt-1 space-y-1">
                      {item.children.map((child, childIdx) => (
                        <li key={childIdx}>
                          <NavLink
                            to={child.to}
                            className={({ isActive }) =>
                              `flex items-center px-4 py-2 text-sm rounded-lg transition-all ${
                                isActive
                                  ? 'bg-blue-600 text-white'
                                  : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                              }`
                            }
                          >
                            <child.icon className="mr-3 h-4 w-4" />
                            <div className="flex-1">
                              <span>{child.name}</span>
                              {child.description && (
                                <p className="text-[10px] text-gray-400 truncate">{child.description}</p>
                              )}
                            </div>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                // Single menu item
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center px-4 py-2.5 text-sm rounded-lg transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`
                  }
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                  {item.name === 'Notifications' && unreadNotificationsCount > 0 && (
                    <span className="ml-auto bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {unreadNotificationsCount}
                    </span>
                  )}
                  {item.name === 'Messages' && unreadMessagesCount > 0 && (
                    <span className="ml-auto bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {unreadMessagesCount}
                    </span>
                  )}
                </NavLink>
              )}
            </li>
          ))}
        </ul>
      </nav>

      {/* Logout Button */}
      <div className="p-4 border-t border-gray-700">
        <button
          onClick={handleLogout}
          className="w-full flex items-center px-4 py-2.5 text-sm rounded-lg text-gray-300 hover:bg-red-600 hover:text-white transition-all group"
        >
          <ArrowRightOnRectangleIcon className="mr-3 h-5 w-5 group-hover:rotate-180 transition-transform duration-300" />
          Logout
        </button>
        <div className="mt-3 text-center">
          <p className="text-xs text-gray-500">© {new Date().getFullYear()} GLADES</p>
          <p className="text-xs text-gray-600">v2.0.0 • Production Management System</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;