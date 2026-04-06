// src/controllers/dashboardController.js - FIXED VERSION
const excelParser = require('../utils/excelParser');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');

// ==================== DASHBOARD STATS ====================

/**
 * @desc    Get dashboard statistics
 * @route   GET /api/dashboard/stats
 * @access  Private
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  
  const stats = {
    machines: data.dashboardStats?.machines || {
      total: data.machineStatus?.length || 0,
      running: 0,
      idle: 0,
      breakdown: 0,
      maintenance: 0,
      availability: 0
    },
    plants: data.dashboardStats?.plants || {
      plant1: { total: 0, running: 0, utilization: 0 },
      plant2: { total: 0, running: 0, utilization: 0 }
    },
    production: data.dashboardStats?.production || {
      totalOutput: 0,
      avgUtilization: 0,
      hourlyTotal: 0,
      capacityCount: 0
    },
    downtime: data.dashboardStats?.downtime || {
      total: 0,
      events: 0
    },
    attendance: data.dashboardStats?.attendance || {
      totalPlanned: 0,
      totalActual: 0,
      rate: 0
    },
    troubleReports: data.dashboardStats?.troubleReports || {
      total: 0,
      critical: 0
    },
    lastUpdate: data.lastUpdate || new Date()
  };
  
  res.json({ 
    success: true, 
    data: stats,
    timestamp: new Date().toISOString()
  });
});

// ==================== CAPACITY DATA ====================

/**
 * @desc    Get capacity utilization data
 * @route   GET /api/dashboard/capacity
 * @access  Private
 */
const getCapacityData = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const { plant, machine, limit = 50 } = req.query;
  
  let capacityData = data.capacityUtilization || [];
  
  // Apply filters
  if (plant && plant !== 'all') {
    capacityData = capacityData.filter(c => c.plant === plant);
  }
  
  if (machine && machine !== 'all') {
    capacityData = capacityData.filter(c => c.machine === machine);
  }
  
  // Limit results
  if (limit && parseInt(limit) > 0) {
    capacityData = capacityData.slice(0, parseInt(limit));
  }
  
  // Calculate summary
  const summary = {
    total: capacityData.length,
    avgDailyCap: capacityData.reduce((sum, c) => sum + (c.dailyCap || 0), 0) / (capacityData.length || 1),
    avgOctUtil: capacityData.reduce((sum, c) => sum + (c.octUtil || 0), 0) / (capacityData.length || 1),
    avgNovUtil: capacityData.reduce((sum, c) => sum + (c.novUtil || 0), 0) / (capacityData.length || 1),
    avgDecUtil: capacityData.reduce((sum, c) => sum + (c.decUtil || 0), 0) / (capacityData.length || 1)
  };
  
  res.json({ 
    success: true, 
    data: capacityData,
    summary,
    count: capacityData.length,
    filters: { plant, machine, limit: parseInt(limit) }
  });
});

// ==================== MACHINE STATUS ====================

/**
 * @desc    Get machine status data
 * @route   GET /api/dashboard/machine-status
 * @access  Private
 */
const getMachineStatus = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const { plant, status, search } = req.query;
  
  let machineData = data.machineStatus || [];
  
  // Apply filters
  if (plant && plant !== 'all') {
    machineData = machineData.filter(m => m.plant === plant);
  }
  
  if (status && status !== 'all') {
    machineData = machineData.filter(m => 
      m.status && m.status.toLowerCase().includes(status.toLowerCase())
    );
  }
  
  if (search && search !== '') {
    const searchLower = search.toLowerCase();
    machineData = machineData.filter(m => 
      m.machine?.toLowerCase().includes(searchLower) ||
      m.process?.toLowerCase().includes(searchLower) ||
      m.operator?.toLowerCase().includes(searchLower)
    );
  }
  
  // Calculate summary
  const summary = {
    total: machineData.length,
    running: machineData.filter(m => m.status && m.status.toLowerCase().includes('running')).length,
    idle: machineData.filter(m => m.status && m.status.toLowerCase().includes('idle')).length,
    breakdown: machineData.filter(m => m.status && m.status.toLowerCase().includes('breakdown')).length,
    maintenance: machineData.filter(m => m.status && m.status.toLowerCase().includes('maintenance')).length,
    shutdown: machineData.filter(m => m.status && m.status.toLowerCase().includes('shutdown')).length
  };
  
  summary.availability = summary.total > 0 ? ((summary.running / summary.total) * 100).toFixed(1) : 0;
  
  res.json({ 
    success: true, 
    data: machineData,
    summary,
    count: machineData.length
  });
});

// ==================== DOWNTIME ====================

/**
 * @desc    Get downtime data
 * @route   GET /api/dashboard/downtime
 * @access  Private
 */
const getDowntime = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const { plant, machine, limit = 50, fromDate, toDate } = req.query;
  
  let downtimeData = data.downtime || [];
  
  // Apply filters
  if (plant && plant !== 'all') {
    downtimeData = downtimeData.filter(d => d.plant === plant);
  }
  
  if (machine && machine !== 'all') {
    downtimeData = downtimeData.filter(d => d.machine === machine);
  }
  
  if (fromDate) {
    downtimeData = downtimeData.filter(d => d.date >= fromDate);
  }
  
  if (toDate) {
    downtimeData = downtimeData.filter(d => d.date <= toDate);
  }
  
  // Sort by date (most recent first)
  downtimeData.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  // Limit results
  if (limit && parseInt(limit) > 0) {
    downtimeData = downtimeData.slice(0, parseInt(limit));
  }
  
  // Calculate summary
  const totalHours = downtimeData.reduce((sum, d) => {
    const hours = parseFloat(d.duration) || 0;
    return sum + hours;
  }, 0);
  
  const summary = {
    totalEvents: downtimeData.length,
    totalHours: totalHours.toFixed(1),
    avgDuration: downtimeData.length > 0 ? (totalHours / downtimeData.length).toFixed(1) : 0,
    topMachines: [...new Set(downtimeData.map(d => d.machine))].slice(0, 5),
    topReasons: [...new Set(downtimeData.map(d => d.reason))].slice(0, 5)
  };
  
  res.json({ 
    success: true, 
    data: downtimeData,
    summary,
    count: downtimeData.length
  });
});

// ==================== ATTENDANCE ====================

/**
 * @desc    Get attendance data
 * @route   GET /api/dashboard/attendance
 * @access  Private
 */
const getAttendance = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const { shift, department } = req.query;
  
  let attendanceData = data.attendance || { shiftA: {}, shiftB: {} };
  
  // Filter by shift
  if (shift && shift !== 'all') {
    const shiftKey = shift === 'A' ? 'shiftA' : 'shiftB';
    attendanceData = { [shiftKey]: attendanceData[shiftKey] };
  }
  
  // Filter by department
  if (department && department !== 'all') {
    const filtered = { shiftA: {}, shiftB: {} };
    
    if (attendanceData.shiftA && attendanceData.shiftA[department]) {
      filtered.shiftA[department] = attendanceData.shiftA[department];
    }
    
    if (attendanceData.shiftB && attendanceData.shiftB[department]) {
      filtered.shiftB[department] = attendanceData.shiftB[department];
    }
    
    attendanceData = filtered;
  }
  
  // Calculate summary
  let totalActual = 0, totalPlanned = 0;
  
  if (attendanceData.shiftA) {
    Object.values(attendanceData.shiftA).forEach(d => {
      totalActual += d.actual || 0;
      totalPlanned += d.plan || 0;
    });
  }
  
  if (attendanceData.shiftB) {
    Object.values(attendanceData.shiftB).forEach(d => {
      totalActual += d.actual || 0;
      totalPlanned += d.plan || 0;
    });
  }
  
  const summary = {
    totalActual,
    totalPlanned,
    attendanceRate: totalPlanned > 0 ? ((totalActual / totalPlanned) * 100).toFixed(1) : 0,
    shiftARate: attendanceData.shiftA ? calculateShiftRate(attendanceData.shiftA) : 0,
    shiftBRate: attendanceData.shiftB ? calculateShiftRate(attendanceData.shiftB) : 0
  };
  
  res.json({ 
    success: true, 
    data: attendanceData,
    summary
  });
});

// Helper function to calculate shift rate
const calculateShiftRate = (shiftData) => {
  let actual = 0, plan = 0;
  Object.values(shiftData).forEach(d => {
    actual += d.actual || 0;
    plan += d.plan || 0;
  });
  return plan > 0 ? ((actual / plan) * 100).toFixed(1) : 0;
};

// ==================== HOURLY PRODUCTION ====================

/**
 * @desc    Get hourly production data
 * @route   GET /api/dashboard/hourly-production
 * @access  Private
 */
const getHourlyProduction = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const { machine, limit = 20 } = req.query;
  
  let productionData = data.hourlyProduction || [];
  
  // Apply filters
  if (machine && machine !== 'all') {
    productionData = productionData.filter(p => p.machine === machine);
  }
  
  // Limit results
  if (limit && parseInt(limit) > 0) {
    productionData = productionData.slice(0, parseInt(limit));
  }
  
  // Calculate summary
  const summary = {
    totalOutput: productionData.reduce((sum, p) => sum + (p.total || 0), 0),
    avgShiftA: productionData.reduce((sum, p) => sum + (p.shiftA || 0), 0) / (productionData.length || 1),
    avgShiftB: productionData.reduce((sum, p) => sum + (p.shiftB || 0), 0) / (productionData.length || 1),
    topMachines: productionData.slice(0, 5).map(p => ({
      machine: p.machine,
      output: p.total
    }))
  };
  
  res.json({ 
    success: true, 
    data: productionData,
    summary,
    count: productionData.length
  });
});

// ==================== TROUBLE REPORTS ====================

/**
 * @desc    Get trouble reports
 * @route   GET /api/dashboard/trouble-reports
 * @access  Private
 */
const getTroubleReports = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const { status, machine, limit = 20 } = req.query;
  
  let reportsData = data.troubleReports || [];
  
  // Apply filters
  if (status && status !== 'all') {
    reportsData = reportsData.filter(r => r.status === status);
  }
  
  if (machine && machine !== 'all') {
    reportsData = reportsData.filter(r => r.machine === machine);
  }
  
  // Sort by date (most recent first)
  reportsData.sort((a, b) => new Date(b.dateStarted) - new Date(a.dateStarted));
  
  // Limit results
  if (limit && parseInt(limit) > 0) {
    reportsData = reportsData.slice(0, parseInt(limit));
  }
  
  const summary = {
    total: reportsData.length,
    open: reportsData.filter(r => r.status === 'Open' || r.status === 'Not running').length,
    closed: reportsData.filter(r => r.status === 'Closed' || r.status === 'Resolved').length,
    inProgress: reportsData.filter(r => r.status === 'In Progress').length
  };
  
  res.json({ 
    success: true, 
    data: reportsData,
    summary
  });
});

// ==================== OTIF ====================

/**
 * @desc    Get OTIF data
 * @route   GET /api/dashboard/otif
 * @access  Private
 */
const getOTIF = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const otifData = data.otif || {};
  
  const summary = {
    overallOTIF: otifData.overallOTIF || 0,
    plant1OTIF: otifData.plant1OTIF || 0,
    plant2OTIF: otifData.plant2OTIF || 0,
    plannedSKU: (otifData.plannedSKU?.plant1 || 0) + (otifData.plannedSKU?.plant2 || 0),
    completedSKU: (otifData.completedSKU?.plant1 || 0) + (otifData.completedSKU?.plant2 || 0),
    status: (otifData.overallOTIF || 0) >= 95 ? 'Excellent' : 
            (otifData.overallOTIF || 0) >= 85 ? 'Good' : 
            (otifData.overallOTIF || 0) >= 70 ? 'Needs Improvement' : 'Critical'
  };
  
  res.json({ 
    success: true, 
    data: otifData,
    summary
  });
});

// ==================== PRODUCTION SUMMARY ====================

/**
 * @desc    Get production summary
 * @route   GET /api/dashboard/production-summary
 * @access  Private
 */
const getProductionSummary = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const { dashboardStats, hourlyProduction, capacityUtilization, machineStatus, otif, attendance } = data;
  
  const summary = {
    overview: {
      totalProduction: dashboardStats?.production?.hourlyTotal || 0,
      avgUtilization: dashboardStats?.production?.avgUtilization || 0,
      totalMachines: dashboardStats?.machines?.total || machineStatus?.length || 0,
      runningMachines: dashboardStats?.machines?.running || 0,
      attendanceRate: dashboardStats?.attendance?.rate || 0,
      otifRate: otif?.overallOTIF || 0
    },
    production: {
      hourlyTotal: hourlyProduction?.reduce((sum, p) => sum + (p.total || 0), 0) || 0,
      shiftATotal: hourlyProduction?.reduce((sum, p) => sum + (p.shiftA || 0), 0) || 0,
      shiftBTotal: hourlyProduction?.reduce((sum, p) => sum + (p.shiftB || 0), 0) || 0,
      topPerformers: hourlyProduction?.slice(0, 5).map(p => ({
        machine: p.machine,
        output: p.total,
        efficiency: p.plan > 0 ? ((p.total / p.plan) * 100).toFixed(1) : 0
      })) || []
    },
    capacity: {
      totalMachines: capacityUtilization?.length || 0,
      avgDailyCap: capacityUtilization?.reduce((sum, c) => sum + (c.dailyCap || 0), 0) / (capacityUtilization?.length || 1),
      avgUtilization: dashboardStats?.production?.avgUtilization || 0
    },
    timestamp: new Date().toISOString()
  };
  
  res.json({ 
    success: true, 
    data: summary
  });
});

// ==================== REAL-TIME METRICS ====================

/**
 * @desc    Get real-time metrics
 * @route   GET /api/dashboard/realtime-metrics
 * @access  Private
 */
const getRealTimeMetrics = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const { dashboardStats, machineStatus, downtime, attendance, otif } = data;
  
  const metrics = {
    timestamp: new Date().toISOString(),
    machines: {
      running: dashboardStats?.machines?.running || 0,
      idle: dashboardStats?.machines?.idle || 0,
      breakdown: dashboardStats?.machines?.breakdown || 0,
      maintenance: dashboardStats?.machines?.maintenance || 0,
      total: dashboardStats?.machines?.total || machineStatus?.length || 0,
      availability: dashboardStats?.machines?.availability || 0
    },
    production: {
      currentOutput: dashboardStats?.production?.hourlyTotal || 0,
      efficiency: dashboardStats?.production?.avgUtilization || 0,
      capacityCount: dashboardStats?.production?.capacityCount || 0
    },
    quality: {
      troubleReports: dashboardStats?.troubleReports?.total || 0,
      criticalIssues: dashboardStats?.troubleReports?.critical || 0
    },
    downtime: {
      totalHours: dashboardStats?.downtime?.total || 0,
      events: dashboardStats?.downtime?.events || downtime?.length || 0,
      recent: downtime?.slice(0, 5).map(d => ({
        machine: d.machine,
        duration: d.duration,
        reason: d.reason
      })) || []
    },
    attendance: {
      rate: dashboardStats?.attendance?.rate || 0,
      present: dashboardStats?.attendance?.totalActual || 0,
      planned: dashboardStats?.attendance?.totalPlanned || 0
    },
    otif: {
      rate: otif?.overallOTIF || 0,
      status: (otif?.overallOTIF || 0) >= 95 ? 'On Track' : 
              (otif?.overallOTIF || 0) >= 85 ? 'Approaching' : 'At Risk'
    }
  };
  
  res.json({ 
    success: true, 
    data: metrics
  });
});

// ==================== PLANT COMPARISON ====================

/**
 * @desc    Get plant comparison data
 * @route   GET /api/dashboard/plant-comparison
 * @access  Private
 */
const getPlantComparison = asyncHandler(async (req, res) => {
  const data = excelParser.getCurrentData();
  const machineStatus = data.machineStatus || [];
  
  const plant1Machines = machineStatus.filter(m => m.plant === 'P1' || m.plant === 'Plant1');
  const plant2Machines = machineStatus.filter(m => m.plant === 'P2' || m.plant === 'Plant2');
  
  const plant1Running = plant1Machines.filter(m => m.status && m.status.toLowerCase().includes('running')).length;
  const plant2Running = plant2Machines.filter(m => m.status && m.status.toLowerCase().includes('running')).length;
  
  const comparison = {
    plant1: {
      total: plant1Machines.length,
      running: plant1Running,
      idle: plant1Machines.filter(m => m.status && m.status.toLowerCase().includes('idle')).length,
      breakdown: plant1Machines.filter(m => m.status && m.status.toLowerCase().includes('breakdown')).length,
      availability: plant1Machines.length > 0 ? ((plant1Running / plant1Machines.length) * 100).toFixed(1) : 0
    },
    plant2: {
      total: plant2Machines.length,
      running: plant2Running,
      idle: plant2Machines.filter(m => m.status && m.status.toLowerCase().includes('idle')).length,
      breakdown: plant2Machines.filter(m => m.status && m.status.toLowerCase().includes('breakdown')).length,
      availability: plant2Machines.length > 0 ? ((plant2Running / plant2Machines.length) * 100).toFixed(1) : 0
    }
  };
  
  comparison.difference = {
    total: Math.abs(comparison.plant1.total - comparison.plant2.total),
    running: Math.abs(comparison.plant1.running - comparison.plant2.running),
    availability: Math.abs(comparison.plant1.availability - comparison.plant2.availability)
  };
  
  res.json({ 
    success: true, 
    data: comparison
  });
});

module.exports = { 
  getDashboardStats, 
  getCapacityData, 
  getMachineStatus, 
  getDowntime, 
  getAttendance, 
  getHourlyProduction, 
  getTroubleReports,
  getOTIF,
  getProductionSummary,
  getRealTimeMetrics,
  getPlantComparison
};