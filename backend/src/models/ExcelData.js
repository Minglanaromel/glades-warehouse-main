// src/models/ExcelData.js - COMPLETE MODEL
const fs = require('fs');
const path = require('path');

const EXCEL_DATA_FILE = path.join(__dirname, '../data/excel-data.json');
const UPLOAD_HISTORY_FILE = path.join(__dirname, '../data/upload-history.json');

class ExcelData {
  // ==================== FILE OPERATIONS ====================
  
  static _ensureDataDir() {
    const dataDir = path.dirname(EXCEL_DATA_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  // ==================== MAIN DATA OPERATIONS ====================
  
  /**
   * Get all current Excel data
   */
  static getCurrentData() {
    try {
      this._ensureDataDir();
      if (!fs.existsSync(EXCEL_DATA_FILE)) {
        return this.getDefaultData();
      }
      const data = fs.readFileSync(EXCEL_DATA_FILE, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading Excel data file:', error.message);
      return this.getDefaultData();
    }
  }

  /**
   * Get default/empty data structure
   */
  static getDefaultData() {
    return {
      capacityUtilization: [],
      machineStatus: [],
      downtime: [],
      attendance: {
        shiftA: {},
        shiftB: {},
        summary: {
          totalActual: 0,
          totalPlanned: 0,
          attendanceRate: 0
        }
      },
      hourlyProduction: [],
      troubleReports: [],
      otif: {
        plannedSKU: { plant1: 0, plant2: 0 },
        completedSKU: { plant1: 0, plant2: 0 },
        plant1OTIF: 0,
        plant2OTIF: 0,
        overallOTIF: 0
      },
      dashboardStats: {
        machines: { total: 0, running: 0, idle: 0, breakdown: 0, maintenance: 0, availability: 0 },
        plants: {
          plant1: { total: 0, running: 0, utilization: 0 },
          plant2: { total: 0, running: 0, utilization: 0 }
        },
        production: { totalOutput: 0, avgUtilization: 0, hourlyTotal: 0, capacityCount: 0 },
        downtime: { total: 0, events: 0 },
        attendance: { totalPlanned: 0, totalActual: 0, rate: 0 },
        troubleReports: { total: 0, critical: 0 }
      },
      lastUpdate: new Date().toISOString(),
      lastUpload: null,
      uploadCount: 0
    };
  }

  /**
   * Save current Excel data
   */
  static saveCurrentData(data) {
    try {
      this._ensureDataDir();
      const updatedData = {
        ...data,
        lastUpdate: new Date().toISOString()
      };
      fs.writeFileSync(EXCEL_DATA_FILE, JSON.stringify(updatedData, null, 2));
      return true;
    } catch (error) {
      console.error('Error saving Excel data:', error.message);
      return false;
    }
  }

  /**
   * Update specific section of data
   */
  static updateSection(section, data) {
    const currentData = this.getCurrentData();
    currentData[section] = data;
    currentData.lastUpdate = new Date().toISOString();
    this.saveCurrentData(currentData);
    return currentData;
  }

  // ==================== MACHINE STATUS OPERATIONS ====================
  
  static getMachineStatus() {
    const data = this.getCurrentData();
    return data.machineStatus || [];
  }

  static updateMachineStatus(machines) {
    return this.updateSection('machineStatus', machines);
  }

  static addMachineStatus(machine) {
    const machines = this.getMachineStatus();
    machine.id = `machine-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    machines.push(machine);
    return this.updateMachineStatus(machines);
  }

  static updateMachineStatusById(id, updates) {
    const machines = this.getMachineStatus();
    const index = machines.findIndex(m => m.id === id);
    if (index !== -1) {
      machines[index] = { ...machines[index], ...updates };
      this.updateMachineStatus(machines);
      return machines[index];
    }
    return null;
  }

  // ==================== DOWNTIME OPERATIONS ====================
  
  static getDowntime() {
    const data = this.getCurrentData();
    return data.downtime || [];
  }

  static updateDowntime(downtime) {
    return this.updateSection('downtime', downtime);
  }

  static addDowntimeRecord(record) {
    const downtime = this.getDowntime();
    record.id = `downtime-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    record.createdAt = new Date().toISOString();
    downtime.push(record);
    return this.updateDowntime(downtime);
  }

  // ==================== CAPACITY OPERATIONS ====================
  
  static getCapacityUtilization() {
    const data = this.getCurrentData();
    return data.capacityUtilization || [];
  }

  static updateCapacityUtilization(capacity) {
    return this.updateSection('capacityUtilization', capacity);
  }

  // ==================== ATTENDANCE OPERATIONS ====================
  
  static getAttendance() {
    const data = this.getCurrentData();
    return data.attendance || { shiftA: {}, shiftB: {} };
  }

  static updateAttendance(attendance) {
    return this.updateSection('attendance', attendance);
  }

  static updateShiftAttendance(shift, department, actual, plan) {
    const attendance = this.getAttendance();
    if (!attendance[shift]) {
      attendance[shift] = {};
    }
    attendance[shift][department] = { actual, plan };
    
    // Recalculate summary
    let totalActual = 0, totalPlanned = 0;
    Object.values(attendance.shiftA || {}).forEach(d => {
      totalActual += d.actual || 0;
      totalPlanned += d.plan || 0;
    });
    Object.values(attendance.shiftB || {}).forEach(d => {
      totalActual += d.actual || 0;
      totalPlanned += d.plan || 0;
    });
    
    attendance.summary = {
      totalActual,
      totalPlanned,
      attendanceRate: totalPlanned > 0 ? (totalActual / totalPlanned * 100).toFixed(1) : 0
    };
    
    return this.updateAttendance(attendance);
  }

  // ==================== PRODUCTION OPERATIONS ====================
  
  static getHourlyProduction() {
    const data = this.getCurrentData();
    return data.hourlyProduction || [];
  }

  static updateHourlyProduction(production) {
    return this.updateSection('hourlyProduction', production);
  }

  // ==================== OTIF OPERATIONS ====================
  
  static getOTIF() {
    const data = this.getCurrentData();
    return data.otif || {
      plannedSKU: { plant1: 0, plant2: 0 },
      completedSKU: { plant1: 0, plant2: 0 },
      plant1OTIF: 0,
      plant2OTIF: 0,
      overallOTIF: 0
    };
  }

  static updateOTIF(otif) {
    return this.updateSection('otif', otif);
  }

  // ==================== UPLOAD HISTORY OPERATIONS ====================
  
  static getUploadHistory() {
    try {
      this._ensureDataDir();
      if (!fs.existsSync(UPLOAD_HISTORY_FILE)) {
        return [];
      }
      const data = fs.readFileSync(UPLOAD_HISTORY_FILE, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading upload history:', error.message);
      return [];
    }
  }

  static addUploadRecord(record) {
    const history = this.getUploadHistory();
    const newRecord = {
      id: Date.now().toString(),
      filename: record.filename,
      size: record.size,
      uploadedBy: record.uploadedBy,
      uploadedAt: new Date().toISOString(),
      status: record.status || 'success',
      stats: record.stats || {}
    };
    history.unshift(newRecord);
    
    // Keep only last 100 records
    const trimmedHistory = history.slice(0, 100);
    
    try {
      this._ensureDataDir();
      fs.writeFileSync(UPLOAD_HISTORY_FILE, JSON.stringify(trimmedHistory, null, 2));
      
      // Update upload count in main data
      const currentData = this.getCurrentData();
      currentData.uploadCount = trimmedHistory.length;
      currentData.lastUpload = newRecord.uploadedAt;
      this.saveCurrentData(currentData);
      
      return newRecord;
    } catch (error) {
      console.error('Error saving upload history:', error.message);
      return null;
    }
  }

  static deleteUploadRecord(id) {
    const history = this.getUploadHistory();
    const filteredHistory = history.filter(r => r.id !== id);
    
    try {
      fs.writeFileSync(UPLOAD_HISTORY_FILE, JSON.stringify(filteredHistory, null, 2));
      return true;
    } catch (error) {
      console.error('Error deleting upload record:', error.message);
      return false;
    }
  }

  static clearUploadHistory() {
    try {
      fs.writeFileSync(UPLOAD_HISTORY_FILE, JSON.stringify([], null, 2));
      return true;
    } catch (error) {
      console.error('Error clearing upload history:', error.message);
      return false;
    }
  }

  // ==================== DASHBOARD STATS ====================
  
  static getDashboardStats() {
    const data = this.getCurrentData();
    return data.dashboardStats || this.getDefaultData().dashboardStats;
  }

  static updateDashboardStats(stats) {
    return this.updateSection('dashboardStats', stats);
  }

  static refreshDashboardStats() {
    const data = this.getCurrentData();
    const machines = data.machineStatus || [];
    const downtime = data.downtime || [];
    const capacity = data.capacityUtilization || [];
    const attendance = data.attendance || {};
    
    const totalMachines = machines.length;
    const runningMachines = machines.filter(m => m.status?.toLowerCase().includes('running')).length;
    const breakdownMachines = machines.filter(m => m.status?.toLowerCase().includes('breakdown')).length;
    const idleMachines = machines.filter(m => m.status?.toLowerCase().includes('idle')).length;
    const maintenanceMachines = machines.filter(m => m.status?.toLowerCase().includes('maintenance')).length;
    
    const plant1Machines = machines.filter(m => m.plant === 'P1').length;
    const plant2Machines = machines.filter(m => m.plant === 'P2').length;
    const plant1Running = machines.filter(m => m.plant === 'P1' && m.status?.toLowerCase().includes('running')).length;
    const plant2Running = machines.filter(m => m.plant === 'P2' && m.status?.toLowerCase().includes('running')).length;
    
    const totalOutput = capacity.reduce((sum, c) => sum + (c.totalVolume || 0), 0);
    const avgUtilization = capacity.length > 0 
      ? capacity.reduce((sum, c) => {
          const avg = ((c.octUtil || 0) + (c.novUtil || 0) + (c.decUtil || 0)) / 3;
          return sum + avg;
        }, 0) / capacity.length * 100
      : 0;
    
    const totalDowntimeHours = downtime.reduce((sum, d) => {
      const hours = parseFloat(d.duration) || 0;
      return sum + hours;
    }, 0);
    
    let totalActual = 0, totalPlanned = 0;
    if (attendance.shiftA) {
      Object.values(attendance.shiftA).forEach(d => {
        totalActual += d.actual || 0;
        totalPlanned += d.plan || 0;
      });
    }
    if (attendance.shiftB) {
      Object.values(attendance.shiftB).forEach(d => {
        totalActual += d.actual || 0;
        totalPlanned += d.plan || 0;
      });
    }
    
    const updatedStats = {
      machines: {
        total: totalMachines,
        running: runningMachines,
        idle: idleMachines,
        breakdown: breakdownMachines,
        maintenance: maintenanceMachines,
        availability: totalMachines > 0 ? (runningMachines / totalMachines * 100).toFixed(1) : 0
      },
      plants: {
        plant1: {
          total: plant1Machines,
          running: plant1Running,
          utilization: plant1Machines > 0 ? (plant1Running / plant1Machines * 100).toFixed(1) : 0
        },
        plant2: {
          total: plant2Machines,
          running: plant2Running,
          utilization: plant2Machines > 0 ? (plant2Running / plant2Machines * 100).toFixed(1) : 0
        }
      },
      production: {
        totalOutput: totalOutput,
        avgUtilization: avgUtilization.toFixed(1),
        hourlyTotal: data.hourlyProduction?.reduce((sum, p) => sum + (p.total || 0), 0) || 0,
        capacityCount: capacity.length
      },
      downtime: {
        total: totalDowntimeHours,
        events: downtime.length
      },
      attendance: {
        totalPlanned,
        totalActual,
        rate: totalPlanned > 0 ? (totalActual / totalPlanned * 100).toFixed(1) : 0
      },
      troubleReports: {
        total: data.troubleReports?.length || 0,
        critical: data.troubleReports?.filter(r => r.status === 'Not running' || r.status === 'Open').length || 0
      }
    };
    
    return this.updateDashboardStats(updatedStats);
  }

  // ==================== UTILITY OPERATIONS ====================
  
  static clearAllData() {
    const defaultData = this.getDefaultData();
    return this.saveCurrentData(defaultData);
  }

  static getLastUpdate() {
    const data = this.getCurrentData();
    return data.lastUpdate;
  }

  static getUploadStats() {
    const history = this.getUploadHistory();
    const data = this.getCurrentData();
    
    return {
      totalUploads: history.length,
      lastUpload: data.lastUpload,
      lastUpdate: data.lastUpdate,
      successfulUploads: history.filter(h => h.status === 'success').length,
      failedUploads: history.filter(h => h.status === 'failed').length
    };
  }
}

module.exports = ExcelData;