// src/components/Dashboard/MachineStatus.jsx - COMPLETE FIXED VERSION (No Warnings)
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  WrenchScrewdriverIcon, 
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  BuildingOfficeIcon,
  ArrowPathIcon,
  CpuChipIcon,
  FunnelIcon,
  DocumentArrowUpIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { useExcelData } from '../../context/ExcelDataContext';
import toast from 'react-hot-toast';

// Import the logo image directly
import gladesLogo from '../../assets/images/image.png';

const MachineStatus = () => {
  const { excelData, loading, lastUpdate, refreshData, uploadExcel } = useExcelData();
  const [dateTime, setDateTime] = useState(new Date());
  const [filter, setFilter] = useState('all');
  const [plant, setPlant] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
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
    const toastId = toast.loading('Refreshing machine status...');
    try {
      const result = await refreshData();
      if (result?.success) {
        toast.success('✅ Machine status refreshed!', { id: toastId });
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

  // Calculate efficiency from capacity data
  const getEfficiencyFromCapacity = useCallback((machineName) => {
    const capacityUtilization = excelData.capacityUtilization || [];
    const capData = capacityUtilization.find(c => c.machine === machineName);
    if (capData) {
      const octUtil = (capData.octUtil || 0) * 100;
      const novUtil = (capData.novUtil || 0) * 100;
      const decUtil = (capData.decUtil || 0) * 100;
      return Math.round((octUtil + novUtil + decUtil) / 3);
    }
    return null;
  }, [excelData.capacityUtilization]);

  // Process machine data from Excel with useMemo for performance
  const machines = useMemo(() => {
    const machineStatus = excelData.machineStatus || [];
    const capacityUtilization = excelData.capacityUtilization || [];
    
    if (machineStatus.length > 0) {
      return machineStatus.map(m => {
        const status = m.status || 'Unknown';
        const isRunning = status.toLowerCase().includes('running');
        const isBreakdown = status.toLowerCase().includes('breakdown');
        const isIdle = status.toLowerCase().includes('idle');
        const isMaintenance = status.toLowerCase().includes('maintenance');
        
        // Calculate efficiency based on status and capacity data
        let efficiency = 0;
        if (isRunning) {
          const capEfficiency = getEfficiencyFromCapacity(m.machine);
          if (capEfficiency !== null) {
            efficiency = capEfficiency;
          } else {
            // Default running efficiency if no capacity data
            efficiency = 85;
          }
        } else if (isIdle) {
          efficiency = 0;
        } else if (isBreakdown) {
          efficiency = 0;
        } else if (isMaintenance) {
          efficiency = 0;
        }
        
        return {
          id: m.machine || `machine-${Date.now()}-${Math.random()}`,
          plant: m.plant || 'P1',
          process: m.process || '',
          machine: m.machine || 'Unknown',
          status: status,
          operator: m.operator || 'Unassigned',
          remarks: m.remarks || '',
          efficiency: efficiency,
          downtimeStart: m.downtimeStart || '',
          downtimeEnd: m.downtimeEnd || '',
          sku: m.sku || ''
        };
      });
    } else if (capacityUtilization.length > 0) {
      // If no machine status but capacity data exists, create from capacity
      return capacityUtilization.map((cap, idx) => {
        const octUtil = (cap.octUtil || 0) * 100;
        const novUtil = (cap.novUtil || 0) * 100;
        const decUtil = (cap.decUtil || 0) * 100;
        const avgUtil = (octUtil + novUtil + decUtil) / 3;
        
        return {
          id: cap.machine || `capacity-${idx}`,
          plant: cap.plant || 'P1',
          process: cap.process || '',
          machine: cap.machine || 'Unknown',
          status: avgUtil > 70 ? 'Running/Operating' : avgUtil > 30 ? 'Idle / Waiting' : 'Underutilized',
          operator: 'N/A',
          remarks: `Avg utilization: ${avgUtil.toFixed(0)}%`,
          efficiency: Math.round(avgUtil),
          downtimeStart: '',
          downtimeEnd: '',
          sku: cap.fgCode || ''
        };
      });
    }
    
    return [];
  }, [excelData.machineStatus, excelData.capacityUtilization, getEfficiencyFromCapacity]);

  // Filter machines with useMemo
  const filteredMachines = useMemo(() => {
    return machines.filter(m => {
      if (!m) return false;
      if (plant !== 'all' && m.plant !== plant) return false;
      if (filter !== 'all') {
        const filterLower = filter.toLowerCase();
        const statusLower = (m.status || '').toLowerCase();
        if (!statusLower.includes(filterLower)) return false;
      }
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        return (m.machine || '').toLowerCase().includes(term) ||
               (m.process || '').toLowerCase().includes(term) ||
               (m.operator || '').toLowerCase().includes(term);
      }
      return true;
    });
  }, [machines, plant, filter, searchTerm]);

  // Stats with useMemo
  const stats = useMemo(() => ({
    total: machines.length,
    running: machines.filter(m => m && m.status && m.status.toLowerCase().includes('running')).length,
    idle: machines.filter(m => m && m.status && m.status.toLowerCase().includes('idle')).length,
    breakdown: machines.filter(m => m && m.status && m.status.toLowerCase().includes('breakdown')).length,
    maintenance: machines.filter(m => m && m.status && m.status.toLowerCase().includes('maintenance')).length,
  }), [machines]);

  const getStatusColor = useCallback((status) => {
    if (!status) return 'bg-gray-100 text-gray-800 border-gray-200';
    const statusLower = status.toLowerCase();
    if (statusLower.includes('running')) return 'bg-green-100 text-green-800 border-green-200';
    if (statusLower.includes('idle')) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (statusLower.includes('breakdown')) return 'bg-red-100 text-red-800 border-red-200';
    if (statusLower.includes('maintenance')) return 'bg-purple-100 text-purple-800 border-purple-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
  }, []);

  const getStatusIcon = useCallback((status) => {
    if (!status) return null;
    const statusLower = status.toLowerCase();
    if (statusLower.includes('running')) return <CheckCircleIcon className="h-5 w-5 text-green-600" />;
    if (statusLower.includes('idle')) return <ClockIcon className="h-5 w-5 text-yellow-600" />;
    if (statusLower.includes('breakdown')) return <XCircleIcon className="h-5 w-5 text-red-600" />;
    if (statusLower.includes('maintenance')) return <WrenchScrewdriverIcon className="h-5 w-5 text-purple-600" />;
    return null;
  }, []);

  const getEfficiencyColor = useCallback((efficiency) => {
    const eff = efficiency || 0;
    if (eff >= 90) return 'bg-green-600';
    if (eff >= 70) return 'bg-yellow-600';
    if (eff >= 50) return 'bg-orange-600';
    return 'bg-red-600';
  }, []);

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

  const overallAvailability = stats.total > 0 ? ((stats.running / stats.total) * 100).toFixed(1) : 0;

  // Loading state
  if (loading && !localStorage.getItem('excelDashboardData')) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading machine status...</p>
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
                <CpuChipIcon className="h-8 w-8 text-white" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-wider">GLADES INTERNATIONAL CORPORATION</h1>
              <p className="text-blue-200 text-sm mt-1">Machine Status Monitor • Real-time Dashboard</p>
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
          <div className="flex items-center space-x-2 bg-blue-800/50 px-4 py-2 rounded-lg">
            <ArrowPathIcon className="h-4 w-4 text-blue-300" />
            <span className="text-sm text-blue-200">Last Update: {formatTime(lastUpdate)}</span>
          </div>
          <div className="text-sm text-blue-200 bg-blue-800/30 px-4 py-2 rounded-lg">
            <ClockIcon className="h-4 w-4 inline mr-1" />
            {formatDate(dateTime)} {formatTime(dateTime)}
          </div>
        </div>
      </div>

      {/* No Data Alert */}
      {stats.total === 0 && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
          <div className="flex items-center">
            <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400 mr-2" />
            <p className="text-yellow-700">No machine status data available. Please upload an Excel file with machine status data.</p>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-600 hover:shadow-md transition-shadow">
          <p className="text-sm font-medium text-gray-600">Total Machines</p>
          <p className="text-3xl font-semibold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-500 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <CheckCircleIcon className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Running</p>
              <p className="text-3xl font-semibold text-green-600">{stats.running}</p>
              <p className="text-xs text-gray-400 mt-1">{stats.total > 0 ? ((stats.running / stats.total) * 100).toFixed(1) : 0}% of total</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-yellow-500 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <ClockIcon className="h-8 w-8 text-yellow-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Idle</p>
              <p className="text-3xl font-semibold text-yellow-600">{stats.idle}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-red-500 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <XCircleIcon className="h-8 w-8 text-red-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Breakdown</p>
              <p className="text-3xl font-semibold text-red-600">{stats.breakdown}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-500 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <WrenchScrewdriverIcon className="h-8 w-8 text-purple-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Maintenance</p>
              <p className="text-3xl font-semibold text-purple-600">{stats.maintenance}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center space-x-2">
            <FunnelIcon className="h-5 w-5 text-gray-400" />
            <span className="text-sm text-gray-600">Filters:</span>
          </div>
          <select
            value={plant}
            onChange={(e) => setPlant(e.target.value)}
            className="border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm px-3 py-2"
          >
            <option value="all">All Plants</option>
            <option value="P1">Plant 1</option>
            <option value="P2">Plant 2</option>
          </select>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm px-3 py-2"
          >
            <option value="all">All Status</option>
            <option value="Running">Running</option>
            <option value="Idle">Idle</option>
            <option value="Breakdown">Breakdown</option>
            <option value="Maintenance">Maintenance</option>
          </select>
          <input
            type="text"
            placeholder="Search machine, process, operator..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 min-w-[200px] border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm px-3 py-2"
          />
          <div className="text-sm text-gray-500">
            Showing {filteredMachines.length} of {machines.length} machines
          </div>
        </div>
      </div>

      {/* Machines Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-900">Machine Status Details</h3>
          <p className="text-sm text-gray-500 mt-1">Based on data from uploaded Excel file</p>
        </div>
        <div className="overflow-x-auto max-h-[500px]">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr className="border-b">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plant</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Process</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Machine</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Operator</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Efficiency</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Remarks</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredMachines.length > 0 ? (
                filteredMachines.map((machine) => (
                  <tr key={machine.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        machine.plant === 'P1' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {machine.plant || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{machine.process || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{machine.machine || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getStatusIcon(machine.status)}
                        <span className={`ml-2 px-2 py-1 text-xs rounded-full border ${getStatusColor(machine.status)}`}>
                          {machine.status || 'Unknown'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{machine.operator || 'N/A'}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-20 bg-gray-200 rounded-full h-2 mr-2">
                          <div 
                            className={`h-2 rounded-full ${getEfficiencyColor(machine.efficiency)}`}
                            style={{ width: `${Math.min(machine.efficiency || 0, 100)}%` }}
                          ></div>
                        </div>
                        <span className={`text-sm font-medium ${(machine.efficiency || 0) >= 90 ? 'text-green-600' : (machine.efficiency || 0) >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>
                          {machine.efficiency || 0}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={machine.remarks}>
                      {machine.remarks || 'N/A'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-400">
                    <CpuChipIcon className="h-12 w-12 mx-auto mb-2" />
                    <p>No machines found matching your filters</p>
                    {machines.length === 0 && (
                      <p className="text-xs mt-1">Please upload an Excel file with machine data</p>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
          <CpuChipIcon className="h-4 w-4 text-gray-400" />
        )}
        <span>GLADES INTERNATIONAL CORPORATION © {new Date().getFullYear()} • Machine Status Monitoring</span>
        <span className="mx-1">•</span>
        <span className="text-blue-600">Plant 1: {machines.filter(m => m.plant === 'P1').length} machines</span>
        <span className="mx-1">|</span>
        <span className="text-green-600">Overall Availability: {overallAvailability}%</span>
        {stats.total > 0 && (
          <span className="text-purple-600">| Running: {stats.running} | Idle: {stats.idle} | Breakdown: {stats.breakdown}</span>
        )}
      </div>
    </div>
  );
};

export default MachineStatus;