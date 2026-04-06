// src/App.js - COMPLETE FIXED VERSION
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/ErrorBoundary';

// Context Providers
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { MessageProvider } from './context/MessageContext';
import { ExcelDataProvider } from './context/ExcelDataContext';

// Layout and Auth
import Layout from './components/Layout/Layout';
import PrivateRoute from './components/Auth/PrivateRoute';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';

// CCTV Components
import CCTV from './components/CCTV/CCTV';
import CCTVGrid from './components/CCTV/CCTVGrid';
import CameraDetails from './components/CCTV/CameraDetails';
import CCTVFullscreen from './components/CCTV/CCTVFullscreen';
import Recordings from './components/CCTV/Recordings';

// Dashboard Components
import MainDashboard from './components/Dashboard/Dashboard';
import ProductionDashboard from './components/Dashboard/ProductionDashboard';
import CapacityUtilization from './components/Dashboard/CapacityUtilization';
import MachineStatus from './components/Dashboard/MachineStatus';
import DowntimeMonitor from './components/Dashboard/DowntimeMonitor';
import AttendanceTracker from './components/Dashboard/AttendanceTracker';
import OTIFDashboard from './components/Dashboard/OTIFDashboard';
import MISDashboard from './components/Dashboard/MISDashboard';
import ThermoPrintExtrDashboard from './components/Dashboard/ThermoPrintExtrDashboard';
import InjIcmLabelingDashboard from './components/Dashboard/InjIcmLabelingDashboard';

// Excel Upload
import ExcelUpload from './components/ExcelUpload/ExcelUpload';

// Profile and Settings
import ProfilePage from './components/Profile/ProfilePage';
import NotificationsPage from './components/Notifications/NotificationsPage';
import SettingsPage from './components/Settings/SettingsPage';
import MessagesPage from './components/Messages/MessagesPage';

// Stock Items
import StockItemList from './components/StockItems/StockItemList';
import StockItemForm from './components/StockItems/StockItemForm';
import StockItemImport from './components/StockItems/StockItemImport';

// Reports
import DailyActivityReport from './components/Reports/DailyActivityReport';
import LowStockReport from './components/Reports/LowStockReport';

// User Management
import UserList from './components/UserManagement/UserList';
import UserForm from './components/UserManagement/UserForm';
import UserAccess from './components/UserManagement/UserAccess';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NotificationProvider>
          <MessageProvider>
            <ExcelDataProvider>
              <Toaster 
                position="top-right"
                toastOptions={{
                  duration: 3000,
                  style: {
                    background: '#363636',
                    color: '#fff',
                  },
                  success: {
                    duration: 3000,
                    iconTheme: {
                      primary: '#10b981',
                      secondary: '#fff',
                    },
                  },
                  error: {
                    duration: 4000,
                    iconTheme: {
                      primary: '#ef4444',
                      secondary: '#fff',
                    },
                  },
                }}
              />
              
              <Routes>
                {/* Public Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                
                {/* Main Layout Routes */}
                <Route path="/" element={
                  <PrivateRoute>
                    <Layout />
                  </PrivateRoute>
                }>
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  
                  {/* Main Dashboard Routes */}
                  <Route path="dashboard" element={<MainDashboard />} />
                  
                  {/* Production Area Dashboards */}
                  <Route path="thermo-print-extr" element={<ThermoPrintExtrDashboard />} />
                  <Route path="inj-icm-labeling" element={<InjIcmLabelingDashboard />} />
                  
                  {/* Management Information Systems */}
                  <Route path="mis-dashboard" element={<MISDashboard />} />
                  <Route path="capacity-utilization" element={<CapacityUtilization />} />
                  <Route path="machine-status" element={<MachineStatus />} />
                  <Route path="downtime-monitor" element={<DowntimeMonitor />} />
                  <Route path="attendance" element={<AttendanceTracker />} />
                  <Route path="otif-dashboard" element={<OTIFDashboard />} />
                  
                  {/* Data Management */}
                  <Route path="excel-upload" element={<ExcelUpload />} />
                  <Route path="production-dashboard" element={<ProductionDashboard />} />
                  <Route path="stock-items">
                    <Route index element={<StockItemList />} />
                    <Route path="new" element={<StockItemForm />} />
                    <Route path="edit/:id" element={<StockItemForm />} />
                    <Route path="import" element={<StockItemImport />} />
                  </Route>
                  
                  {/* Profile, Notifications, Messages and Settings */}
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="messages" element={<MessagesPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  
                  {/* Reports Routes */}
                  <Route path="reports">
                    <Route path="daily-activity" element={<DailyActivityReport />} />
                    <Route path="low-stock" element={<LowStockReport />} />
                  </Route>
                  
                  {/* User Management Routes */}
                  <Route path="users">
                    <Route index element={<UserList />} />
                    <Route path="new" element={<UserForm />} />
                    <Route path="edit/:id" element={<UserForm />} />
                    <Route path="access/:id" element={<UserAccess />} />
                  </Route>
                </Route>

                {/* CCTV Routes with their own layout */}
                <Route path="/cctv" element={
                  <PrivateRoute>
                    <CCTV />
                  </PrivateRoute>
                }>
                  <Route index element={<CCTVGrid />} />
                  <Route path="cameras" element={<CCTVGrid />} />
                  <Route path="camera/:id" element={<CameraDetails />} />
                  <Route path="recordings" element={<Recordings />} />
                  <Route path="fullscreen" element={<CCTVFullscreen />} />
                </Route>

                {/* Catch all route */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </ExcelDataProvider>
          </MessageProvider>
        </NotificationProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;