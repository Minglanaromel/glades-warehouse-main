// src/components/Dashboard/DowntimeMonitor.jsx - COMPLETE FIXED VERSION (No Warnings)
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  ClockIcon, 
  BuildingOfficeIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  WrenchScrewdriverIcon,
  XCircleIcon,
  CheckCircleIcon,
  DocumentArrowUpIcon
} from '@heroicons/react/24/outline';
import { useExcelData } from '../../context/ExcelDataContext';
import toast from 'react-hot-toast';

// Import the logo image directly
import gladesLogo from '../../assets/images/image.png';

const DowntimeMonitor = () => {
  const { excelData, loading, lastUpdate, refreshData, uploadExcel } = useExcelData();
  const [dateTime, setDateTime] = useState(new Date());
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterPlant, setFilterPlant] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Auto-refresh time
  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const toastId = toast.loading('Refreshing downtime data...');
    try {
      const result = await refreshData();
      if (result?.success) {
        toast.success('✅ Downtime data refreshed!', { id: toastId });
      } else {
        toast.error('Failed to refresh data', { id: toastId });
      }
    } catch (error) {
      console.error('Refresh error:', error);
      toast.error('Error refreshing data', { id: toastId });
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshData]);

  // Handle file upload
  const handleFileUpload = useCallback(async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    setIsUploading(true);
    const toastId = toast.loading('Uploading Excel file...');
    
    try {
      const result = await uploadExcel(file);
      if (result?.success) {
        toast.success('✅ Excel file loaded successfully!', { id: toastId });
      } else {
        toast.error(result?.message || 'Failed to upload', { id: toastId });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Error uploading file', { id: toastId });
    } finally {
      setIsUploading(false);
      if (event.target) event.target.value = '';
    }
  }, [uploadExcel]);

  const formatTime = useCallback((date) => {
    if (!date) return 'N/A';
    try {
      return new Date(date).toLocaleTimeString('en-PH', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit', 
        hour12: true 
      });
    } catch {
      return 'Invalid date';
    }
  }, []);

  const formatDate = useCallback((date) => {
    if (!date) return 'N/A';
    try {
      return new Date(date).toLocaleDateString('en-PH', { 
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  }, []);

  // Parse duration to hours
  const parseDurationToHours = useCallback((duration) => {
    if (!duration || duration === '0 mins' || duration === '') return 0;
    
    const durationStr = duration.toString().toLowerCase();
    
    // Check for hours
    const hoursMatch = durationStr.match(/(\d+(?:\.\d+)?)\s*hr/);
    if (hoursMatch) {
      return parseFloat(hoursMatch[1]);
    }
    
    // Check for minutes
    const minsMatch = durationStr.match(/(\d+(?:\.\d+)?)\s*min/);
    if (minsMatch) {
      return parseFloat(minsMatch[1]) / 60;
    }
    
    // Try to parse as number
    const num = parseFloat(durationStr);
    if (!isNaN(num)) {
      return num;
    }
    
    return 0;
  }, []);

  // Process downtime data from excelData with useMemo
  const downtimeEvents = useMemo(() => {
    const events = [];
    const downtime = excelData.downtime || [];
    const machineStatus = excelData.machineStatus || [];
    
    // 1. Try to get from Downtime Monitoring sheet first
    if (downtime.length > 0) {
      // Filter out invalid entries
      const validEvents = downtime.filter(event => {
        // Skip if duration is 0 mins or empty
        const durationHours = parseDurationToHours(event.duration);
        if (durationHours === 0) {
          return false;
        }
        // Skip if startTime is N/A or empty
        if (!event.startTime || event.startTime === 'N/A' || event.startTime === '') {
          return false;
        }
        // Skip if reason is "Running" or similar
        if (event.reason && event.reason.toLowerCase().includes('running')) {
          return false;
        }
        return true;
      });
      
      return validEvents.map((event, idx) => ({
        id: `downtime-${idx}-${Date.now()}`,
        ...event,
        source: 'downtime_sheet'
      }));
    }
    
    // 2. Try to get from Machine Status sheet
    if (machineStatus.length > 0) {
      const machineEvents = machineStatus
        .filter(m => {
          const status = (m.status || '').toLowerCase();
          const remarks = (m.remarks || '').toLowerCase();
          
          // Include if NOT running and has valid reason
          const isNotRunning = !status.includes('running') && 
                               !status.includes('operating') &&
                               status !== '';
          
          const hasValidReason = remarks && 
                                 !remarks.includes('running') && 
                                 !remarks.includes('operating') &&
                                 remarks !== '';
          
          return isNotRunning && hasValidReason;
        })
        .map((m, idx) => {
          // Set appropriate duration
          let duration = '0 mins';
          const status = (m.status || '').toLowerCase();
          
          if (status.includes('breakdown')) {
            duration = '3 hr 0 mins'; // Default for breakdown
          } else if (status.includes('idle') || status.includes('waiting')) {
            duration = '1 hr 0 mins'; // Default for idle/waiting
          } else if (status.includes('maintenance')) {
            duration = '2 hr 0 mins'; // Default for maintenance
          }
          
          // Use m.duration if available
          if (m.duration && m.duration !== '0 mins' && m.duration !== '') {
            duration = m.duration;
          }
          
          return {
            id: `machine-status-${idx}-${m.machine}`,
            plant: m.plant || 'P1',
            machine: m.machine || 'Unknown',
            reason: m.remarks || m.status || 'No reason specified',
            duration: duration,
            startTime: m.downtimeStart || 'N/A',
            endTime: m.downtimeEnd || 'N/A',
            status: m.status || 'Unknown',
            operator: m.operator || 'N/A',
            source: 'machine_status'
          };
        })
        .filter(event => {
          // Filter out events with no valid reason
          const validReason = event.reason && 
                              event.reason !== 'No reason specified' &&
                              !event.reason.toLowerCase().includes('running') &&
                              !event.reason.toLowerCase().includes('operating');
          return validReason;
        });
      
      return machineEvents;
    }
    
    return events;
  }, [excelData.downtime, excelData.machineStatus, parseDurationToHours]);

  // Filtered downtime with useMemo
  const filteredDowntime = useMemo(() => {
    if (filterPlant === 'all') {
      return downtimeEvents;
    }
    return downtimeEvents.filter(d => d.plant === filterPlant);
  }, [downtimeEvents, filterPlant]);

  // Calculate total downtime hours
  const totalDowntime = useMemo(() => {
    return filteredDowntime.reduce((acc, curr) => {
      const hours = parseDurationToHours(curr.duration);
      return acc + hours;
    }, 0);
  }, [filteredDowntime, parseDurationToHours]);

  // Get status color
  const getStatusColor = useCallback((status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('maintenance')) return 'bg-purple-100 text-purple-800 border-purple-200';
    if (s.includes('breakdown')) return 'bg-red-100 text-red-800 border-red-200';
    if (s.includes('idle')) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (s.includes('waiting')) return 'bg-orange-100 text-orange-800 border-orange-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
  }, []);

  // Get status icon
  const getStatusIcon = useCallback((status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('maintenance')) return <WrenchScrewdriverIcon className="h-5 w-5 text-purple-600" />;
    if (s.includes('breakdown')) return <XCircleIcon className="h-5 w-5 text-red-600" />;
    if (s.includes('idle') || s.includes('waiting')) return <ClockIcon className="h-5 w-5 text-yellow-600" />;
    return <ClockIcon className="h-5 w-5 text-gray-600" />;
  }, []);

  // Group downtime by machine for analysis
  const downtimeByMachine = useMemo(() => {
    const machineMap = new Map();
    
    filteredDowntime.forEach(event => {
      const machine = event.machine;
      const hours = parseDurationToHours(event.duration);
      
      if (machineMap.has(machine)) {
        machineMap.set(machine, machineMap.get(machine) + hours);
      } else {
        machineMap.set(machine, hours);
      }
    });
    
    return Array.from(machineMap.entries())
      .map(([machine, hours]) => ({ 
        machine, 
        hours, 
        duration: `${hours.toFixed(1)} hr${hours !== 1 ? 's' : ''}` 
      }))
      .sort((a, b) => b.hours - a.hours);
  }, [filteredDowntime, parseDurationToHours]);

  // Group downtime by reason
  const downtimeByReason = useMemo(() => {
    const reasonMap = new Map();
    
    filteredDowntime.forEach(event => {
      const reason = event.reason;
      const hours = parseDurationToHours(event.duration);
      
      if (reasonMap.has(reason)) {
        reasonMap.set(reason, reasonMap.get(reason) + hours);
      } else {
        reasonMap.set(reason, hours);
      }
    });
    
    return Array.from(reasonMap.entries())
      .map(([reason, hours]) => ({ 
        reason, 
        hours, 
        duration: `${hours.toFixed(1)} hr${hours !== 1 ? 's' : ''}` 
      }))
      .sort((a, b) => b.hours - a.hours);
  }, [filteredDowntime, parseDurationToHours]);

  // Loading state
  if (loading && !localStorage.getItem('excelDashboardData')) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading downtime data...</p>
          <p className="text-xs text-gray-400 mt-1">Please upload an Excel file to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Logo */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-900 text-white p-6 rounded-lg shadow-lg">
        <div className="flex flex-wrap justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className="h-14 w-14 bg-white/20 rounded-lg flex items-center justify-center overflow-hidden">
              {!logoError ? (
                <img 
                  src={gladesLogo} 
                  alt="Glades International Corporation Logo" 
                  className="h-12 w-12 object-contain"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <BuildingOfficeIcon className="h-8 w-8 text-white" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-wider">GLADES INTERNATIONAL CORPORATION</h1>
              <p className="text-blue-200 text-sm mt-1">Downtime Monitor • Real-time Tracking</p>
            </div>
          </div>
          <div className="flex items-center space-x-2 mt-4 md:mt-0">
            <label className="bg-blue-700 hover:bg-blue-600 px-4 py-2 rounded-lg cursor-pointer transition-colors flex items-center space-x-2">
              <DocumentArrowUpIcon className="h-4 w-4" />
              <span className="text-sm">Upload</span>
              <input 
                type="file" 
                accept=".xlsx,.xls,.xlsm,.csv" 
                onChange={handleFileUpload} 
                className="hidden" 
                disabled={isUploading} 
              />
            </label>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="bg-blue-700 hover:bg-blue-600 px-4 py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center space-x-2"
            >
              <ArrowPathIcon className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="text-sm">Refresh</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center mt-4 pt-4 border-t border-blue-700">
          <div className="flex items-center space-x-4 flex-wrap gap-2">
            <div className="flex items-center space-x-2 bg-blue-800/50 px-4 py-2 rounded-lg">
              <ArrowPathIcon className="h-4 w-4 text-blue-300" />
              <span className="text-sm text-blue-200">Last Update: {formatTime(lastUpdate)}</span>
            </div>
            <select
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              className="bg-blue-800 text-white border border-blue-600 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white"
            >
              <option value="all">All Plants</option>
              <option value="P1">Plant 1</option>
              <option value="P2">Plant 2</option>
            </select>
          </div>
          <div className="flex items-center space-x-4 mt-4 md:mt-0 flex-wrap gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-blue-800 text-white border border-blue-600 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white"
            />
            <div className="text-sm text-blue-200 bg-blue-800/30 px-4 py-2 rounded-lg">
              <ClockIcon className="h-4 w-4 inline mr-1" />
              {formatDate(dateTime)} {formatTime(dateTime)}
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-gray-600">Total Downtime Today</p>
          <p className="text-3xl font-semibold text-red-600">{totalDowntime.toFixed(1)} hrs</p>
          <p className="text-xs text-gray-400 mt-1">Across {filteredDowntime.length} events</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-gray-600">Active Issues</p>
          <p className="text-3xl font-semibold text-yellow-600">{filteredDowntime.length}</p>
          <p className="text-xs text-gray-400 mt-1">Requiring attention</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-gray-600">Plant 1 Issues</p>
          <p className="text-3xl font-semibold text-blue-600">
            {filteredDowntime.filter(d => d.plant === 'P1').length}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-gray-600">Plant 2 Issues</p>
          <p className="text-3xl font-semibold text-green-600">
            {filteredDowntime.filter(d => d.plant === 'P2').length}
          </p>
        </div>
      </div>

      {/* Downtime Events */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-500 mr-2" />
            Current Downtime Events
          </h3>
          <p className="text-sm text-gray-500 mt-1">Based on data from uploaded Excel file (Downtime Monitoring sheet)</p>
        </div>
        <div className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
          {filteredDowntime.length === 0 ? (
            <div className="p-12 text-center">
              <CheckCircleIcon className="h-12 w-12 text-green-400 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">No downtime events recorded</p>
              <p className="text-sm text-gray-400 mt-1">All machines are operating normally</p>
              {downtimeEvents.length === 0 && (
                <p className="text-xs text-gray-400 mt-2">Upload an Excel file with downtime data to see events</p>
              )}
            </div>
          ) : (
            filteredDowntime.map((event) => (
              <div key={event.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex flex-wrap items-center justify-between mb-3">
                  <div className="flex items-center space-x-4 flex-wrap gap-2">
                    <span className="text-lg font-semibold text-gray-900">{event.machine}</span>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      event.plant === 'P1' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                    }`}>
                      Plant {event.plant}
                    </span>
                    <div className="flex items-center">
                      {getStatusIcon(event.status)}
                      <span className={`ml-1 px-2 py-1 text-xs rounded-full border ${getStatusColor(event.status)}`}>
                        {event.status || 'Unknown'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center text-red-600 font-bold mt-2 sm:mt-0">
                    <ClockIcon className="h-5 w-5 mr-1" />
                    <span>{event.duration}</span>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 text-sm">
                  <div className="flex items-center">
                    <span className="text-gray-500 w-20">Time:</span>
                    <span className="text-gray-900 font-medium">{event.startTime} - {event.endTime}</span>
                  </div>
                  <div className="flex items-center">
                    <span className="text-gray-500 w-20">Operator:</span>
                    <span className="text-gray-900 font-medium">{event.operator || 'N/A'}</span>
                  </div>
                  <div className="md:col-span-3 flex items-start">
                    <span className="text-gray-500 w-20">Reason:</span>
                    <span className="text-gray-900 flex-1">{event.reason}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Downtime Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Downtime by Machine */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Downtime by Machine</h3>
          <div className="space-y-4">
            {downtimeByMachine.length > 0 ? (
              downtimeByMachine.slice(0, 5).map((item, idx) => {
                const percentage = totalDowntime > 0 ? (item.hours / totalDowntime) * 100 : 0;
                return (
                  <div key={`machine-${item.machine}-${idx}`}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium truncate max-w-[200px]">{item.machine}</span>
                      <span className="font-bold text-red-600 ml-2 whitespace-nowrap">{item.duration}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-red-600 h-2 rounded-full transition-all duration-500" 
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-center text-gray-500 py-4">No downtime data available</p>
            )}
          </div>
        </div>

        {/* Top Downtime Reasons */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Downtime Reasons</h3>
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {downtimeByReason.length > 0 ? (
              downtimeByReason.slice(0, 5).map((item, idx) => (
                <div key={`reason-${item.reason}-${idx}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <span className="font-medium text-gray-700 flex-1 truncate" title={item.reason}>
                    {item.reason}
                  </span>
                  <span className="text-red-600 font-bold ml-2 whitespace-nowrap">{item.duration}</span>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-500 py-4">No downtime reasons recorded</p>
            )}
          </div>
        </div>
      </div>

      {/* Footer with Logo */}
      <div className="text-center text-sm text-gray-500 py-4 border-t flex flex-wrap items-center justify-center space-x-2 gap-2">
        {!logoError ? (
          <img 
            src={gladesLogo} 
            alt="Glades Logo" 
            className="h-5 w-5 object-contain"
            onError={() => setLogoError(true)}
          />
        ) : (
          <BuildingOfficeIcon className="h-4 w-4 text-gray-400" />
        )}
        <span>GLADES INTERNATIONAL CORPORATION © {new Date().getFullYear()} • Downtime Monitoring System</span>
        <span className="mx-1">•</span>
        <span className="text-blue-600">Plant 1: {filteredDowntime.filter(d => d.plant === 'P1').length} issues</span>
        <span className="mx-1">|</span>
        <span className="text-green-600">Plant 2: {filteredDowntime.filter(d => d.plant === 'P2').length} issues</span>
        {totalDowntime > 0 && (
          <span className="text-purple-600">| Total: {totalDowntime.toFixed(1)} hrs downtime</span>
        )}
      </div>
    </div>
  );
};

export default DowntimeMonitor;