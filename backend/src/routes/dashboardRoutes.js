// src/routes/dashboardRoutes.js - FIXED VERSION
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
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
} = require('../controllers/dashboardController');
const excelParser = require('../utils/excelParser');
const XLSX = require('xlsx');

// ==================== MIDDLEWARE ====================
// All dashboard routes require authentication
router.use(protect);

// ==================== MAIN DASHBOARD ENDPOINTS ====================

/**
 * GET /api/dashboard/stats
 * Get main dashboard statistics
 * Access: All authenticated users
 */
router.get('/stats', getDashboardStats);

/**
 * GET /api/dashboard/summary
 * Get production summary
 * Access: All authenticated users
 */
router.get('/summary', getProductionSummary);

/**
 * GET /api/dashboard/realtime
 * Get real-time metrics
 * Access: All authenticated users
 */
router.get('/realtime', getRealTimeMetrics);

/**
 * GET /api/dashboard/plant-comparison
 * Get plant comparison data
 * Access: All authenticated users
 */
router.get('/plant-comparison', getPlantComparison);

/**
 * GET /api/dashboard/health
 * Check dashboard API health
 * Access: All authenticated users
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Dashboard API is running',
    timestamp: new Date().toISOString(),
    user: {
      id: req.user?.id,
      email: req.user?.email,
      role: req.user?.role
    }
  });
});

// ==================== DATA ENDPOINTS ====================

/**
 * GET /api/dashboard/capacity
 * Get capacity utilization data
 * Access: All authenticated users
 * Query params: plant, machine, limit
 */
router.get('/capacity', getCapacityData);

/**
 * GET /api/dashboard/machines
 * Get machine status data
 * Access: All authenticated users
 * Query params: plant, status, search
 */
router.get('/machines', getMachineStatus);

/**
 * GET /api/dashboard/downtime
 * Get downtime data
 * Access: All authenticated users
 * Query params: plant, machine, fromDate, toDate, limit
 */
router.get('/downtime', getDowntime);

/**
 * GET /api/dashboard/attendance
 * Get attendance data
 * Access: All authenticated users
 * Query params: shift, department
 */
router.get('/attendance', getAttendance);

/**
 * GET /api/dashboard/hourly
 * Get hourly production data
 * Access: All authenticated users
 * Query params: machine, limit
 */
router.get('/hourly', getHourlyProduction);

/**
 * GET /api/dashboard/trouble-reports
 * Get trouble reports
 * Access: All authenticated users
 * Query params: status, machine, limit
 */
router.get('/trouble-reports', getTroubleReports);

/**
 * GET /api/dashboard/otif
 * Get OTIF data
 * Access: All authenticated users
 */
router.get('/otif', getOTIF);

// ==================== EXPORT ENDPOINTS (Admin/Manager only) ====================

/**
 * GET /api/dashboard/export/machines
 * Export machine status to JSON
 * Access: Admin, Manager
 */
router.get('/export/machines', authorize('admin', 'manager'), async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    const machines = data.machineStatus || [];
    
    res.json({
      success: true,
      data: machines,
      count: machines.length,
      exportedAt: new Date().toISOString(),
      exportedBy: req.user?.email
    });
  } catch (error) {
    console.error('Error exporting machines:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to export machine data'
    });
  }
});

/**
 * GET /api/dashboard/export/downtime
 * Export downtime to JSON
 * Access: Admin, Manager
 */
router.get('/export/downtime', authorize('admin', 'manager'), async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    const downtime = data.downtime || [];
    
    res.json({
      success: true,
      data: downtime,
      count: downtime.length,
      exportedAt: new Date().toISOString(),
      exportedBy: req.user?.email
    });
  } catch (error) {
    console.error('Error exporting downtime:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to export downtime data'
    });
  }
});

/**
 * GET /api/dashboard/export/attendance
 * Export attendance to JSON
 * Access: Admin, Manager
 */
router.get('/export/attendance', authorize('admin', 'manager'), async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    const attendance = data.attendance || { shiftA: {}, shiftB: {} };
    
    res.json({
      success: true,
      data: attendance,
      exportedAt: new Date().toISOString(),
      exportedBy: req.user?.email
    });
  } catch (error) {
    console.error('Error exporting attendance:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to export attendance data'
    });
  }
});

/**
 * GET /api/dashboard/export/capacity
 * Export capacity data to JSON
 * Access: Admin, Manager
 */
router.get('/export/capacity', authorize('admin', 'manager'), async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    const capacity = data.capacityUtilization || [];
    
    res.json({
      success: true,
      data: capacity,
      count: capacity.length,
      exportedAt: new Date().toISOString(),
      exportedBy: req.user?.email
    });
  } catch (error) {
    console.error('Error exporting capacity:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to export capacity data'
    });
  }
});

/**
 * GET /api/dashboard/export/all
 * Export all dashboard data to JSON
 * Access: Admin only
 */
router.get('/export/all', authorize('admin'), async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    
    const exportData = {
      exportedAt: new Date().toISOString(),
      exportedBy: req.user?.email,
      summary: {
        machines: data.machineStatus?.length || 0,
        downtime: data.downtime?.length || 0,
        capacity: data.capacityUtilization?.length || 0,
        attendance: data.attendance ? 'present' : 'absent',
        lastUpdate: data.lastUpdate
      },
      machineStatus: data.machineStatus || [],
      downtime: data.downtime || [],
      capacityUtilization: data.capacityUtilization || [],
      attendance: data.attendance || {},
      hourlyProduction: data.hourlyProduction || [],
      troubleReports: data.troubleReports || [],
      otif: data.otif || {},
      dashboardStats: data.dashboardStats || {}
    };
    
    res.json({
      success: true,
      data: exportData
    });
  } catch (error) {
    console.error('Error exporting all data:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to export dashboard data'
    });
  }
});

// ==================== EXCEL EXPORT ENDPOINTS ====================

/**
 * GET /api/dashboard/export/machines/excel
 * Export machine status to Excel file
 * Access: Admin, Manager
 */
router.get('/export/machines/excel', authorize('admin', 'manager'), async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    const machines = data.machineStatus || [];
    
    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(machines);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Machine Status');
    
    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=machine-status-${Date.now()}.xlsx`);
    res.send(buffer);
  } catch (error) {
    console.error('Error exporting machines to Excel:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to export machines to Excel'
    });
  }
});

/**
 * GET /api/dashboard/export/downtime/excel
 * Export downtime to Excel file
 * Access: Admin, Manager
 */
router.get('/export/downtime/excel', authorize('admin', 'manager'), async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    const downtime = data.downtime || [];
    
    const worksheet = XLSX.utils.json_to_sheet(downtime);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Downtime');
    
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=downtime-${Date.now()}.xlsx`);
    res.send(buffer);
  } catch (error) {
    console.error('Error exporting downtime to Excel:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to export downtime to Excel'
    });
  }
});

// ==================== STATS ENDPOINTS ====================

/**
 * GET /api/dashboard/stats/machines
 * Get machine statistics only
 * Access: All authenticated users
 */
router.get('/stats/machines', async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    const machines = data.machineStatus || [];
    
    const stats = {
      total: machines.length,
      running: machines.filter(m => m.status?.toLowerCase().includes('running')).length,
      idle: machines.filter(m => m.status?.toLowerCase().includes('idle')).length,
      breakdown: machines.filter(m => m.status?.toLowerCase().includes('breakdown')).length,
      maintenance: machines.filter(m => m.status?.toLowerCase().includes('maintenance')).length,
      availability: machines.length > 0 
        ? ((machines.filter(m => m.status?.toLowerCase().includes('running')).length / machines.length) * 100).toFixed(1) 
        : 0
    };
    
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error getting machine stats:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get machine statistics'
    });
  }
});

/**
 * GET /api/dashboard/stats/production
 * Get production statistics only
 * Access: All authenticated users
 */
router.get('/stats/production', async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    const production = data.hourlyProduction || [];
    const capacity = data.capacityUtilization || [];
    
    const stats = {
      totalOutput: production.reduce((sum, p) => sum + (p.total || 0), 0),
      avgUtilization: capacity.length > 0 
        ? capacity.reduce((sum, c) => sum + ((c.octUtil || 0) + (c.novUtil || 0) + (c.decUtil || 0)) / 3, 0) / capacity.length * 100
        : 0,
      shiftARatio: production.reduce((sum, p) => sum + (p.shiftA || 0), 0) / (production.reduce((sum, p) => sum + (p.total || 0), 0) || 1) * 100,
      shiftBRatio: production.reduce((sum, p) => sum + (p.shiftB || 0), 0) / (production.reduce((sum, p) => sum + (p.total || 0), 0) || 1) * 100
    };
    
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error getting production stats:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get production statistics'
    });
  }
});

// ==================== DEBUG ENDPOINTS (Development only) ====================

if (process.env.NODE_ENV === 'development') {
  /**
   * GET /api/dashboard/debug/data
   * Get raw data for debugging
   * Access: Development only
   */
  router.get('/debug/data', authorize('admin'), async (req, res) => {
    try {
      const data = excelParser.getCurrentData();
      res.json({
        success: true,
        data: {
          machineStatusCount: data.machineStatus?.length || 0,
          downtimeCount: data.downtime?.length || 0,
          capacityCount: data.capacityUtilization?.length || 0,
          attendanceLoaded: !!data.attendance,
          lastUpdate: data.lastUpdate,
          rawData: process.env.NODE_ENV === 'development' ? data : undefined
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  });
}

// ==================== 404 HANDLER ====================
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Dashboard route not found: ${req.method} ${req.originalUrl}`,
    availableEndpoints: [
      'GET /api/dashboard/stats',
      'GET /api/dashboard/summary',
      'GET /api/dashboard/realtime',
      'GET /api/dashboard/plant-comparison',
      'GET /api/dashboard/capacity',
      'GET /api/dashboard/machines',
      'GET /api/dashboard/downtime',
      'GET /api/dashboard/attendance',
      'GET /api/dashboard/hourly',
      'GET /api/dashboard/trouble-reports',
      'GET /api/dashboard/otif',
      'GET /api/dashboard/health',
      'GET /api/dashboard/export/machines',
      'GET /api/dashboard/export/downtime',
      'GET /api/dashboard/export/attendance',
      'GET /api/dashboard/export/capacity',
      'GET /api/dashboard/export/all',
      'GET /api/dashboard/export/machines/excel',
      'GET /api/dashboard/export/downtime/excel',
      'GET /api/dashboard/stats/machines',
      'GET /api/dashboard/stats/production'
    ]
  });
});

module.exports = router;