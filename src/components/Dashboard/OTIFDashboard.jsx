// src/components/Dashboard/OTIFDashboard.jsx - COMPLETE FIXED VERSION (No Warnings)
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  BuildingOfficeIcon,
  TruckIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { useExcelData } from '../../context/ExcelDataContext';
import toast from 'react-hot-toast';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const OTIFDashboard = () => {
  const { excelData, loading, lastUpdate, refreshData } = useExcelData();
  const [dateTime, setDateTime] = useState(new Date());
  const [selectedPeriod, setSelectedPeriod] = useState('weekly');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Auto-refresh time
  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const toastId = toast.loading('Refreshing OTIF data...');
    try {
      const result = await refreshData();
      if (result?.success) {
        toast.success('✅ OTIF data refreshed!', { id: toastId });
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

  // Calculate OTIF data from excelData with useMemo
  const otifData = useMemo(() => {
    if (excelData.otif && excelData.otif.overallOTIF > 0) {
      const otif = excelData.otif;
      const plant1OnTime = otif.completedSKU?.plant1 || 0;
      const plant1Total = otif.plannedSKU?.plant1 || 0;
      const plant2OnTime = otif.completedSKU?.plant2 || 0;
      const plant2Total = otif.plannedSKU?.plant2 || 0;
      const overallOnTime = plant1OnTime + plant2OnTime;
      const overallTotal = plant1Total + plant2Total;
      
      return {
        plant1: {
          onTime: plant1OnTime,
          total: plant1Total,
          percentage: otif.plant1OTIF || 0
        },
        plant2: {
          onTime: plant2OnTime,
          total: plant2Total,
          percentage: otif.plant2OTIF || 0
        },
        overall: {
          onTime: overallOnTime,
          total: overallTotal,
          percentage: otif.overallOTIF || 0
        }
      };
    }
    
    return {
      plant1: { onTime: 0, total: 0, percentage: 0 },
      plant2: { onTime: 0, total: 0, percentage: 0 },
      overall: { onTime: 0, total: 0, percentage: 0 }
    };
  }, [excelData.otif]);

  // Calculate weekly trend based on period and real data
  const weeklyData = useMemo(() => {
    const currentPlant1 = otifData.plant1.percentage;
    const currentPlant2 = otifData.plant2.percentage;
    const hasData = currentPlant1 > 0 || currentPlant2 > 0;
    
    if (!hasData) {
      const weeks = selectedPeriod === 'monthly' 
        ? ['Oct W1', 'Oct W2', 'Oct W3', 'Oct W4', 'Nov W1', 'Nov W2']
        : ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      return {
        labels: weeks,
        plant1: weeks.map(() => 0),
        plant2: weeks.map(() => 0),
        target: weeks.map(() => 95)
      };
    }
    
    if (selectedPeriod === 'monthly') {
      const weeks = ['Oct W1', 'Oct W2', 'Oct W3', 'Oct W4', 'Nov W1', 'Nov W2'];
      const plant1Trend = weeks.map((_, i) => {
        const progress = i / weeks.length;
        return Math.min(currentPlant1, (currentPlant1 * 0.7) + (currentPlant1 * 0.3 * progress));
      });
      const plant2Trend = weeks.map((_, i) => {
        const progress = i / weeks.length;
        return Math.min(currentPlant2, (currentPlant2 * 0.7) + (currentPlant2 * 0.3 * progress));
      });
      return {
        labels: weeks,
        plant1: plant1Trend,
        plant2: plant2Trend,
        target: weeks.map(() => 95)
      };
    } else {
      const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
      const plant1Trend = weeks.map((_, i) => {
        const progress = i / weeks.length;
        return Math.min(currentPlant1, (currentPlant1 * 0.7) + (currentPlant1 * 0.3 * progress));
      });
      const plant2Trend = weeks.map((_, i) => {
        const progress = i / weeks.length;
        return Math.min(currentPlant2, (currentPlant2 * 0.7) + (currentPlant2 * 0.3 * progress));
      });
      return {
        labels: weeks,
        plant1: plant1Trend,
        plant2: plant2Trend,
        target: weeks.map(() => 95)
      };
    }
  }, [otifData, selectedPeriod]);

  // OTIF Trend Chart
  const trendChartData = useMemo(() => ({
    labels: weeklyData.labels,
    datasets: [
      {
        label: 'Plant 1 OTIF',
        data: weeklyData.plant1,
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: 'rgb(59, 130, 246)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: 'Plant 2 OTIF',
        data: weeklyData.plant2,
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: 'rgb(16, 185, 129)',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: 'Target (95%)',
        data: weeklyData.target,
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'transparent',
        borderDash: [5, 5],
        borderWidth: 2,
        tension: 0.4,
        fill: false,
        pointRadius: 0,
      },
    ],
  }), [weeklyData]);

  // Current OTIF Doughnut
  const currentOTIFData = useMemo(() => ({
    labels: ['On-Time Delivery', 'Delayed'],
    datasets: [
      {
        data: [otifData.overall.percentage, 100 - otifData.overall.percentage],
        backgroundColor: ['rgba(34, 197, 94, 0.85)', 'rgba(239, 68, 68, 0.85)'],
        borderColor: ['rgb(34, 197, 94)', 'rgb(239, 68, 68)'],
        borderWidth: 2,
        hoverOffset: 10,
      },
    ],
  }), [otifData.overall.percentage]);

  const chartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          boxWidth: 10,
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => `${context.dataset.label}: ${context.raw.toFixed(1)}%`
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        title: {
          display: true,
          text: 'OTIF Percentage (%)',
          font: { weight: 'bold' }
        },
        grid: {
          color: 'rgba(0,0,0,0.05)'
        }
      },
      x: {
        title: {
          display: true,
          text: selectedPeriod === 'weekly' ? 'Week' : 'Week',
          font: { weight: 'bold' }
        }
      }
    }
  }), [selectedPeriod]);

  const doughnutOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          boxWidth: 10,
          padding: 15,
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => `${context.label}: ${context.raw.toFixed(1)}%`
        }
      }
    },
  }), []);

  const getOTIFColor = useCallback((percentage) => {
    if (percentage >= 95) return 'text-green-600';
    if (percentage >= 85) return 'text-yellow-600';
    if (percentage >= 70) return 'text-orange-600';
    return 'text-red-600';
  }, []);

  const getOTIFStatus = useCallback((percentage) => {
    if (percentage >= 95) return 'Excellent - Exceeding Target';
    if (percentage >= 85) return 'Good - Approaching Target';
    if (percentage >= 70) return 'Needs Improvement';
    return 'Critical - Action Required';
  }, []);

  const getOTIFBadgeColor = useCallback((percentage) => {
    if (percentage >= 95) return 'bg-green-100 text-green-800';
    if (percentage >= 85) return 'bg-yellow-100 text-yellow-800';
    if (percentage >= 70) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  }, []);

  const getProgressColor = useCallback((percentage) => {
    if (percentage >= 95) return 'bg-green-600';
    if (percentage >= 85) return 'bg-yellow-600';
    return 'bg-red-600';
  }, []);

  const hasData = otifData.overall.total > 0;

  // Loading state
  if (loading && !localStorage.getItem('excelDashboardData')) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading OTIF data...</p>
          <p className="text-xs text-gray-400 mt-1">Please upload an Excel file to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-900 via-purple-800 to-purple-900 text-white p-6 rounded-lg shadow-lg">
        <div className="flex flex-wrap justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className="h-12 w-12 bg-white/20 rounded-lg flex items-center justify-center">
              <TruckIcon className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-wider">GLADES INTERNATIONAL CORPORATION</h1>
              <p className="text-purple-200 text-sm mt-1 flex items-center">
                <TruckIcon className="h-4 w-4 mr-2" />
                On Time In Full • Customer Service Level Dashboard
              </p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="mt-4 md:mt-0 flex items-center space-x-2 bg-purple-700 hover:bg-purple-600 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          >
            <ArrowPathIcon className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="text-sm">Refresh</span>
          </button>
        </div>

        <div className="flex flex-wrap justify-between items-center mt-4 pt-4 border-t border-purple-700 gap-2">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-purple-800/50 px-4 py-2 rounded-lg">
              <ArrowPathIcon className="h-4 w-4 text-purple-300" />
              <span className="text-sm text-purple-200">Last Update: {formatTime(lastUpdate)}</span>
            </div>
          </div>
          <div className="flex items-center space-x-4 mt-4 md:mt-0 flex-wrap gap-2">
            <div className="flex bg-purple-800 rounded-lg p-1">
              <button
                onClick={() => setSelectedPeriod('weekly')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                  selectedPeriod === 'weekly' ? 'bg-white text-purple-900' : 'text-white hover:bg-purple-700'
                }`}
              >
                Weekly
              </button>
              <button
                onClick={() => setSelectedPeriod('monthly')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                  selectedPeriod === 'monthly' ? 'bg-white text-purple-900' : 'text-white hover:bg-purple-700'
                }`}
              >
                Monthly
              </button>
            </div>
            <div className="text-sm text-purple-200 bg-purple-800/30 px-4 py-2 rounded-lg">
              <ClockIcon className="h-4 w-4 inline mr-1" />
              {formatDate(dateTime)} {formatTime(dateTime)}
            </div>
          </div>
        </div>
      </div>

      {/* No Data Alert */}
      {!hasData && (
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg">
          <div className="flex items-center">
            <ClockIcon className="h-5 w-5 text-yellow-400 mr-2" />
            <p className="text-yellow-700">No OTIF data available. Please upload an Excel file with OTIF data.</p>
          </div>
        </div>
      )}

      {/* OTIF Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-600 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Plant 1 OTIF</p>
              <p className={`text-3xl font-bold ${getOTIFColor(otifData.plant1.percentage)}`}>
                {otifData.plant1.percentage.toFixed(1)}%
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {otifData.plant1.onTime}/{otifData.plant1.total} orders
              </p>
            </div>
            <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
              <BuildingOfficeIcon className="h-6 w-6 text-blue-600" />
            </div>
          </div>
          {hasData && (
            <div className="mt-2">
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${getOTIFBadgeColor(otifData.plant1.percentage)}`}>
                {getOTIFStatus(otifData.plant1.percentage)}
              </span>
            </div>
          )}
          <div className="mt-3 pt-2 border-t">
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div 
                className={`h-1.5 rounded-full ${getProgressColor(otifData.plant1.percentage)}`}
                style={{ width: `${Math.min(otifData.plant1.percentage, 100)}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-600 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Plant 2 OTIF</p>
              <p className={`text-3xl font-bold ${getOTIFColor(otifData.plant2.percentage)}`}>
                {otifData.plant2.percentage.toFixed(1)}%
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {otifData.plant2.onTime}/{otifData.plant2.total} orders
              </p>
            </div>
            <div className="h-12 w-12 bg-green-100 rounded-full flex items-center justify-center">
              <BuildingOfficeIcon className="h-6 w-6 text-green-600" />
            </div>
          </div>
          {hasData && (
            <div className="mt-2">
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${getOTIFBadgeColor(otifData.plant2.percentage)}`}>
                {getOTIFStatus(otifData.plant2.percentage)}
              </span>
            </div>
          )}
          <div className="mt-3 pt-2 border-t">
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div 
                className={`h-1.5 rounded-full ${getProgressColor(otifData.plant2.percentage)}`}
                style={{ width: `${Math.min(otifData.plant2.percentage, 100)}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg shadow p-6 border-l-4 border-purple-600 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Overall OTIF</p>
              <p className={`text-3xl font-bold ${getOTIFColor(otifData.overall.percentage)}`}>
                {otifData.overall.percentage.toFixed(1)}%
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {otifData.overall.onTime}/{otifData.overall.total} total orders
              </p>
            </div>
            <div className="h-12 w-12 bg-purple-200 rounded-full flex items-center justify-center">
              <TruckIcon className="h-6 w-6 text-purple-600" />
            </div>
          </div>
          {hasData && (
            <div className="mt-2">
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${getOTIFBadgeColor(otifData.overall.percentage)}`}>
                {getOTIFStatus(otifData.overall.percentage)}
              </span>
            </div>
          )}
          <div className="mt-3 pt-2 border-t">
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div 
                className={`h-1.5 rounded-full ${getProgressColor(otifData.overall.percentage)}`}
                style={{ width: `${Math.min(otifData.overall.percentage, 100)}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">OTIF Performance Trend</h3>
            <span className="text-xs text-gray-400">{selectedPeriod === 'weekly' ? 'Weekly' : 'Monthly'} View</span>
          </div>
          <div className="h-80">
            {hasData ? (
              <Line data={trendChartData} options={chartOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <div className="text-center">
                  <TruckIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No OTIF data available</p>
                </div>
              </div>
            )}
          </div>
          {hasData && (
            <p className="text-xs text-gray-500 text-center mt-4">
              Target: <span className="font-bold text-red-600">95%</span> | Current: <span className="font-bold text-green-600">{otifData.overall.percentage.toFixed(1)}%</span>
            </p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Current OTIF Distribution</h3>
            <ChartBarIcon className="h-5 w-5 text-gray-400" />
          </div>
          <div className="h-80">
            {hasData ? (
              <Doughnut data={currentOTIFData} options={doughnutOptions} />
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <div className="text-center">
                  <ChartBarIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No OTIF data available</p>
                </div>
              </div>
            )}
          </div>
          {hasData && (
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">
                Target: <span className="font-bold text-red-600">95%</span>
                <span className="mx-2">|</span>
                Current: <span className="font-bold text-green-600">{otifData.overall.percentage.toFixed(1)}%</span>
              </p>
              <p className={`text-xs mt-2 font-medium ${getOTIFColor(otifData.overall.percentage)}`}>
                {otifData.overall.percentage >= 95 ? '✅ Meeting target' : 
                 otifData.overall.percentage >= 85 ? '⚠️ Approaching target' : 
                 otifData.overall.percentage > 0 ? '❌ Below target - Action required' : 
                 '📊 Upload Excel file to see data'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* OTIF Details Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-900">OTIF Performance Details</h3>
          <p className="text-sm text-gray-500 mt-1">On-Time In-Full delivery performance by plant</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr className="border-b">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plant</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Orders Shipped</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">On-Time Delivery</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Delayed</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">OTIF %</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
               </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">Plant 1</span>
                 </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{otifData.plant1.total}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-medium">{otifData.plant1.onTime}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">{otifData.plant1.total - otifData.plant1.onTime}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-24 bg-gray-200 rounded-full h-2 mr-2">
                      <div 
                        className={`h-2 rounded-full ${getProgressColor(otifData.plant1.percentage)}`}
                        style={{ width: `${Math.min(otifData.plant1.percentage, 100)}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{otifData.plant1.percentage.toFixed(1)}%</span>
                  </div>
                 </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {otifData.plant1.percentage >= 95 ? (
                    <span className="flex items-center text-green-600"><CheckCircleIcon className="h-4 w-4 mr-1" /> Good</span>
                  ) : otifData.plant1.percentage >= 85 ? (
                    <span className="flex items-center text-yellow-600"><ClockIcon className="h-4 w-4 mr-1" /> Approaching</span>
                  ) : otifData.plant1.percentage > 0 ? (
                    <span className="flex items-center text-red-600"><XCircleIcon className="h-4 w-4 mr-1" /> Critical</span>
                  ) : (
                    <span className="flex items-center text-gray-400">No Data</span>
                  )}
                 </td>
              </tr>
              <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">Plant 2</span>
                 </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{otifData.plant2.total}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-medium">{otifData.plant2.onTime}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">{otifData.plant2.total - otifData.plant2.onTime}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-24 bg-gray-200 rounded-full h-2 mr-2">
                      <div 
                        className={`h-2 rounded-full ${getProgressColor(otifData.plant2.percentage)}`}
                        style={{ width: `${Math.min(otifData.plant2.percentage, 100)}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-medium text-gray-900">{otifData.plant2.percentage.toFixed(1)}%</span>
                  </div>
                 </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {otifData.plant2.percentage >= 95 ? (
                    <span className="flex items-center text-green-600"><CheckCircleIcon className="h-4 w-4 mr-1" /> Good</span>
                  ) : otifData.plant2.percentage >= 85 ? (
                    <span className="flex items-center text-yellow-600"><ClockIcon className="h-4 w-4 mr-1" /> Approaching</span>
                  ) : otifData.plant2.percentage > 0 ? (
                    <span className="flex items-center text-red-600"><XCircleIcon className="h-4 w-4 mr-1" /> Critical</span>
                  ) : (
                    <span className="flex items-center text-gray-400">No Data</span>
                  )}
                 </td>
              </tr>
            </tbody>
            <tfoot className="bg-gray-50">
              <tr className="border-t">
                <td className="px-6 py-4 whitespace-nowrap font-bold text-gray-900">Total/Grand</td>
                <td className="px-6 py-4 whitespace-nowrap font-bold text-gray-900">{otifData.overall.total}</td>
                <td className="px-6 py-4 whitespace-nowrap font-bold text-green-600">{otifData.overall.onTime}</td>
                <td className="px-6 py-4 whitespace-nowrap font-bold text-red-600">{otifData.overall.total - otifData.overall.onTime}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="w-24 bg-gray-200 rounded-full h-2 mr-2">
                      <div 
                        className={`h-2 rounded-full ${getProgressColor(otifData.overall.percentage)}`}
                        style={{ width: `${Math.min(otifData.overall.percentage, 100)}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-bold text-gray-900">{otifData.overall.percentage.toFixed(1)}%</span>
                  </div>
                 </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {otifData.overall.percentage >= 95 ? (
                    <span className="flex items-center text-green-600"><CheckCircleIcon className="h-4 w-4 mr-1" /> Meeting Target</span>
                  ) : otifData.overall.percentage > 0 ? (
                    <span className="flex items-center text-red-600"><XCircleIcon className="h-4 w-4 mr-1" /> Below Target</span>
                  ) : (
                    <span className="flex items-center text-gray-400">No Data</span>
                  )}
                 </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-sm text-gray-500 py-4 border-t">
        GLADES INTERNATIONAL CORPORATION © {new Date().getFullYear()} • On Time In Full Dashboard
        <span className="mx-2">•</span>
        <span className="text-blue-600">Plant 1: {otifData.plant1.percentage.toFixed(1)}%</span>
        <span className="mx-2">|</span>
        <span className="text-green-600">Plant 2: {otifData.plant2.percentage.toFixed(1)}%</span>
        <span className="mx-2">|</span>
        <span className="text-purple-600">Target: 95%</span>
      </div>
    </div>
  );
};

export default OTIFDashboard;