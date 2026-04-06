// ProductionDashboard.jsx - EXTRA SAFE VERSION
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useExcelData } from '../../context/ExcelDataContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  BuildingOfficeIcon,
  DocumentArrowUpIcon,
  ArrowPathIcon,
  ComputerDesktopIcon,
  FireIcon,
  PrinterIcon,
  BeakerIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import gladesLogo from '../../assets/images/image.png';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const ProductionDashboard = () => {
  const { excelData, loading, lastUpdate, uploadExcel, refreshData } = useExcelData();
  const [dateTime, setDateTime] = useState(new Date());
  const [chartKey, setChartKey] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fullscreenMode, setFullscreenMode] = useState(false);
  const [activeTab, setActiveTab] = useState('thermo');
  const [selectedPlant, setSelectedPlant] = useState('P1');
  const [selectedShift, setSelectedShift] = useState('A');
  const [logoError, setLogoError] = useState(false);

  // Auto-refresh every second for time display
  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Update charts when data or filters change
  useEffect(() => {
    setChartKey(prev => prev + 1);
  }, [excelData, selectedPlant, selectedShift]);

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
        toast.error(result?.message || 'Failed to upload Excel file', { id: toastId });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Error uploading file: ' + (error.message || 'Unknown error'), { id: toastId });
    } finally {
      setIsUploading(false);
      if (event.target) event.target.value = '';
    }
  }, [uploadExcel]);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const toastId = toast.loading('Refreshing data...');
    try {
      const result = await refreshData();
      if (result?.success) {
        toast.success('✅ Data refreshed successfully!', { id: toastId });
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

  // Toggle fullscreen
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setFullscreenMode(true);
    } else {
      document.exitFullscreen();
      setFullscreenMode(false);
    }
  }, []);

  // Format helpers
  const formatNumber = useCallback((value) => {
    if (value === undefined || value === null || isNaN(value)) return '0';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(0) + 'K';
    return num.toLocaleString();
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

  // ============ SAFE DATA ACCESS ============
  const machineStatus = useMemo(() => excelData.machineStatus || [], [excelData.machineStatus]);
  const hourlyProduction = useMemo(() => excelData.hourlyProduction || [], [excelData.hourlyProduction]);
  const capacityUtilization = useMemo(() => excelData.capacityUtilization || [], [excelData.capacityUtilization]);
  const attendance = useMemo(() => excelData.attendance || null, [excelData.attendance]);
  const downtime = useMemo(() => excelData.downtime || [], [excelData.downtime]);

  // ============ FILTER BY PLANT ============
  const filterByPlant = useCallback((machines) => {
    if (!machines || machines.length === 0) return [];
    if (selectedPlant === 'P1') {
      return machines.filter(m => 
        m.plant === 'P1' || 
        m.plant === 'Plant1' || 
        m.plant === 'PLANT 1' ||
        !m.plant ||
        m.plant === ''
      );
    } else {
      return machines.filter(m => 
        m.plant === 'P2' || 
        m.plant === 'Plant2' || 
        m.plant === 'PLANT 2'
      );
    }
  }, [selectedPlant]);

  // ============ FILTERED MACHINES ============
  const plantFilteredMachines = useMemo(() => filterByPlant(machineStatus), [filterByPlant, machineStatus]);
  
  const thermoExtrMachines = useMemo(() => {
    if (!plantFilteredMachines || plantFilteredMachines.length === 0) return [];
    return plantFilteredMachines.filter(m => 
      (m.process?.toLowerCase().includes('thermo') || 
       m.process?.toLowerCase().includes('extr') ||
       m.machine?.toLowerCase().includes('kmd') ||
       m.machine?.toLowerCase().includes('r8') ||
       m.machine?.toLowerCase().includes('r14') ||
       m.machine?.toLowerCase().includes('r16') ||
       m.machine?.toLowerCase().includes('r22') ||
       m.machine?.toLowerCase().includes('70k'))
    );
  }, [plantFilteredMachines]);
  
  const printingMachines = useMemo(() => {
    if (!plantFilteredMachines || plantFilteredMachines.length === 0) return [];
    return plantFilteredMachines.filter(m => 
      m.process?.toLowerCase().includes('print') ||
      m.machine?.toLowerCase().includes('vandam') ||
      m.machine?.toLowerCase().includes('omso')
    );
  }, [plantFilteredMachines]);
  
  const injectionMachines = useMemo(() => {
    if (!plantFilteredMachines || plantFilteredMachines.length === 0) return [];
    return plantFilteredMachines.filter(m => 
      m.process?.toLowerCase().includes('injection') ||
      m.machine?.toLowerCase().includes('im') ||
      m.machine?.toLowerCase().includes('icm')
    );
  }, [plantFilteredMachines]);

  // ============ METRICS ============
  const totalMachines = plantFilteredMachines.length || 0;
  
  const runningMachines = useMemo(() => {
    if (!plantFilteredMachines || plantFilteredMachines.length === 0) return 0;
    return plantFilteredMachines.filter(m => {
      const status = (m.status || '').toLowerCase();
      return status.includes('running') || status === 'running/operating';
    }).length;
  }, [plantFilteredMachines]);
  
  const breakdownMachines = useMemo(() => {
    if (!plantFilteredMachines || plantFilteredMachines.length === 0) return 0;
    return plantFilteredMachines.filter(m => {
      const status = (m.status || '').toLowerCase();
      return status.includes('breakdown');
    }).length;
  }, [plantFilteredMachines]);
  
  const idleMachines = useMemo(() => {
    if (!plantFilteredMachines || plantFilteredMachines.length === 0) return 0;
    return plantFilteredMachines.filter(m => {
      const status = (m.status || '').toLowerCase();
      return status.includes('idle') || status.includes('waiting');
    }).length;
  }, [plantFilteredMachines]);
  
  const maintenanceMachines = useMemo(() => {
    if (!plantFilteredMachines || plantFilteredMachines.length === 0) return 0;
    return plantFilteredMachines.filter(m => {
      const status = (m.status || '').toLowerCase();
      return status.includes('maintenance');
    }).length;
  }, [plantFilteredMachines]);
  
  const totalOutput = useMemo(() => {
    if (!capacityUtilization || capacityUtilization.length === 0) return 0;
    return capacityUtilization.reduce((sum, c) => sum + (c.totalVolume || 0), 0);
  }, [capacityUtilization]);
  
  const avgEfficiency = totalMachines > 0 ? Math.round((runningMachines / totalMachines) * 100) : 0;
  
  const totalDowntimeHours = useMemo(() => {
    if (!downtime || downtime.length === 0) return 0;
    return downtime.reduce((sum, d) => {
      const duration = d.duration || '0 mins';
      const hours = parseInt(duration.split(' ')[0], 10) || 0;
      return sum + hours;
    }, 0);
  }, [downtime]);

  // ============ ATTENDANCE - FILTERED BY SHIFT ============
  const getAttendanceTotal = useCallback((shift) => {
    if (!attendance) return 0;
    const shiftData = attendance[shift];
    if (!shiftData) return 0;
    return Object.values(shiftData).reduce((s, d) => s + (d?.actual || 0), 0);
  }, [attendance]);

  const getAttendancePlan = useCallback((shift) => {
    if (!attendance) return 0;
    const shiftData = attendance[shift];
    if (!shiftData) return 0;
    return Object.values(shiftData).reduce((s, d) => s + (d?.plan || 0), 0);
  }, [attendance]);

  const shiftAActual = getAttendanceTotal('shiftA');
  const shiftAPlan = getAttendancePlan('shiftA');
  const shiftBActual = getAttendanceTotal('shiftB');
  const shiftBPlan = getAttendancePlan('shiftB');
  
  const currentShiftActual = selectedShift === 'A' ? shiftAActual : shiftBActual;
  const currentShiftPlan = selectedShift === 'A' ? shiftAPlan : shiftBPlan;
  const currentShiftRate = currentShiftPlan > 0 ? ((currentShiftActual / currentShiftPlan) * 100).toFixed(1) : 0;
  
  const totalActual = shiftAActual + shiftBActual;
  const totalPlanned = shiftAPlan + shiftBPlan;
  const attendanceRate = totalPlanned > 0 ? (totalActual / totalPlanned * 100).toFixed(1) : 0;

  // ============ PRODUCTION TREND DATA ============
  const weeklyProduction = useMemo(() => {
    if (hourlyProduction && hourlyProduction.length > 0) {
      return hourlyProduction.slice(0, 5).map((p, i) => (p.total || 0) * (i + 1));
    }
    return [totalOutput * 0.65, totalOutput * 0.75, totalOutput * 0.85, totalOutput * 0.95, totalOutput || 10000];
  }, [hourlyProduction, totalOutput]);

  // ============ CHART DATA ============
  const productionChartData = useMemo(() => ({
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
    datasets: [
      {
        label: 'Actual Production',
        data: weeklyProduction,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
      },
      {
        label: 'Target Production',
        data: weeklyProduction.map(v => v * 1.05),
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.05)',
        borderWidth: 2,
        borderDash: [5, 5],
        tension: 0.4,
        fill: false,
        pointRadius: 0,
      },
    ],
  }), [weeklyProduction]);

  const machineStatusChartData = useMemo(() => ({
    labels: ['Running', 'Breakdown', 'Idle', 'Maintenance'],
    datasets: [{
      data: [runningMachines, breakdownMachines, idleMachines, maintenanceMachines],
      backgroundColor: [
        'rgba(34, 197, 94, 0.85)',
        'rgba(239, 68, 68, 0.85)',
        'rgba(245, 158, 11, 0.85)',
        'rgba(107, 114, 128, 0.85)',
      ],
      borderColor: ['rgb(34, 197, 94)', 'rgb(239, 68, 68)', 'rgb(245, 158, 11)', 'rgb(107, 114, 128)'],
      borderWidth: 2,
    }],
  }), [runningMachines, breakdownMachines, idleMachines, maintenanceMachines]);

  const capacityChartData = useMemo(() => ({
    labels: capacityUtilization.slice(0, 8).map(c => c.machine),
    datasets: [{
      label: 'Avg Capacity Utilization (%)',
      data: capacityUtilization.slice(0, 8).map(c => {
        const avg = ((c.octUtil || 0) + (c.novUtil || 0) + (c.decUtil || 0)) / 3;
        return avg * 100;
      }),
      backgroundColor: 'rgba(59, 130, 246, 0.7)',
      borderColor: 'rgb(59, 130, 246)',
      borderWidth: 1,
      borderRadius: 8,
    }],
  }), [capacityUtilization]);

  const downtimeChartData = useMemo(() => ({
    labels: downtime.slice(0, 6).map(d => d.machine),
    datasets: [{
      label: 'Downtime (Hours)',
      data: downtime.slice(0, 6).map(d => {
        const duration = d.duration || '0 mins';
        return parseInt(duration.split(' ')[0], 10) || 0;
      }),
      backgroundColor: 'rgba(239, 68, 68, 0.7)',
      borderColor: 'rgb(239, 68, 68)',
      borderWidth: 1,
      borderRadius: 8,
    }],
  }), [downtime]);

  // ============ CHART OPTIONS ============
  const lineOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label: (context) => {
            let label = context.dataset.label || '';
            if (label) label += ': ';
            if (context.parsed.y !== null) {
              if (context.parsed.y >= 1000000) {
                label += (context.parsed.y / 1000000).toFixed(1) + 'M';
              } else if (context.parsed.y >= 1000) {
                label += (context.parsed.y / 1000).toFixed(0) + 'K';
              } else {
                label += context.parsed.y;
              }
            }
            return label;
          }
        }
      },
    },
    scales: {
      y: { beginAtZero: true, title: { display: true, text: 'Production Volume', font: { size: 10 } }, ticks: { font: { size: 10 } } },
      x: { ticks: { font: { size: 10 } } }
    },
  }), []);

  const doughnutOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 10 }, usePointStyle: true, boxWidth: 8 } },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || '';
            const value = context.raw || 0;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
            return `${label}: ${value} (${percentage}%)`;
          }
        }
      }
    },
  }), []);

  const barOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { font: { size: 10 } } },
      tooltip: {
        callbacks: {
          label: (context) => `${context.dataset.label}: ${context.parsed.y.toFixed(1)}%`
        }
      }
    },
    scales: {
      y: { beginAtZero: true, max: 100, title: { display: true, text: 'Utilization (%)', font: { size: 10 } }, ticks: { font: { size: 9 } } },
      x: { ticks: { font: { size: 9 } } }
    },
  }), []);

  const downtimeBarOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { font: { size: 10 } } } },
    scales: {
      y: { beginAtZero: true, title: { display: true, text: 'Hours', font: { size: 10 } }, ticks: { font: { size: 9 } } },
      x: { ticks: { font: { size: 9 } } }
    },
  }), []);

  // Helper functions
  const getStatusColor = useCallback((status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('running')) return 'bg-green-100 text-green-800';
    if (s.includes('breakdown')) return 'bg-red-100 text-red-800';
    if (s.includes('idle')) return 'bg-yellow-100 text-yellow-800';
    if (s.includes('maintenance')) return 'bg-orange-100 text-orange-800';
    return 'bg-gray-100 text-gray-800';
  }, []);

  const getMachineEfficiency = useCallback((machineName) => {
    if (!hourlyProduction || hourlyProduction.length === 0) return '0';
    const prod = hourlyProduction.find(p => 
      p.machine?.toLowerCase() === machineName?.toLowerCase() ||
      machineName?.toLowerCase().includes(p.machine?.toLowerCase() || '')
    );
    if (prod && prod.total && prod.plan && prod.plan > 0) {
      return ((prod.total / prod.plan) * 100).toFixed(1);
    }
    if (!capacityUtilization || capacityUtilization.length === 0) return '0';
    const cap = capacityUtilization.find(c => 
      c.machine?.toLowerCase() === machineName?.toLowerCase()
    );
    if (cap) {
      const avgUtil = ((cap.octUtil || 0) + (cap.novUtil || 0) + (cap.decUtil || 0)) / 3;
      return (avgUtil * 100).toFixed(1);
    }
    return '0';
  }, [hourlyProduction, capacityUtilization]);

  // Get current machines based on active tab
  const currentMachines = useMemo(() => {
    let machines = [];
    if (activeTab === 'thermo') {
      machines = [...(thermoExtrMachines || []), ...(printingMachines || [])].slice(0, 12);
    } else {
      machines = (injectionMachines || []).slice(0, 12);
    }
    
    return machines.map((m, idx) => ({
      id: `${m.machine}-${idx}`,
      name: m.machine || 'Unknown',
      product: m.remarks || m.sku || 'No Data',
      efficiency: parseFloat(getMachineEfficiency(m.machine)),
      status: m.status || 'Unknown'
    }));
  }, [activeTab, thermoExtrMachines, printingMachines, injectionMachines, getMachineEfficiency]);

  // Loading state
  const hasCachedData = typeof localStorage !== 'undefined' && localStorage.getItem('excelDashboardData');
  if (loading && !hasCachedData) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading production data...</p>
          <p className="text-xs text-gray-400 mt-2">Please upload an Excel file to get started</p>
        </div>
      </div>
    );
  }

  // Empty state
  if (totalMachines === 0 && !loading && machineStatus.length === 0 && !hasCachedData) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center max-w-md mx-auto p-8 bg-white rounded-xl shadow-lg">
          <ExclamationTriangleIcon className="h-16 w-16 text-yellow-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">No Data Available</h2>
          <p className="text-gray-600 mb-4">Please upload an Excel file to view the production dashboard.</p>
          <label className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg cursor-pointer transition-colors inline-flex items-center">
            <DocumentArrowUpIcon className="h-5 w-5 mr-2" />
            Upload Excel File
            <input type="file" accept=".xlsx,.xls,.xlsm,.csv" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white border-b shadow-sm sticky top-0 z-10">
        <div className="px-6 py-4">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div className="flex items-center space-x-4">
              <div className="h-12 w-12 bg-blue-900 rounded-lg flex items-center justify-center overflow-hidden">
                {!logoError ? (
                  <img 
                    src={gladesLogo} 
                    alt="Logo" 
                    className="h-10 w-10 object-contain" 
                    onError={() => setLogoError(true)} 
                  />
                ) : (
                  <BuildingOfficeIcon className="h-8 w-8 text-white" />
                )}
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">GLADES INTERNATIONAL CORPORATION</h1>
                <p className="text-xs text-gray-500">Production Monitoring System</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={toggleFullscreen} 
                className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition"
              >
                <ComputerDesktopIcon className="h-4 w-4 inline mr-1" />
                {fullscreenMode ? 'Exit' : 'Fullscreen'}
              </button>
              <button 
                onClick={handleRefresh} 
                disabled={isRefreshing} 
                className="px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition disabled:opacity-50"
              >
                <ArrowPathIcon className={`h-4 w-4 inline mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <label className="px-3 py-1.5 text-sm bg-blue-600 text-white hover:bg-blue-700 rounded-lg cursor-pointer transition">
                <DocumentArrowUpIcon className="h-4 w-4 inline mr-1" />
                Upload Excel
                <input 
                  type="file" 
                  accept=".xlsx,.xls,.xlsm,.csv" 
                  onChange={handleFileUpload} 
                  className="hidden" 
                  disabled={isUploading} 
                />
              </label>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap justify-between text-xs text-gray-400">
            <div className="flex items-center space-x-4">
              <span>Last Update: {formatTime(lastUpdate)}</span>
              <span>{formatDate(dateTime)} {formatTime(dateTime)}</span>
            </div>
            {totalMachines > 0 && (
              <div className="text-green-600">
                ✓ Data loaded: {totalMachines} machines for Plant {selectedPlant === 'P1' ? '1' : '2'}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Plant and Shift Selection */}
        <div className="bg-white rounded-lg shadow-sm border p-4 mb-6 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center space-x-6">
            {/* Plant Selector */}
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Plant:</span>
              <div className="flex bg-gray-100 rounded-lg p-0.5">
                <button
                  onClick={() => setSelectedPlant('P1')}
                  className={`px-4 py-1.5 text-sm rounded-md transition ${
                    selectedPlant === 'P1' 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Plant 1
                </button>
                <button
                  onClick={() => setSelectedPlant('P2')}
                  className={`px-4 py-1.5 text-sm rounded-md transition ${
                    selectedPlant === 'P2' 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Plant 2
                </button>
              </div>
            </div>
            
            {/* Shift Selector */}
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium text-gray-700">Shift:</span>
              <div className="flex bg-gray-100 rounded-lg p-0.5">
                <button
                  onClick={() => setSelectedShift('A')}
                  className={`px-4 py-1.5 text-sm rounded-md transition ${
                    selectedShift === 'A' 
                      ? 'bg-green-600 text-white' 
                      : 'text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Shift A
                </button>
                <button
                  onClick={() => setSelectedShift('B')}
                  className={`px-4 py-1.5 text-sm rounded-md transition ${
                    selectedShift === 'B' 
                      ? 'bg-green-600 text-white' 
                      : 'text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Shift B
                </button>
              </div>
            </div>
          </div>
          
          {/* Summary Stats */}
          <div className="flex items-center space-x-3 text-sm">
            <div className="flex items-center space-x-1 bg-gray-100 px-3 py-1 rounded-full">
              <FireIcon className="h-4 w-4 text-orange-500" />
              <span className="font-medium">Thermo: {(thermoExtrMachines?.length || 0) + (printingMachines?.length || 0)}</span>
            </div>
            <div className="flex items-center space-x-1 bg-gray-100 px-3 py-1 rounded-full">
              <BeakerIcon className="h-4 w-4 text-purple-500" />
              <span className="font-medium">Injection: {injectionMachines?.length || 0}</span>
            </div>
          </div>
        </div>

        {/* Main Content - Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Machine Status Cards */}
          <div className="lg:col-span-2 space-y-6">
            {/* Tab Navigation */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="flex border-b">
                <button
                  onClick={() => setActiveTab('thermo')}
                  className={`px-6 py-3 text-sm font-medium transition ${
                    activeTab === 'thermo' 
                      ? 'border-b-2 border-blue-600 text-blue-600' 
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  Thermo-Print-Extr ({(thermoExtrMachines?.length || 0) + (printingMachines?.length || 0)})
                </button>
                <button
                  onClick={() => setActiveTab('injection')}
                  className={`px-6 py-3 text-sm font-medium transition ${
                    activeTab === 'injection' 
                      ? 'border-b-2 border-blue-600 text-blue-600' 
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  INJ.-ICM-Labeling ({injectionMachines?.length || 0})
                </button>
              </div>
            </div>

            {/* Machine Cards Grid */}
            {currentMachines.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentMachines.map((machine) => (
                  <div key={machine.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition">
                    <div className="p-4 border-b bg-gray-50">
                      <h3 className="font-bold text-gray-800">{machine.name}</h3>
                      <span className={`inline-block text-xs px-2 py-0.5 rounded-full mt-1 ${getStatusColor(machine.status)}`}>
                        {machine.status || 'Unknown'}
                      </span>
                    </div>
                    <div className="p-4">
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{machine.product}</p>
                      <div className="flex justify-between items-center mt-3">
                        <span className="text-xs text-gray-500">Efficiency</span>
                        <div className="flex items-center space-x-2 w-full ml-4">
                          <div className="flex-1 bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${machine.efficiency >= 70 ? 'bg-green-500' : machine.efficiency > 0 ? 'bg-yellow-500' : 'bg-red-500'}`}
                              style={{ width: `${Math.min(machine.efficiency, 100)}%` }}
                            />
                          </div>
                          <span className={`text-sm font-bold ${machine.efficiency >= 70 ? 'text-green-600' : machine.efficiency > 0 ? 'text-yellow-600' : 'text-red-600'}`}>
                            {machine.efficiency}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
                <ExclamationTriangleIcon className="h-12 w-12 text-yellow-400 mx-auto mb-3" />
                <p className="text-gray-500">No machine data found in Excel file for Plant {selectedPlant === 'P1' ? '1' : '2'}</p>
                <p className="text-sm text-gray-400 mt-1">Please upload an Excel file with Machine Status sheet</p>
              </div>
            )}

            {/* Attendance Section - Shows Selected Shift */}
            {attendance && (
              <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
                <div className="px-4 py-3 border-b bg-gray-50">
                  <h3 className="font-semibold text-gray-800">ATTENDANCE - SHIFT {selectedShift}</h3>
                </div>
                <div className="p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <p className="text-xs text-gray-500">Present</p>
                      <p className="text-2xl font-bold text-blue-600">{currentShiftActual}</p>
                      <p className="text-xs text-gray-400">out of {currentShiftPlan}</p>
                    </div>
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <p className="text-xs text-gray-500">Attendance Rate</p>
                      <p className="text-2xl font-bold text-green-600">{currentShiftRate}%</p>
                      <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                        <div className="bg-green-500 h-1.5 rounded-full" style={{ width: `${currentShiftRate}%` }} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 text-center text-sm">
                    <span className="font-semibold">Overall Attendance Rate: {attendanceRate}%</span>
                    <span className="mx-2">|</span>
                    <span>{totalActual}/{totalPlanned} Total Present</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Charts */}
          <div className="space-y-6">
            {/* Machine Status Chart */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="font-semibold text-gray-800 mb-3">Machine Status - Plant {selectedPlant === 'P1' ? '1' : '2'}</h3>
              <div className="h-48">
                <Doughnut key={`doughnut-${chartKey}`} data={machineStatusChartData} options={doughnutOptions} />
              </div>
              <div className="grid grid-cols-4 gap-2 mt-3 text-center text-xs">
                <div><div className="font-bold text-green-600">{runningMachines}</div><div>Running</div></div>
                <div><div className="font-bold text-red-600">{breakdownMachines}</div><div>Breakdown</div></div>
                <div><div className="font-bold text-yellow-600">{idleMachines}</div><div>Idle</div></div>
                <div><div className="font-bold text-gray-600">{maintenanceMachines}</div><div>Maint</div></div>
              </div>
            </div>

            {/* Production Trend Chart */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="font-semibold text-gray-800 mb-3">Production Trend</h3>
              <div className="h-48">
                <Line key={`line-${chartKey}`} data={productionChartData} options={lineOptions} />
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white rounded-lg shadow-sm border p-3 text-center">
                <p className="text-xs text-gray-500">Total Output</p>
                <p className="text-xl font-bold text-purple-600">{(totalOutput / 1000000).toFixed(1)}M</p>
              </div>
              <div className="bg-white rounded-lg shadow-sm border p-3 text-center">
                <p className="text-xs text-gray-500">Availability</p>
                <p className="text-xl font-bold text-green-600">{avgEfficiency}%</p>
              </div>
              <div className="bg-white rounded-lg shadow-sm border p-3 text-center">
                <p className="text-xs text-gray-500">Downtime</p>
                <p className="text-xl font-bold text-red-600">{totalDowntimeHours}h</p>
              </div>
              <div className="bg-white rounded-lg shadow-sm border p-3 text-center">
                <p className="text-xs text-gray-500">Attendance</p>
                <p className="text-xl font-bold text-indigo-600">{attendanceRate}%</p>
              </div>
            </div>

            {/* Capacity Utilization Chart */}
            {capacityUtilization.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border p-4">
                <h3 className="font-semibold text-gray-800 mb-3">Capacity Utilization</h3>
                <div className="h-48">
                  <Bar key={`bar-${chartKey}`} data={capacityChartData} options={barOptions} />
                </div>
              </div>
            )}

            {/* Downtime Chart */}
            {downtime.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border p-4">
                <h3 className="font-semibold text-gray-800 mb-3">Top Downtime</h3>
                <div className="h-48">
                  <Bar key={`downtime-${chartKey}`} data={downtimeChartData} options={downtimeBarOptions} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-gray-400 py-4 border-t">
          <p>GLADES INTERNATIONAL CORPORATION © {new Date().getFullYear()} • Production Monitoring System</p>
          <p className="mt-1">Plant {selectedPlant === 'P1' ? '1' : '2'} • Shift {selectedShift} • {totalMachines} machines monitored</p>
        </div>
      </div>
    </div>
  );
};

export default ProductionDashboard;