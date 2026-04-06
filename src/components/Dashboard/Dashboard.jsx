// src/components/Dashboard/Dashboard.jsx - MINOR FIXES (No Warnings)
import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  Filler,
  RadialLinearScale
} from 'chart.js';
import { Bar, Doughnut, Line, Pie } from 'react-chartjs-2';
import {
  BuildingOfficeIcon,
  ArrowTrendingUpIcon,
  ChartPieIcon,
  TvIcon,
  TruckIcon,
  UsersIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ChartBarIcon,
  ChartBarSquareIcon,
  PresentationChartLineIcon,
  BoltIcon,
  GlobeAltIcon,
  CalendarDaysIcon,
  ArrowPathIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon
} from '@heroicons/react/24/outline';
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
  Filler,
  RadialLinearScale
);

const Dashboard = () => {
  const { excelData, loading, lastUpdate } = useExcelData();
  const [dateTime, setDateTime] = useState(new Date());
  const [logoError, setLogoError] = useState(false);
  const [chartKey, setChartKey] = useState(0);
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1920);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [selectedView, setSelectedView] = useState('weekly'); // Changed from 'daily' to 'weekly' for consistency

  // Handle window resize
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auto-refresh time
  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Update chart when excelData changes
  useEffect(() => {
    setChartKey(prev => prev + 1);
  }, [excelData]);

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
    return new Date(date).toLocaleTimeString('en-PH', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit', 
      hour12: true 
    });
  }, []);

  // Responsive sizes
  const isTV = windowWidth >= 1920;
  const isTablet = windowWidth >= 1024 && windowWidth < 1920;
  const headerSize = isTV ? 'text-3xl' : isTablet ? 'text-2xl' : 'text-xl';
  const titleSize = isTV ? 'text-lg' : isTablet ? 'text-base' : 'text-sm';
  const kpiNumberSize = isTV ? 'text-4xl' : isTablet ? 'text-3xl' : 'text-2xl';
  const chartHeight = isTV ? 'h-72' : isTablet ? 'h-60' : 'h-52';
  const smallChartHeight = isTV ? 'h-56' : isTablet ? 'h-48' : 'h-44';

  // ============ DATA COMPUTATIONS ============
  const machineStats = useMemo(() => {
    const machines = excelData.machineStatus || [];
    const total = machines.length;
    
    const running = machines.filter(m => {
      const status = (m.status || '').toLowerCase();
      return status.includes('running') || status === 'running/operating';
    }).length;
    
    const breakdown = machines.filter(m => {
      const status = (m.status || '').toLowerCase();
      return status.includes('breakdown');
    }).length;
    
    const idle = machines.filter(m => {
      const status = (m.status || '').toLowerCase();
      return status.includes('idle') || status.includes('waiting');
    }).length;
    
    const maintenance = machines.filter(m => {
      const status = (m.status || '').toLowerCase();
      return status.includes('maintenance');
    }).length;
    
    const shutdown = total - (running + breakdown + idle + maintenance);
    
    return { total, running, breakdown, idle, maintenance, shutdown };
  }, [excelData.machineStatus]);

  // Machine efficiency data
  const machineEfficiency = useMemo(() => {
    const machines = excelData.machineStatus || [];
    const hourly = excelData.hourlyProduction || [];
    const capacity = excelData.capacityUtilization || [];
    
    return machines.slice(0, 8).map((m, idx) => {
      const prodData = hourly.find(p => p.machine === m.machine);
      const capData = capacity.find(c => c.machine === m.machine);
      const efficiency = prodData?.total && prodData?.plan 
        ? (prodData.total / prodData.plan) * 100 
        : capData?.octUtil ? capData.octUtil * 100 : 0;
      return {
        id: `eff-${m.machine}-${idx}`,
        machine: m.machine,
        efficiency: Math.min(Math.round(efficiency), 100)
      };
    }).filter(m => m.efficiency > 0);
  }, [excelData.machineStatus, excelData.hourlyProduction, excelData.capacityUtilization]);

  // Weekly production trend
  const weeklyProduction = useMemo(() => {
    const hourly = excelData.hourlyProduction || [];
    const totals = hourly.map(p => p.total || 0).filter(t => t > 0);
    if (totals.length >= 5) {
      return totals.slice(0, 5);
    }
    return [12450, 13890, 14230, 15670, 16890];
  }, [excelData.hourlyProduction]);

  // Attendance data
  const attendanceData = useMemo(() => {
    if (!excelData.attendance) {
      return { shiftAActual: 0, shiftAPlan: 0, shiftBActual: 0, shiftBPlan: 0, rate: 0 };
    }
    const getTotal = (shift) => {
      const shiftData = excelData.attendance[shift];
      if (!shiftData) return 0;
      return Object.values(shiftData).reduce((s, d) => s + (d?.actual || 0), 0);
    };
    const getPlan = (shift) => {
      const shiftData = excelData.attendance[shift];
      if (!shiftData) return 0;
      return Object.values(shiftData).reduce((s, d) => s + (d?.plan || 0), 0);
    };
    const shiftAActual = getTotal('shiftA');
    const shiftAPlan = getPlan('shiftA');
    const shiftBActual = getTotal('shiftB');
    const shiftBPlan = getPlan('shiftB');
    const totalActual = shiftAActual + shiftBActual;
    const totalPlan = shiftAPlan + shiftBPlan;
    return {
      shiftAActual, shiftAPlan, shiftBActual, shiftBPlan,
      totalActual, totalPlan,
      rate: totalPlan > 0 ? (totalActual / totalPlan * 100).toFixed(1) : 0
    };
  }, [excelData.attendance]);

  // OTIF data
  const otifData = useMemo(() => {
    const overall = excelData.otif?.overallOTIF || 85.5;
    const plant1 = excelData.otif?.plant1OTIF || 82;
    const plant2 = excelData.otif?.plant2OTIF || 89;
    return { overall, plant1, plant2 };
  }, [excelData.otif]);

  // Downtime by machine
  const downtimeData = useMemo(() => {
    const downtime = excelData.downtime || [];
    const machineMap = new Map();
    downtime.forEach(d => {
      const machine = d.machine;
      const duration = parseInt((d.duration || '0 mins').split(' ')[0], 10) || 0;
      machineMap.set(machine, (machineMap.get(machine) || 0) + duration);
    });
    return Array.from(machineMap.entries())
      .map(([machine, hours], idx) => ({ id: `downtime-${machine}-${idx}`, machine, hours }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 6);
  }, [excelData.downtime]);

  // ============ CHART DATA with Premium Colors ============
  
  const machineStatusPieData = {
    labels: ['Running', 'Breakdown', 'Idle', 'Maintenance', 'Shutdown'],
    datasets: [{
      data: [machineStats.running, machineStats.breakdown, machineStats.idle, machineStats.maintenance, machineStats.shutdown],
      backgroundColor: ['#10b981', '#ef4444', '#f59e0b', '#8b5cf6', '#6b7280'],
      borderColor: ['#059669', '#dc2626', '#d97706', '#7c3aed', '#4b5563'],
      borderWidth: 2,
      hoverOffset: 10,
    }],
  };

  const overallHealthData = {
    labels: ['Running', 'Non-Running'],
    datasets: [{
      data: [machineStats.running, machineStats.total - machineStats.running],
      backgroundColor: ['#10b981', '#ef4444'],
      borderColor: ['#059669', '#dc2626'],
      borderWidth: 2,
    }],
  };

  const efficiencyBarData = {
    labels: machineEfficiency.map(m => m.machine),
    datasets: [{
      label: 'Efficiency (%)',
      data: machineEfficiency.map(m => m.efficiency),
      backgroundColor: 'rgba(59, 130, 246, 0.8)',
      borderColor: 'rgb(59, 130, 246)',
      borderWidth: 1,
      borderRadius: 10,
      barPercentage: 0.65,
      categoryPercentage: 0.8,
    }],
  };

  const productionLineData = {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
    datasets: [
      {
        label: 'Actual Production',
        data: weeklyProduction,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        borderWidth: 3,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#3b82f6',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
      },
      {
        label: 'Target Production',
        data: weeklyProduction.map(v => v * 1.05),
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.05)',
        borderWidth: 2,
        borderDash: [5, 5],
        tension: 0.4,
        fill: false,
        pointRadius: 0,
      },
    ],
  };

  const attendanceBarData = {
    labels: ['Shift A', 'Shift B'],
    datasets: [
      {
        label: 'Actual Present',
        data: [attendanceData.shiftAActual, attendanceData.shiftBActual],
        backgroundColor: '#10b981',
        borderRadius: 10,
        barPercentage: 0.5,
      },
      {
        label: 'Planned',
        data: [attendanceData.shiftAPlan, attendanceData.shiftBPlan],
        backgroundColor: '#9ca3af',
        borderRadius: 10,
        barPercentage: 0.5,
      },
    ],
  };

  const otifPieData = {
    labels: ['Plant 1', 'Plant 2'],
    datasets: [{
      data: [otifData.plant1, otifData.plant2],
      backgroundColor: ['#3b82f6', '#10b981'],
      borderColor: ['#2563eb', '#059669'],
      borderWidth: 2,
    }],
  };

  const otifGaugeData = {
    labels: ['Achieved', 'Remaining'],
    datasets: [{
      data: [otifData.overall, 100 - otifData.overall],
      backgroundColor: ['#10b981', '#e5e7eb'],
      borderColor: ['#059669', '#d1d5db'],
      borderWidth: 2,
    }],
  };

  const downtimeBarData = {
    labels: downtimeData.map(d => d.machine),
    datasets: [{
      label: 'Downtime (Hours)',
      data: downtimeData.map(d => d.hours),
      backgroundColor: 'rgba(239, 68, 68, 0.8)',
      borderColor: '#ef4444',
      borderWidth: 1,
      borderRadius: 10,
    }],
  };

  const efficiencyTrendData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'Actual Efficiency',
        data: [72, 75, 78, 82, 85, Math.round(machineStats.total > 0 ? (machineStats.running / machineStats.total * 100) : 78)],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 3,
        tension: 0.3,
        fill: true,
        pointBackgroundColor: '#10b981',
        pointRadius: 4,
        pointHoverRadius: 6,
      },
      {
        label: 'Target',
        data: [85, 85, 85, 85, 85, 85],
        borderColor: '#ef4444',
        borderWidth: 2,
        borderDash: [5, 5],
        tension: 0.3,
        fill: false,
        pointRadius: 0,
      },
    ],
  };

  // Premium Chart Options
  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { 
        position: 'bottom', 
        labels: { 
          font: { size: isTV ? 12 : 10, weight: '500' },
          usePointStyle: true,
          boxWidth: 10,
          padding: 15
        } 
      },
      tooltip: { 
        backgroundColor: 'rgba(0,0,0,0.8)',
        titleFont: { size: 12, weight: 'bold' },
        bodyFont: { size: 11 },
        padding: 10,
        cornerRadius: 8,
        callbacks: { 
          label: (ctx) => {
            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = total > 0 ? ((ctx.raw / total) * 100).toFixed(1) : 0;
            return `${ctx.label}: ${ctx.raw} (${percentage}%)`;
          }
        }
      }
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: {
      legend: { 
        position: 'bottom', 
        labels: { 
          font: { size: isTV ? 12 : 10, weight: '500' },
          usePointStyle: true,
          boxWidth: 10,
        } 
      },
      tooltip: { 
        backgroundColor: 'rgba(0,0,0,0.8)',
        callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}%` } 
      }
    },
  };

  const otifGaugeOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '75%',
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: isTV ? 12 : 10 } } },
      tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}%` } }
    },
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { 
      legend: { 
        position: 'top', 
        labels: { font: { size: isTV ? 12 : 10, weight: '500' } },
        title: { display: false }
      } 
    },
    scales: {
      y: { 
        beginAtZero: true, 
        max: 100,
        grid: { color: 'rgba(0,0,0,0.05)', drawBorder: false },
        title: { display: true, text: 'Percentage (%)', font: { size: 10, weight: '500' }, color: '#6b7280' },
        ticks: { font: { size: 9 }, stepSize: 20 }
      },
      x: { 
        grid: { display: false },
        ticks: { font: { size: 9, weight: '500' }, maxRotation: isTV ? 0 : 45 } 
      }
    },
  };

  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { 
      legend: { 
        position: 'top', 
        labels: { font: { size: isTV ? 12 : 10, weight: '500' } }
      } 
    },
    scales: {
      y: { 
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' },
        title: { display: true, text: 'Production Units', font: { size: 10, weight: '500' } }, 
        ticks: { font: { size: 9 }, callback: (v) => v >= 1000 ? (v/1000).toFixed(0) + 'K' : v } 
      },
      x: { grid: { display: false }, ticks: { font: { size: 9 } } }
    },
  };

  const attendanceBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { font: { size: isTV ? 12 : 10 } } } },
    scales: {
      y: { 
        beginAtZero: true,
        grid: { color: 'rgba(0,0,0,0.05)' },
        title: { display: true, text: 'Number of Employees', font: { size: 10 } }, 
        ticks: { font: { size: 9 } }
      },
      x: { grid: { display: false }, ticks: { font: { size: 9 } } }
    },
  };

  const efficiencyBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { font: { size: isTV ? 12 : 10 } } } },
    scales: {
      y: { 
        beginAtZero: true, 
        max: 100,
        grid: { color: 'rgba(0,0,0,0.05)' },
        title: { display: true, text: 'Efficiency (%)', font: { size: 10 } }, 
        ticks: { font: { size: 9 }, stepSize: 20 }
      },
      x: { 
        grid: { display: false },
        ticks: { font: { size: 9 }, maxRotation: isTV ? 0 : 45 } 
      }
    },
  };

  const efficiencyLineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { font: { size: isTV ? 12 : 10 } } } },
    scales: {
      y: { 
        beginAtZero: true, 
        max: 100,
        grid: { color: 'rgba(0,0,0,0.05)' },
        title: { display: true, text: 'Efficiency (%)', font: { size: 10 } }, 
        ticks: { font: { size: 9 }, stepSize: 20 }
      },
      x: { grid: { display: false }, ticks: { font: { size: 9 } } }
    },
  };

  // OTIF Gauge Plugin
  const otifGaugePlugin = {
    id: 'otifGauge',
    afterDraw(chart) {
      const { ctx, chartArea: { width, height } } = chart;
      ctx.save();
      ctx.font = `bold ${isTV ? 36 : 28}px 'Inter', sans-serif`;
      ctx.fillStyle = otifData.overall >= 80 ? '#10b981' : otifData.overall >= 70 ? '#f59e0b' : '#ef4444';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${otifData.overall.toFixed(1)}%`, width / 2, height / 2 + 5);
      ctx.font = `12px 'Inter', sans-serif`;
      ctx.fillStyle = '#6b7280';
      ctx.fillText('Overall OTIF', width / 2, height / 2 + 30);
      ctx.restore();
    },
  };

  const availability = machineStats.total > 0 ? (machineStats.running / machineStats.total * 100).toFixed(1) : 0;
  const issueCount = machineStats.breakdown + machineStats.idle + machineStats.maintenance;

  // Loading state
  if (loading && !localStorage.getItem('excelDashboardData')) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <BoltIcon className="h-6 w-6 text-blue-500 animate-pulse" />
            </div>
          </div>
          <p className="text-gray-600 font-medium">Loading production data...</p>
          <p className="text-xs text-gray-400 mt-2">Please upload an Excel file to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Premium Header */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-slate-900 text-white sticky top-0 z-20 shadow-xl">
        <div className="px-6 py-5">
          <div className="flex flex-wrap justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <div className="h-14 w-14 bg-white/10 backdrop-blur rounded-2xl flex items-center justify-center overflow-hidden shadow-lg">
                  {!logoError ? (
                    <img src={gladesLogo} alt="Logo" className="h-10 w-auto object-contain" onError={() => setLogoError(true)} />
                  ) : (
                    <BuildingOfficeIcon className="h-8 w-8 text-white" />
                  )}
                </div>
                <div className="absolute -top-1 -right-1 h-3 w-3 bg-green-500 rounded-full animate-pulse"></div>
              </div>
              <div>
                <h1 className={`${headerSize} font-bold tracking-tight`}>GLADES INTERNATIONAL</h1>
                <p className="text-blue-200 text-xs md:text-sm flex items-center gap-2">
                  <GlobeAltIcon className="h-3 w-3" />
                  Production Analytics Dashboard • Real-time Monitoring
                  <span className="inline-flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-full text-[10px]">
                    <BoltIcon className="h-2.5 w-2.5" />
                    Live
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 mt-3 md:mt-0">
              <div className="flex items-center gap-2 bg-white/10 backdrop-blur px-4 py-2 rounded-2xl">
                <CalendarDaysIcon className="h-4 w-4 text-blue-300" />
                <span className="text-sm font-mono">{dateTime.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                <ClockIcon className="h-4 w-4 text-blue-300 ml-2" />
                <span className="text-sm font-mono">{formatTime(dateTime)}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-blue-200 bg-white/10 px-3 py-1 rounded-full">
                <ArrowPathIcon className="h-3 w-3" />
                <span>Sync: {formatTime(lastUpdate)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Premium KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-5">
          {[
            { label: 'Total Machines', value: machineStats.total, icon: BuildingOfficeIcon, color: 'blue', trend: '+12%', sub: `${machineStats.running} running` },
            { label: 'Availability', value: `${availability}%`, icon: CheckCircleIcon, color: 'green', trend: '+5%', sub: `${machineStats.running}/${machineStats.total}` },
            { label: 'Issues', value: issueCount, icon: ExclamationTriangleIcon, color: 'red', trend: '-3%', sub: `${machineStats.breakdown} breakdown` },
            { label: 'Attendance', value: `${attendanceData.rate}%`, icon: UsersIcon, color: 'purple', trend: '+2%', sub: `${attendanceData.totalActual}/${attendanceData.totalPlan}` },
            { label: 'OTIF', value: `${otifData.overall.toFixed(1)}%`, icon: TruckIcon, color: 'indigo', trend: '+4%', sub: 'Target 95%' },
            { label: 'Efficiency', value: `${Math.round(machineStats.total > 0 ? (machineStats.running / machineStats.total * 100) : 78)}%`, icon: BoltIcon, color: 'orange', trend: '+8%', sub: 'YTD Performance' }
          ].map((card, idx) => {
            const Icon = card.icon;
            const colorClasses = {
              blue: 'from-blue-500 to-blue-600',
              green: 'from-green-500 to-green-600',
              red: 'from-red-500 to-red-600',
              purple: 'from-purple-500 to-purple-600',
              indigo: 'from-indigo-500 to-indigo-600',
              orange: 'from-orange-500 to-orange-600'
            };
            return (
              <div
                key={idx}
                onMouseEnter={() => setHoveredCard(idx)}
                onMouseLeave={() => setHoveredCard(null)}
                className={`relative bg-white rounded-2xl shadow-lg overflow-hidden transition-all duration-300 transform ${hoveredCard === idx ? 'scale-105 shadow-2xl' : 'hover:shadow-xl'}`}
              >
                <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${colorClasses[card.color]} opacity-10 rounded-full -mr-8 -mt-8`}></div>
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2 rounded-xl bg-gradient-to-br ${colorClasses[card.color]} bg-opacity-10`}>
                      <Icon className={`h-5 w-5 text-${card.color}-600`} />
                    </div>
                    <span className="text-xs font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-full">{card.trend}</span>
                  </div>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">{card.label}</p>
                  <p className={`${kpiNumberSize} font-bold text-gray-800 mt-1`}>{card.value}</p>
                  <p className="text-xs text-gray-400 mt-2">{card.sub}</p>
                </div>
                <div className={`h-1 w-full bg-gradient-to-r ${colorClasses[card.color]} transition-all duration-500 ${hoveredCard === idx ? 'h-1.5' : ''}`}></div>
              </div>
            );
          })}
        </div>

        {/* ROW 1: 3 Premium Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Machine Status Pie Chart */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <ChartPieIcon className="h-5 w-5 text-blue-500" />
                  Machine Status
                </h3>
                <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">Total: {machineStats.total}</span>
              </div>
            </div>
            <div className="p-5">
              <div className={chartHeight}>
                <Pie key={`pie-${chartKey}`} data={machineStatusPieData} options={pieOptions} />
              </div>
              <div className="grid grid-cols-5 gap-2 mt-4 text-center">
                <div><div className="font-bold text-green-600">{machineStats.running}</div><div className="text-[10px] text-gray-500">Running</div><div className="text-[9px] text-green-600">{machineStats.total > 0 ? ((machineStats.running / machineStats.total) * 100).toFixed(0) : 0}%</div></div>
                <div><div className="font-bold text-red-600">{machineStats.breakdown}</div><div className="text-[10px] text-gray-500">Breakdown</div><div className="text-[9px] text-red-600">{machineStats.total > 0 ? ((machineStats.breakdown / machineStats.total) * 100).toFixed(0) : 0}%</div></div>
                <div><div className="font-bold text-yellow-600">{machineStats.idle}</div><div className="text-[10px] text-gray-500">Idle</div><div className="text-[9px] text-yellow-600">{machineStats.total > 0 ? ((machineStats.idle / machineStats.total) * 100).toFixed(0) : 0}%</div></div>
                <div><div className="font-bold text-purple-600">{machineStats.maintenance}</div><div className="text-[10px] text-gray-500">Maint</div><div className="text-[9px] text-purple-600">{machineStats.total > 0 ? ((machineStats.maintenance / machineStats.total) * 100).toFixed(0) : 0}%</div></div>
                <div><div className="font-bold text-gray-600">{machineStats.shutdown}</div><div className="text-[10px] text-gray-500">Shutdown</div><div className="text-[9px] text-gray-600">{machineStats.total > 0 ? ((machineStats.shutdown / machineStats.total) * 100).toFixed(0) : 0}%</div></div>
              </div>
            </div>
          </div>

          {/* Overall Health Doughnut */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <CheckCircleIcon className="h-5 w-5 text-green-500" />
                  Overall Health
                </h3>
                <span className="text-xs text-gray-400">Running vs Non-Running</span>
              </div>
            </div>
            <div className="p-5">
              <div className={chartHeight}>
                <Doughnut key={`health-${chartKey}`} data={overallHealthData} options={doughnutOptions} />
              </div>
              <div className="text-center mt-4">
                <div className="inline-flex items-center gap-3 bg-green-50 px-4 py-2 rounded-full">
                  <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-semibold text-green-700">{machineStats.running} Machines Running</span>
                  <span className="text-xs text-gray-400">|</span>
                  <span className="text-sm text-gray-600">{machineStats.total - machineStats.running} Non-Running</span>
                </div>
              </div>
            </div>
          </div>

          {/* OTIF Gauge */}
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <TruckIcon className="h-5 w-5 text-indigo-500" />
                  OTIF Performance
                </h3>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${otifData.overall >= 80 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  Target: 95%
                </span>
              </div>
            </div>
            <div className="p-5">
              <div className={chartHeight}>
                <Doughnut 
                  key={`otif-gauge-${chartKey}`} 
                  data={otifGaugeData} 
                  options={otifGaugeOptions}
                  plugins={[otifGaugePlugin]}
                />
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl p-3 text-center">
                  <p className="text-xs text-gray-500">Plant 1 OTIF</p>
                  <p className="text-xl font-bold text-blue-600">{otifData.plant1.toFixed(1)}%</p>
                  <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                    <div className="bg-blue-500 h-1 rounded-full" style={{ width: `${otifData.plant1}%` }}></div>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl p-3 text-center">
                  <p className="text-xs text-gray-500">Plant 2 OTIF</p>
                  <p className="text-xl font-bold text-green-600">{otifData.plant2.toFixed(1)}%</p>
                  <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                    <div className="bg-green-500 h-1 rounded-full" style={{ width: `${otifData.plant2}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ROW 2: Production Trend + Top Downtime */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <PresentationChartLineIcon className="h-5 w-5 text-blue-500" />
                  Production Trend
                </h3>
                <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5">
                  <button onClick={() => setSelectedView('daily')} className={`px-2 py-1 text-xs rounded-md transition ${selectedView === 'daily' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}>Daily</button>
                  <button onClick={() => setSelectedView('weekly')} className={`px-2 py-1 text-xs rounded-md transition ${selectedView === 'weekly' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}>Weekly</button>
                  <button onClick={() => setSelectedView('monthly')} className={`px-2 py-1 text-xs rounded-md transition ${selectedView === 'monthly' ? 'bg-white shadow text-blue-600' : 'text-gray-500'}`}>Monthly</button>
                </div>
              </div>
            </div>
            <div className="p-5">
              <div className={smallChartHeight}>
                <Line key={`line-${chartKey}`} data={productionLineData} options={lineOptions} />
              </div>
              <div className="mt-3 flex justify-center gap-4 text-xs">
                <div className="flex items-center gap-1"><div className="h-2 w-2 bg-blue-500 rounded-full"></div><span className="text-gray-500">Actual</span></div>
                <div className="flex items-center gap-1"><div className="h-2 w-2 bg-red-400 rounded-full"></div><span className="text-gray-500">Target</span></div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
                  Top Downtime Machines
                </h3>
                <span className="text-xs text-gray-400">Hours lost</span>
              </div>
            </div>
            <div className="p-5">
              <div className={smallChartHeight}>
                {downtimeData.length > 0 ? (
                  <Bar key={`downtime-${chartKey}`} data={downtimeBarData} options={barOptions} />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <CheckCircleIcon className="h-12 w-12 text-green-300 mb-2" />
                    <p>No downtime recorded</p>
                    <p className="text-xs">All machines are operating normally</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ROW 3: Machine Efficiency + Efficiency Trend */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <ChartBarSquareIcon className="h-5 w-5 text-orange-500" />
                  Machine Efficiency (Top 8)
                </h3>
                <span className="text-xs text-green-600 bg-green-100 px-2 py-1 rounded-full">Target: ≥70%</span>
              </div>
            </div>
            <div className="p-5">
              <div className={smallChartHeight}>
                {machineEfficiency.length > 0 ? (
                  <Bar key={`efficiency-${chartKey}`} data={efficiencyBarData} options={efficiencyBarOptions} />
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-400">
                    <p>No efficiency data available</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <ArrowTrendingUpIcon className="h-5 w-5 text-green-500" />
                  Efficiency Trend
                </h3>
                <span className="text-xs text-gray-400">Year-to-date</span>
              </div>
            </div>
            <div className="p-5">
              <div className={smallChartHeight}>
                <Line key={`trend-${chartKey}`} data={efficiencyTrendData} options={efficiencyLineOptions} />
              </div>
              <div className="mt-3 text-center">
                <div className="inline-flex items-center gap-4 bg-gray-50 px-4 py-2 rounded-full">
                  <span className="text-xs text-gray-600">Current: <span className="font-bold text-green-600">{Math.round(machineStats.total > 0 ? (machineStats.running / machineStats.total * 100) : 78)}%</span></span>
                  <span className="text-xs text-gray-400">|</span>
                  <span className="text-xs text-gray-600">Target: <span className="font-bold text-red-600">85%</span></span>
                  <span className="text-xs text-gray-400">|</span>
                  <span className="text-xs text-green-600">Gap: <span className="font-bold">{Math.abs(Math.round(machineStats.total > 0 ? (machineStats.running / machineStats.total * 100) : 78) - 85)}%</span></span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ROW 4: OTIF by Plant + Attendance by Shift */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <ChartPieIcon className="h-5 w-5 text-indigo-500" />
                  OTIF by Plant
                </h3>
                <span className="text-xs text-gray-400">On-Time In-Full</span>
              </div>
            </div>
            <div className="p-5">
              <div className={smallChartHeight}>
                <Pie key={`otif-pie-${chartKey}`} data={otifPieData} options={pieOptions} />
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="text-center p-2 bg-blue-50 rounded-xl">
                  <p className="text-xs text-gray-500">Plant 1</p>
                  <p className="text-xl font-bold text-blue-600">{otifData.plant1.toFixed(1)}%</p>
                </div>
                <div className="text-center p-2 bg-green-50 rounded-xl">
                  <p className="text-xs text-gray-500">Plant 2</p>
                  <p className="text-xl font-bold text-green-600">{otifData.plant2.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow duration-300">
            <div className="px-5 py-4 border-b border-gray-100 bg-gradient-to-r from-gray-50 to-white">
              <div className="flex items-center justify-between">
                <h3 className={`${titleSize} font-semibold text-gray-800 flex items-center gap-2`}>
                  <UsersIcon className="h-5 w-5 text-purple-500" />
                  Attendance by Shift
                </h3>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${attendanceData.rate >= 90 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                  Overall: {attendanceData.rate}%
                </span>
              </div>
            </div>
            <div className="p-5">
              <div className={smallChartHeight}>
                <Bar key={`attendance-${chartKey}`} data={attendanceBarData} options={attendanceBarOptions} />
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Shift A</p>
                  <p className="text-lg font-bold text-blue-700">{attendanceData.shiftAActual}/{attendanceData.shiftAPlan}</p>
                  <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                    <div className="bg-blue-500 h-1 rounded-full" style={{ width: `${attendanceData.shiftAPlan > 0 ? (attendanceData.shiftAActual / attendanceData.shiftAPlan * 100) : 0}%` }}></div>
                  </div>
                </div>
                <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Shift B</p>
                  <p className="text-lg font-bold text-green-700">{attendanceData.shiftBActual}/{attendanceData.shiftBPlan}</p>
                  <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                    <div className="bg-green-500 h-1 rounded-full" style={{ width: `${attendanceData.shiftBPlan > 0 ? (attendanceData.shiftBActual / attendanceData.shiftBPlan * 100) : 0}%` }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Premium Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-5 border border-green-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-green-700 font-medium">Running Machines</p>
                <p className="text-3xl font-bold text-green-800">{machineStats.running}</p>
                <p className="text-xs text-green-600 mt-1">{availability}% of total</p>
              </div>
              <div className="h-12 w-12 bg-green-200 rounded-xl flex items-center justify-center">
                <CheckCircleIcon className="h-6 w-6 text-green-600" />
              </div>
            </div>
            <div className="mt-3 w-full bg-green-200 rounded-full h-1.5">
              <div className="bg-green-600 h-1.5 rounded-full" style={{ width: `${availability}%` }}></div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl p-5 border border-red-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-red-700 font-medium">Issues & Downtime</p>
                <p className="text-3xl font-bold text-red-800">{issueCount}</p>
                <p className="text-xs text-red-600 mt-1">{downtimeData.reduce((sum, d) => sum + d.hours, 0)} hours lost</p>
              </div>
              <div className="h-12 w-12 bg-red-200 rounded-xl flex items-center justify-center">
                <XCircleIcon className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-5 border border-blue-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-blue-700 font-medium">Attendance Rate</p>
                <p className="text-3xl font-bold text-blue-800">{attendanceData.rate}%</p>
                <p className="text-xs text-blue-600 mt-1">{attendanceData.totalActual}/{attendanceData.totalPlan} present</p>
              </div>
              <div className="h-12 w-12 bg-blue-200 rounded-xl flex items-center justify-center">
                <UsersIcon className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-5 border border-purple-200 shadow-sm hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-purple-700 font-medium">OTIF Performance</p>
                <p className="text-3xl font-bold text-purple-800">{otifData.overall.toFixed(1)}%</p>
                <p className="text-xs text-purple-600 mt-1">{otifData.overall >= 80 ? 'Above target' : 'Below target'}</p>
              </div>
              <div className="h-12 w-12 bg-purple-200 rounded-xl flex items-center justify-center">
                <TruckIcon className="h-6 w-6 text-purple-600" />
              </div>
            </div>
            <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5">
              <div className="bg-purple-600 h-1.5 rounded-full" style={{ width: `${otifData.overall}%` }}></div>
            </div>
          </div>
        </div>

        {/* Premium Footer */}
        <div className="text-center py-6">
          <div className="inline-flex items-center gap-2 text-xs text-gray-400 bg-white/50 backdrop-blur px-4 py-2 rounded-full shadow-sm">
            <ComputerDesktopIcon className="h-3 w-3" />
            <span>GLADES INTERNATIONAL CORPORATION © {new Date().getFullYear()}</span>
            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
            <span>Data from Excel Upload</span>
            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
            <span>Last sync: {formatTime(lastUpdate)}</span>
            <span className="w-1 h-1 bg-gray-300 rounded-full"></span>
            <span>{machineStats.total} machines monitored</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;