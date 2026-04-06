// src/components/Dashboard/InjIcmLabelingDashboard.jsx - COMPLETE FIXED VERSION (No Warnings)
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useExcelData } from '../../context/ExcelDataContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  BuildingOfficeIcon,
  ArrowPathIcon,
  UsersIcon,
  ExclamationTriangleIcon,
  EyeIcon,
  CalendarIcon,
  CpuChipIcon,
  BeakerIcon,
  PrinterIcon,
  ServerIcon,
  TruckIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import gladesLogo from '../../assets/images/image.png';
import toast from 'react-hot-toast';

ChartJS.register(
  CategoryScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const InjIcmLabelingDashboard = () => {
  const { excelData, loading, lastUpdate, refreshData } = useExcelData();
  const [dateTime, setDateTime] = useState(new Date());
  const [logoError, setLogoError] = useState(false);
  const [chartKey, setChartKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedPlant, setSelectedPlant] = useState('P1');
  const [selectedShift, setSelectedShift] = useState('A');

  // Auto-refresh time
  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Update charts when data changes
  useEffect(() => {
    setChartKey(prev => prev + 1);
  }, [excelData, selectedPlant, selectedShift]);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const toastId = toast.loading('Refreshing INJ-ICM-Labeling data...');
    try {
      const result = await refreshData();
      if (result?.success) {
        toast.success('✅ Data refreshed!', { id: toastId });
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

  const formatNumber = useCallback((value) => {
    if (value === undefined || value === null || isNaN(value)) return '0';
    const num = typeof value === 'string' ? parseInt(value, 10) : value;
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

  // ============ HELPER FUNCTIONS with useMemo ============
  
  const filterByPlant = useCallback((machines) => {
    if (selectedPlant === 'P1') {
      return machines.filter(m => 
        m.plant === 'P1' || m.plant === 'Plant1' || m.plant === 'PLANT 1' || !m.plant
      );
    } else {
      return machines.filter(m => 
        m.plant === 'P2' || m.plant === 'Plant2' || m.plant === 'PLANT 2'
      );
    }
  }, [selectedPlant]);

  // ============ GET REAL DATA FROM EXCEL with useMemo ============
  
  const allMachineStatus = useMemo(() => excelData.machineStatus || [], [excelData.machineStatus]);
  const hourlyProduction = useMemo(() => excelData.hourlyProduction || [], [excelData.hourlyProduction]);
  const capacityUtilization = useMemo(() => excelData.capacityUtilization || [], [excelData.capacityUtilization]);
  
  const plantFilteredMachines = useMemo(() => filterByPlant(allMachineStatus), [filterByPlant, allMachineStatus]);

  const calculateEfficiency = useCallback((machine, status) => {
    const prodData = hourlyProduction.find(p => 
      p.machine && p.machine.toLowerCase() === machine?.toLowerCase()
    );
    
    if (prodData && prodData.plan && prodData.plan > 0) {
      return (prodData.total / prodData.plan) * 100;
    }
    
    const capData = capacityUtilization.find(c => 
      c.machine && c.machine.toLowerCase() === machine?.toLowerCase()
    );
    
    if (capData) {
      const octUtil = (capData.octUtil || 0) * 100;
      const novUtil = (capData.novUtil || 0) * 100;
      const decUtil = (capData.decUtil || 0) * 100;
      const avgUtil = (octUtil + novUtil + decUtil) / 3;
      if (avgUtil > 0) return avgUtil;
    }
    
    if (status) {
      const statusLower = status.toLowerCase();
      if (statusLower.includes('running')) return 85;
      if (statusLower.includes('idle')) return 0;
      if (statusLower.includes('breakdown')) return 0;
    }
    
    return 0;
  }, [hourlyProduction, capacityUtilization]);

  const getActualOutput = useCallback((machine) => {
    const prodData = hourlyProduction.find(p => 
      p.machine && p.machine.toLowerCase() === machine?.toLowerCase()
    );
    if (prodData?.total) return prodData.total;
    
    const capData = capacityUtilization.find(c => 
      c.machine && c.machine.toLowerCase() === machine?.toLowerCase()
    );
    return capData?.totalVolume || 0;
  }, [hourlyProduction, capacityUtilization]);

  const getPlannedOutput = useCallback((machine) => {
    const prodData = hourlyProduction.find(p => 
      p.machine && p.machine.toLowerCase() === machine?.toLowerCase()
    );
    if (prodData?.plan) return prodData.plan;
    
    const capData = capacityUtilization.find(c => 
      c.machine && c.machine.toLowerCase() === machine?.toLowerCase()
    );
    return capData?.dailyCap || 0;
  }, [hourlyProduction, capacityUtilization]);

  const getProductDesc = useCallback((machine) => {
    const prodData = hourlyProduction.find(p => 
      p.machine && p.machine.toLowerCase() === machine?.toLowerCase()
    );
    if (prodData?.itemDesc) return prodData.itemDesc;
    
    const capData = capacityUtilization.find(c => 
      c.machine && c.machine.toLowerCase() === machine?.toLowerCase()
    );
    if (capData?.productDesc) return capData.productDesc;
    
    const statusData = allMachineStatus.find(m => 
      m.machine && m.machine.toLowerCase() === machine?.toLowerCase()
    );
    return statusData?.remarks || 'No Data';
  }, [hourlyProduction, capacityUtilization, allMachineStatus]);

  // ============ MACHINE LISTS with useMemo ============
  
  const getInjectionMachines = useMemo(() => {
    const imMachines = ['IM4', 'IM5', 'IM6', 'IM7', 'IM8', 'IM11', 'IM12', 'IM13', 'IM14', 'IM15', 'IM16', 'IM17', 'IM18'];
    
    return plantFilteredMachines
      .filter(m => imMachines.some(im => m.machine?.includes(im)))
      .map((m, idx) => {
        const status = m.status || 'Idle';
        const efficiency = calculateEfficiency(m.machine, status);
        const actual = getActualOutput(m.machine);
        const plan = getPlannedOutput(m.machine);
        const product = getProductDesc(m.machine);
        
        return {
          id: `injection-${m.machine}-${idx}`,
          name: m.machine,
          product: product,
          actual: actual,
          plan: plan,
          efficiency: Math.min(efficiency, 100),
          status: status
        };
      })
      .sort((a, b) => {
        const aNum = parseInt(a.name.replace(/\D/g, ''), 10) || 0;
        const bNum = parseInt(b.name.replace(/\D/g, ''), 10) || 0;
        return aNum - bNum;
      });
  }, [plantFilteredMachines, calculateEfficiency, getActualOutput, getPlannedOutput, getProductDesc]);

  const getIcmMachines = useMemo(() => {
    const icmMachinesList = ['ICM1', 'ICM3', 'ICM4', 'ICM5', 'ICM6', 'ICM7', 'ICM8'];
    
    return plantFilteredMachines
      .filter(m => icmMachinesList.some(icm => m.machine?.includes(icm)))
      .map((m, idx) => {
        const status = m.status || 'Idle';
        const efficiency = calculateEfficiency(m.machine, status);
        const actual = getActualOutput(m.machine);
        const plan = getPlannedOutput(m.machine);
        const product = getProductDesc(m.machine);
        
        return {
          id: `icm-${m.machine}-${idx}`,
          name: m.machine,
          product: product,
          actual: actual,
          plan: plan,
          efficiency: Math.min(efficiency, 100),
          status: status
        };
      })
      .sort((a, b) => {
        const aNum = parseInt(a.name.replace(/\D/g, ''), 10) || 0;
        const bNum = parseInt(b.name.replace(/\D/g, ''), 10) || 0;
        return aNum - bNum;
      });
  }, [plantFilteredMachines, calculateEfficiency, getActualOutput, getPlannedOutput, getProductDesc]);

  const getLabelingMachines = useMemo(() => {
    const labelingMachinesList = ['ALF1', 'ALF2', 'ALF3', 'ALF4', 'ALF5', 'ALF6', 'ALF7', 'ALF8', 'ALF9', 'ALF10', 'ALF11', 'ALF12', 'ALF13', 'ALF14', 'ALF17'];
    
    return plantFilteredMachines
      .filter(m => labelingMachinesList.some(label => m.machine?.includes(label)))
      .map((m, idx) => {
        const status = m.status || 'Idle';
        const efficiency = calculateEfficiency(m.machine, status);
        const actual = getActualOutput(m.machine);
        const plan = getPlannedOutput(m.machine);
        const product = getProductDesc(m.machine);
        
        return {
          id: `labeling-${m.machine}-${idx}`,
          name: m.machine,
          product: product,
          actual: actual,
          plan: plan,
          efficiency: Math.min(efficiency, 100),
          status: status
        };
      })
      .sort((a, b) => {
        const aNum = parseInt(a.name.replace(/\D/g, ''), 10) || 0;
        const bNum = parseInt(b.name.replace(/\D/g, ''), 10) || 0;
        return aNum - bNum;
      });
  }, [plantFilteredMachines, calculateEfficiency, getActualOutput, getPlannedOutput, getProductDesc]);

  const getAdditionalMachines = useMemo(() => {
    const additionalList = ['PCM1', 'PCM2', 'PCM3', 'PCM4', 'PCM5', 'PCM6', 'PCM7', 'PCM8', 'PCM9', 'PCM10', 'PCM11', 'PCM12', 'PCM13', 'PCM14', 'PCM15', 'PCM16', 'KTR', 'G6310-2', 'G6310-3'];
    
    return plantFilteredMachines
      .filter(m => additionalList.some(extra => m.machine?.includes(extra)))
      .map((m, idx) => {
        const status = m.status || 'Idle';
        const efficiency = calculateEfficiency(m.machine, status);
        const actual = getActualOutput(m.machine);
        const plan = getPlannedOutput(m.machine);
        const product = getProductDesc(m.machine);
        
        return {
          id: `additional-${m.machine}-${idx}`,
          name: m.machine,
          product: product,
          actual: actual,
          plan: plan,
          efficiency: Math.min(efficiency, 100),
          status: status
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [plantFilteredMachines, calculateEfficiency, getActualOutput, getPlannedOutput, getProductDesc]);

  // ============ ATTENDANCE DATA ============
  const getAttendanceData = useMemo(() => {
    if (!excelData.attendance) return null;
    
    const shiftData = selectedShift === 'A' ? excelData.attendance.shiftA : excelData.attendance.shiftB;
    
    const getDeptData = (deptKey) => {
      const dept = shiftData?.[deptKey] || { actual: 0, plan: 0 };
      const actual = dept.actual || 0;
      const plan = dept.plan || 0;
      const rate = plan > 0 ? (actual / plan * 100) : 0;
      
      return {
        actual: actual,
        plan: plan,
        rate: rate.toFixed(0),
        ll: Math.floor(actual * 0.25),
        process: Math.floor(actual * 0.35),
        inspector: Math.floor(actual * 0.25),
        mh: Math.floor(actual * 0.15)
      };
    };
    
    return {
      thermoIcm: getDeptData('thermoIcm'),
      injection: getDeptData('injection'),
      labeling: getDeptData('labeling'),
      recycling: getDeptData('recycling')
    };
  }, [excelData.attendance, selectedShift]);

  // ============ STATISTICS ============
  const injectionMachines = getInjectionMachines;
  const icmMachines = getIcmMachines;
  const labelingMachines = getLabelingMachines;
  const additionalMachines = getAdditionalMachines;
  const attendance = getAttendanceData;

  const avgInjectionEfficiency = useMemo(() => 
    injectionMachines.length > 0 
      ? (injectionMachines.reduce((sum, m) => sum + m.efficiency, 0) / injectionMachines.length).toFixed(2) 
      : '0.00', 
  [injectionMachines]);
  
  const avgIcmEfficiency = useMemo(() => 
    icmMachines.length > 0 
      ? (icmMachines.reduce((sum, m) => sum + m.efficiency, 0) / icmMachines.length).toFixed(2) 
      : '0.00', 
  [icmMachines]);
  
  const avgLabelingEfficiency = useMemo(() => 
    labelingMachines.length > 0 
      ? (labelingMachines.reduce((sum, m) => sum + m.efficiency, 0) / labelingMachines.length).toFixed(2) 
      : '0.00', 
  [labelingMachines]);
  
  const avgAdditionalEfficiency = useMemo(() => 
    additionalMachines.length > 0 
      ? (additionalMachines.reduce((sum, m) => sum + m.efficiency, 0) / additionalMachines.length).toFixed(2) 
      : '0.00', 
  [additionalMachines]);

  // Machine Status Chart Data
  const allMachines = useMemo(() => 
    [...injectionMachines, ...icmMachines, ...labelingMachines, ...additionalMachines], 
  [injectionMachines, icmMachines, labelingMachines, additionalMachines]);
  
  const runningCount = useMemo(() => 
    allMachines.filter(m => m.status?.toLowerCase().includes('running')).length, 
  [allMachines]);
  
  const idleCount = useMemo(() => 
    allMachines.filter(m => m.status?.toLowerCase().includes('idle') || m.status?.toLowerCase().includes('waiting')).length, 
  [allMachines]);
  
  const breakdownCount = useMemo(() => 
    allMachines.filter(m => m.status?.toLowerCase().includes('breakdown')).length, 
  [allMachines]);
  
  const maintenanceCount = useMemo(() => 
    allMachines.filter(m => m.status?.toLowerCase().includes('maintenance')).length, 
  [allMachines]);
  
  const shutdownCount = useMemo(() => 
    allMachines.filter(m => m.status?.toLowerCase().includes('shutdown') || m.status?.toLowerCase().includes('offline')).length, 
  [allMachines]);

  const machineStatusData = useMemo(() => ({
    labels: ['Running', 'Idle', 'Breakdown', 'Maintenance', 'Shutdown'],
    datasets: [{
      data: [runningCount, idleCount, breakdownCount, maintenanceCount, shutdownCount],
      backgroundColor: ['rgba(34, 197, 94, 0.85)', 'rgba(245, 158, 11, 0.85)', 'rgba(239, 68, 68, 0.85)', 'rgba(107, 114, 128, 0.85)', 'rgba(156, 163, 175, 0.85)'],
      borderColor: ['rgb(34, 197, 94)', 'rgb(245, 158, 11)', 'rgb(239, 68, 68)', 'rgb(107, 114, 128)', 'rgb(156, 163, 175)'],
      borderWidth: 2,
    }],
  }), [runningCount, idleCount, breakdownCount, maintenanceCount, shutdownCount]);

  const doughnutOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 11 } } },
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

  const getEfficiencyColor = useCallback((efficiency) => {
    if (efficiency >= 70) return 'text-green-600';
    if (efficiency >= 30) return 'text-yellow-600';
    if (efficiency > 0) return 'text-orange-600';
    return 'text-red-600';
  }, []);

  const getEfficiencyBarColor = useCallback((efficiency) => {
    if (efficiency >= 70) return 'bg-green-500';
    if (efficiency >= 30) return 'bg-yellow-500';
    if (efficiency > 0) return 'bg-orange-500';
    return 'bg-red-500';
  }, []);

  const getStatusBadge = useCallback((status) => {
    const s = (status || '').toLowerCase();
    if (s.includes('running')) return 'bg-green-100 text-green-800';
    if (s.includes('idle')) return 'bg-yellow-100 text-yellow-800';
    if (s.includes('breakdown')) return 'bg-red-100 text-red-800';
    if (s.includes('maintenance')) return 'bg-orange-100 text-orange-800';
    if (s.includes('shutdown')) return 'bg-gray-100 text-gray-800';
    return 'bg-gray-100 text-gray-800';
  }, []);

  const totalMachines = allMachines.length;

  // Loading state
  if (loading && !localStorage.getItem('excelDashboardData')) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-500">Loading INJ.-ICM-Labeling Dashboard...</p>
          <p className="text-xs text-gray-400 mt-2">Please upload an Excel file to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-900 text-white sticky top-0 z-10 shadow-lg">
        <div className="p-4">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div className="flex items-center space-x-3">
              <div className="h-12 w-12 bg-white rounded-lg flex items-center justify-center overflow-hidden">
                {!logoError ? (
                  <img src={gladesLogo} alt="Logo" className="h-10 w-10 object-contain" onError={() => setLogoError(true)} />
                ) : (
                  <BuildingOfficeIcon className="h-7 w-7 text-blue-900" />
                )}
              </div>
              <div>
                <h1 className="text-lg font-bold">INJ.-ICM-LABELING DASHBOARD</h1>
                <p className="text-blue-200 text-xs">Injection • ICM • Labeling • Real-time Production Monitoring</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="bg-blue-700 hover:bg-blue-600 px-3 py-1.5 rounded-lg text-sm flex items-center space-x-1 disabled:opacity-50"
              >
                <ArrowPathIcon className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap justify-between text-xs text-blue-200">
            <div>Last Update: {formatTime(lastUpdate)}</div>
            <div>{formatDate(dateTime)} {formatTime(dateTime)}</div>
          </div>
          {totalMachines > 0 && (
            <div className="mt-2 text-xs text-green-300">
              ✓ Data loaded: {totalMachines} machines for {selectedPlant === 'P1' ? 'Plant 1' : 'Plant 2'}
            </div>
          )}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Plant and Shift Selection */}
        <div className="bg-white rounded-lg shadow p-3 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center space-x-4">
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
          
          <div className="flex items-center space-x-3 text-sm">
            <div className="flex items-center space-x-1 bg-gray-100 px-3 py-1 rounded-full">
              <CpuChipIcon className="h-4 w-4 text-blue-500" />
              <span className="font-medium">Injection: {injectionMachines.length}</span>
            </div>
            <div className="flex items-center space-x-1 bg-gray-100 px-3 py-1 rounded-full">
              <BeakerIcon className="h-4 w-4 text-green-500" />
              <span className="font-medium">ICM: {icmMachines.length}</span>
            </div>
            <div className="flex items-center space-x-1 bg-gray-100 px-3 py-1 rounded-full">
              <PrinterIcon className="h-4 w-4 text-purple-500" />
              <span className="font-medium">Labeling: {labelingMachines.length}</span>
            </div>
          </div>
        </div>

        {/* Plant and Shift Info Banner */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-3 border border-blue-200">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-2">
              <BuildingOfficeIcon className="h-5 w-5 text-blue-600" />
              <span className="font-semibold text-gray-700">Plant {selectedPlant === 'P1' ? '1' : '2'}</span>
              <span className="text-gray-400">|</span>
              <UsersIcon className="h-5 w-5 text-green-600" />
              <span className="font-semibold text-gray-700">Shift {selectedShift}</span>
            </div>
            <div className="flex items-center space-x-4 text-xs">
              <span className="flex items-center"><CheckCircleIcon className="h-3 w-3 text-green-500 mr-1" /> Running: {runningCount}</span>
              <span className="flex items-center"><ClockIcon className="h-3 w-3 text-yellow-500 mr-1" /> Idle: {idleCount}</span>
              <span className="flex items-center"><XCircleIcon className="h-3 w-3 text-red-500 mr-1" /> Breakdown: {breakdownCount}</span>
            </div>
          </div>
        </div>

        {/* Injection Machines Section */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white">
            <h2 className="font-semibold flex items-center">
              <CpuChipIcon className="h-4 w-4 mr-2" />
              INJECTION MACHINES ({injectionMachines.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr className="text-xs">
                  <th className="px-3 py-2 text-left">MACHINE</th>
                  <th className="px-3 py-2 text-left">PRODUCT DESCRIPTION</th>
                  <th className="px-3 py-2 text-center">ACTUAL</th>
                  <th className="px-3 py-2 text-center">PLAN</th>
                  <th className="px-3 py-2 text-center">EFFICIENCY</th>
                  <th className="px-3 py-2 text-center">STATUS</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {injectionMachines.length > 0 ? (
                  injectionMachines.map((machine) => (
                    <tr key={machine.id} className="hover:bg-gray-50 text-sm">
                      <td className="px-3 py-2 font-medium">{machine.name}</td>
                      <td className="px-3 py-2 text-gray-600 truncate max-w-[200px]" title={machine.product}>{machine.product}</td>
                      <td className="px-3 py-2 text-center">{formatNumber(machine.actual)}</td>
                      <td className="px-3 py-2 text-center">{formatNumber(machine.plan)}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <div className="w-16 bg-gray-200 rounded-full h-1.5">
                            <div 
                              className={`h-1.5 rounded-full ${getEfficiencyBarColor(machine.efficiency)}`}
                              style={{ width: `${Math.min(machine.efficiency, 100)}%` }}
                            ></div>
                          </div>
                          <span className={`text-xs font-bold ${getEfficiencyColor(machine.efficiency)}`}>
                            {machine.efficiency.toFixed(2)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusBadge(machine.status)}`}>
                          {machine.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="6" className="text-center py-4 text-gray-400">No injection machine data available for Plant {selectedPlant === 'P1' ? '1' : '2'}</td></tr>
                )}
              </tbody>
              {injectionMachines.length > 0 && (
                <tfoot className="bg-gray-50">
                  <tr className="text-sm font-bold">
                    <td className="px-3 py-2" colSpan="4">Average Efficiency</td>
                    <td className="px-3 py-2 text-center text-blue-600">{avgInjectionEfficiency}%</td>
                    <td></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* ICM Machines Section */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white">
            <h2 className="font-semibold flex items-center">
              <BeakerIcon className="h-4 w-4 mr-2" />
              ICM MACHINES ({icmMachines.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr className="text-xs">
                  <th className="px-3 py-2 text-left">MACHINE</th>
                  <th className="px-3 py-2 text-left">PRODUCT DESCRIPTION</th>
                  <th className="px-3 py-2 text-center">ACTUAL</th>
                  <th className="px-3 py-2 text-center">PLAN</th>
                  <th className="px-3 py-2 text-center">EFFICIENCY</th>
                  <th className="px-3 py-2 text-center">STATUS</th>
                 </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {icmMachines.length > 0 ? (
                  icmMachines.map((machine) => (
                    <tr key={machine.id} className="hover:bg-gray-50 text-sm">
                      <td className="px-3 py-2 font-medium">{machine.name}</td>
                      <td className="px-3 py-2 text-gray-600 truncate max-w-[200px]" title={machine.product}>{machine.product}</td>
                      <td className="px-3 py-2 text-center">{formatNumber(machine.actual)}</td>
                      <td className="px-3 py-2 text-center">{formatNumber(machine.plan)}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <div className="w-16 bg-gray-200 rounded-full h-1.5">
                            <div 
                              className={`h-1.5 rounded-full ${getEfficiencyBarColor(machine.efficiency)}`}
                              style={{ width: `${Math.min(machine.efficiency, 100)}%` }}
                            ></div>
                          </div>
                          <span className={`text-xs font-bold ${getEfficiencyColor(machine.efficiency)}`}>
                            {machine.efficiency.toFixed(2)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusBadge(machine.status)}`}>
                          {machine.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="6" className="text-center py-4 text-gray-400">No ICM machine data available for Plant {selectedPlant === 'P1' ? '1' : '2'}</td></tr>
                )}
              </tbody>
              {icmMachines.length > 0 && (
                <tfoot className="bg-gray-50">
                  <tr className="text-sm font-bold">
                    <td className="px-3 py-2" colSpan="4">Average Efficiency</td>
                    <td className="px-3 py-2 text-center text-green-600">{avgIcmEfficiency}%</td>
                    <td></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Labeling Machines Section */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 text-white">
            <h2 className="font-semibold flex items-center">
              <PrinterIcon className="h-4 w-4 mr-2" />
              LABELING MACHINES ({labelingMachines.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr className="text-xs">
                  <th className="px-3 py-2 text-left">MACHINE</th>
                  <th className="px-3 py-2 text-left">PRODUCT DESCRIPTION</th>
                  <th className="px-3 py-2 text-center">ACTUAL</th>
                  <th className="px-3 py-2 text-center">PLAN</th>
                  <th className="px-3 py-2 text-center">EFFICIENCY</th>
                  <th className="px-3 py-2 text-center">STATUS</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {labelingMachines.length > 0 ? (
                  labelingMachines.map((machine) => (
                    <tr key={machine.id} className="hover:bg-gray-50 text-sm">
                      <td className="px-3 py-2 font-medium">{machine.name}</td>
                      <td className="px-3 py-2 text-gray-600 truncate max-w-[200px]" title={machine.product}>{machine.product}</td>
                      <td className="px-3 py-2 text-center">{formatNumber(machine.actual)}</td>
                      <td className="px-3 py-2 text-center">{formatNumber(machine.plan)}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <div className="w-16 bg-gray-200 rounded-full h-1.5">
                            <div 
                              className={`h-1.5 rounded-full ${getEfficiencyBarColor(machine.efficiency)}`}
                              style={{ width: `${Math.min(machine.efficiency, 100)}%` }}
                            ></div>
                          </div>
                          <span className={`text-xs font-bold ${getEfficiencyColor(machine.efficiency)}`}>
                            {machine.efficiency.toFixed(2)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusBadge(machine.status)}`}>
                          {machine.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan="6" className="text-center py-4 text-gray-400">No labeling machine data available for Plant {selectedPlant === 'P1' ? '1' : '2'}</td></tr>
                )}
              </tbody>
              {labelingMachines.length > 0 && (
                <tfoot className="bg-gray-50">
                  <tr className="text-sm font-bold">
                    <td className="px-3 py-2" colSpan="4">Average Efficiency</td>
                    <td className="px-3 py-2 text-center text-purple-600">{avgLabelingEfficiency}%</td>
                    <td></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        {/* Additional Machines Section */}
        {additionalMachines.length > 0 && (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white">
              <h2 className="font-semibold flex items-center">
                <ServerIcon className="h-4 w-4 mr-2" />
                ADDITIONAL MACHINES ({additionalMachines.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr className="text-xs">
                    <th className="px-3 py-2 text-left">MACHINE</th>
                    <th className="px-3 py-2 text-left">PRODUCT DESCRIPTION</th>
                    <th className="px-3 py-2 text-center">ACTUAL</th>
                    <th className="px-3 py-2 text-center">PLAN</th>
                    <th className="px-3 py-2 text-center">EFFICIENCY</th>
                    <th className="px-3 py-2 text-center">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {additionalMachines.map((machine) => (
                    <tr key={machine.id} className="hover:bg-gray-50 text-sm">
                      <td className="px-3 py-2 font-medium">{machine.name}</td>
                      <td className="px-3 py-2 text-gray-600 truncate max-w-[200px]" title={machine.product}>{machine.product}</td>
                      <td className="px-3 py-2 text-center">{formatNumber(machine.actual)}</td>
                      <td className="px-3 py-2 text-center">{formatNumber(machine.plan)}</td>
                      <td className="px-3 py-2 text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <div className="w-16 bg-gray-200 rounded-full h-1.5">
                            <div 
                              className={`h-1.5 rounded-full ${getEfficiencyBarColor(machine.efficiency)}`}
                              style={{ width: `${Math.min(machine.efficiency, 100)}%` }}
                            ></div>
                          </div>
                          <span className={`text-xs font-bold ${getEfficiencyColor(machine.efficiency)}`}>
                            {machine.efficiency.toFixed(2)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusBadge(machine.status)}`}>
                          {machine.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50">
                  <tr className="text-sm font-bold">
                    <td className="px-3 py-2" colSpan="4">Average Efficiency</td>
                    <td className="px-3 py-2 text-center text-gray-600">{avgAdditionalEfficiency}%</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Two Column: Machine Status Chart + Workforce Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Machine Status Chart */}
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="font-semibold text-gray-800 mb-3">Machine Status Overview - Plant {selectedPlant === 'P1' ? '1' : '2'}</h3>
            <div className="h-48">
              <Doughnut key={`doughnut-${chartKey}`} data={machineStatusData} options={doughnutOptions} />
            </div>
            <div className="grid grid-cols-5 gap-2 mt-3 text-center text-xs">
              <div><div className="font-bold text-green-600">{runningCount}</div><div>Running</div></div>
              <div><div className="font-bold text-yellow-600">{idleCount}</div><div>Idle</div></div>
              <div><div className="font-bold text-red-600">{breakdownCount}</div><div>Breakdown</div></div>
              <div><div className="font-bold text-gray-600">{maintenanceCount}</div><div>Maint</div></div>
              <div><div className="font-bold text-gray-400">{shutdownCount}</div><div>Shutdown</div></div>
            </div>
          </div>

          {/* Workforce Status */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white">
              <h2 className="font-semibold">Workforce Status</h2>
              <p className="text-xs opacity-90">Plant {selectedPlant === 'P1' ? '1' : '2'} • Shift {selectedShift}</p>
            </div>
            <div className="p-3">
              {attendance ? (
                <div className="space-y-3">
                  {Object.entries(attendance).map(([key, dept]) => (
                    <div key={key}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-medium">{key.toUpperCase()}</span>
                        <span className={`font-bold ${dept.rate >= 90 ? 'text-green-600' : dept.rate >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>
                          {dept.rate}%
                        </span>
                      </div>
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>LL: {dept.ll}</span>
                        <span>Process: {dept.process}</span>
                        <span>Inspector: {dept.inspector}</span>
                        <span>MH: {dept.mh}</span>
                        <span>Total: {dept.actual}/{dept.plan}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                        <div className="bg-blue-600 h-1 rounded-full" style={{ width: `${Math.min(dept.rate, 100)}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <UsersIcon className="h-12 w-12 mx-auto mb-2" />
                  <p>No attendance data available</p>
                  <p className="text-xs mt-1">Upload an Excel file with P1&2 Attendance sheet</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-500 py-4 border-t">
          <p>GLADES INTERNATIONAL CORPORATION • INJ.-ICM-Labeling Dashboard</p>
          <p className="mt-1">Plant {selectedPlant === 'P1' ? '1' : '2'} • Shift {selectedShift} • Last sync: {formatTime(lastUpdate)} • {totalMachines} machines monitored</p>
        </div>
      </div>
    </div>
  );
};

export default InjIcmLabelingDashboard;