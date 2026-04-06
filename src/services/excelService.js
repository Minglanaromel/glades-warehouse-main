// services/excelService.js
import * as XLSX from 'xlsx';
import api from './api';

class ExcelService {
  // Upload Excel file
  async uploadExcelFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    
    // Check if token exists
    const token = localStorage.getItem('token');
    console.log('📤 Excel Upload - Token exists:', !!token);
    
    if (!token) {
      console.error('❌ No token found! User needs to login again.');
      throw new Error('No authentication token found. Please login again.');
    }
    
    try {
      console.log('📤 Uploading Excel file:', file.name);
      
      const response = await api.post('/excel/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`, // Explicitly add token
        },
      });
      
      console.log('✅ Excel upload successful:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error uploading Excel:', error);
      
      // Check if it's an authentication error
      if (error.response?.status === 401) {
        console.error('🔒 Authentication failed - Token may be expired');
        // Clear invalid token
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        throw new Error('Session expired. Please login again.');
      }
      
      throw error;
    }
  }

  // Get latest parsed Excel data from backend
  async getLatestExcelData() {
    try {
      const token = localStorage.getItem('token');
      console.log('📥 Fetching latest Excel data - Token exists:', !!token);
      
      const response = await api.get('/excel/latest', {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      
      console.log('✅ Latest Excel data received');
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching latest Excel data:', error);
      
      if (error.response?.status === 401) {
        console.error('🔒 Authentication failed while fetching data');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        throw new Error('Session expired. Please login again.');
      }
      
      throw error;
    }
  }

  // Refresh data from backend
  async refreshData() {
    try {
      const token = localStorage.getItem('token');
      console.log('🔄 Refreshing data - Token exists:', !!token);
      
      const response = await api.post('/excel/refresh', {}, {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      
      console.log('✅ Data refreshed successfully');
      return response.data;
    } catch (error) {
      console.error('❌ Error refreshing data:', error);
      
      if (error.response?.status === 401) {
        console.error('🔒 Authentication failed while refreshing');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        throw new Error('Session expired. Please login again.');
      }
      
      throw error;
    }
  }

  // Get Excel template
  async getExcelTemplate() {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/excel/template', {
        responseType: 'blob',
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      return response.data;
    } catch (error) {
      console.error('❌ Error getting template:', error);
      
      if (error.response?.status === 401) {
        throw new Error('Session expired. Please login again.');
      }
      
      throw error;
    }
  }

  // Get upload history
  async getUploadHistory(page = 1, limit = 20) {
    try {
      const token = localStorage.getItem('token');
      const response = await api.get('/excel/history', {
        params: { page, limit },
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching upload history:', error);
      
      if (error.response?.status === 401) {
        throw new Error('Session expired. Please login again.');
      }
      
      throw error;
    }
  }

  // Delete upload record
  async deleteUploadRecord(id) {
    try {
      const token = localStorage.getItem('token');
      const response = await api.delete(`/excel/upload/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });
      return response.data;
    } catch (error) {
      console.error('❌ Error deleting upload record:', error);
      
      if (error.response?.status === 401) {
        throw new Error('Session expired. Please login again.');
      }
      
      throw error;
    }
  }

  // Get Capacity Utilization data (from backend)
  async getCapacityUtilization() {
    try {
      const data = await this.getLatestExcelData();
      return { success: true, data: data.data?.capacityUtilization || [] };
    } catch (error) {
      console.error('❌ Error fetching capacity data:', error);
      throw error;
    }
  }

  // Get Machine Status (from backend)
  async getMachineStatus() {
    try {
      const response = await this.getLatestExcelData();
      const machineStatus = response.data?.machineStatus || [];
      console.log(`📊 Machine Status from backend: ${machineStatus.length} machines`);
      return { success: true, data: machineStatus };
    } catch (error) {
      console.error('❌ Error fetching machine status:', error);
      throw error;
    }
  }

  // Get Downtime Monitoring (from backend)
  async getDowntimeMonitoring() {
    try {
      const response = await this.getLatestExcelData();
      return { success: true, data: response.data?.downtime || [] };
    } catch (error) {
      console.error('❌ Error fetching downtime:', error);
      throw error;
    }
  }

  // Get Employee Attendance (from backend)
  async getAttendance() {
    try {
      const response = await this.getLatestExcelData();
      return { success: true, data: response.data?.attendance || { shiftA: {}, shiftB: {} } };
    } catch (error) {
      console.error('❌ Error fetching attendance:', error);
      throw error;
    }
  }

  // Get Dashboard Stats (from backend)
  async getDashboardStats() {
    try {
      const response = await this.getLatestExcelData();
      return { success: true, data: response.data?.dashboardStats || {} };
    } catch (error) {
      console.error('❌ Error fetching dashboard stats:', error);
      throw error;
    }
  }

  // Get Hourly Production Data (from backend)
  async getHourlyProduction(plant = 'PLANT 1', machine = 'KMD1') {
    try {
      const response = await this.getLatestExcelData();
      const hourlyProduction = response.data?.hourlyProduction || [];
      
      // Filter by machine if specified
      const filtered = machine ? hourlyProduction.filter(p => p.machine === machine) : hourlyProduction;
      
      return { success: true, data: filtered };
    } catch (error) {
      console.error('❌ Error fetching hourly production:', error);
      throw error;
    }
  }

  // Get Trouble Reports (from backend)
  async getTroubleReports() {
    try {
      const response = await this.getLatestExcelData();
      return { success: true, data: response.data?.troubleReports || [] };
    } catch (error) {
      console.error('❌ Error fetching trouble reports:', error);
      throw error;
    }
  }

  // Get OTIF Data (from backend)
  async getOTIF() {
    try {
      const response = await this.getLatestExcelData();
      return { success: true, data: response.data?.otif || {} };
    } catch (error) {
      console.error('❌ Error fetching OTIF:', error);
      throw error;
    }
  }

  // ========== LOCAL PARSING FUNCTIONS (for preview only) ==========
  // These are kept for client-side preview, but the main data comes from backend

  // Parse Excel file locally (for preview)
  parseExcelFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          
          const sheets = {};
          workbook.SheetNames.forEach(sheetName => {
            sheets[sheetName] = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
              header: 1,
              defval: ''
            });
          });
          
          resolve(sheets);
        } catch (error) {
          reject(error);
        }
      };
      
      reader.onerror = (error) => reject(error);
      reader.readAsArrayBuffer(file);
    });
  }

  // Extract specific data from Capacity Utilization sheet (local preview)
  parseCapacityUtilizationLocal(sheets) {
    const capacitySheet = sheets['Capacity Utilization'];
    if (!capacitySheet) return [];
    
    const machines = [];
    let currentPlant = '';
    
    for (let i = 0; i < capacitySheet.length; i++) {
      const row = capacitySheet[i];
      if (!row) continue;
      
      if (row[0] === 'PLANT 1' || row[0] === 'PLANT 2') {
        currentPlant = row[0];
      }
      
      // Check if this is a machine row
      if (row[1] && row[2] && row[1] !== 'Process' && row[1] !== 'THERMO' && row[1] !== 'PRINTING') {
        machines.push({
          plant: currentPlant,
          process: row[1],
          machine: row[2],
          fgCode: row[3],
          productDesc: row[4],
          dailyCap: row[5],
          octVolume: row[8],
          novVolume: row[9],
          decVolume: row[10],
          totalVolume: row[11],
          machineUtil: {
            oct: row[15],
            nov: row[16],
            dec: row[17]
          }
        });
      }
    }
    
    return machines;
  }

  // Parse Machine Status locally (for preview)
  parseMachineStatusLocal(sheets) {
    const machineSheet = sheets['Machine Status'];
    if (!machineSheet) return [];
    
    const machines = [];
    const validStatuses = ['Running/Operating', 'Idle / Waiting', 'Under Maintenance', 'Breakdown', 'Shutdown / Offline'];
    
    for (let i = 0; i < machineSheet.length; i++) {
      const row = machineSheet[i];
      if (!row || !Array.isArray(row)) continue;
      
      const plant = row[0] ? row[0].toString().trim() : '';
      const process = row[1] ? row[1].toString().trim() : '';
      const machine = row[2] ? row[2].toString().trim() : '';
      const status = row[3] ? row[3].toString().trim() : '';
      
      // Skip if not a machine row
      if (!machine || machine === '' || machine === 'Machine' || machine === 'GUIDE:') {
        continue;
      }
      
      machines.push({
        plant: plant || 'P1',
        process: process || 'Unknown',
        machine: machine,
        status: status || 'Idle / Waiting',
        operator: row[4] ? row[4].toString().trim() : '',
        remarks: row[5] ? row[5].toString().trim() : '',
        downtimeStart: row[6] || '',
        downtimeEnd: row[7] || '',
        duration: row[8] || '',
        sku: row[9] || ''
      });
    }
    
    return machines;
  }

  // Get summary statistics from machine status
  getMachineStats(machineStatus) {
    const total = machineStatus.length;
    const running = machineStatus.filter(m => 
      m.status && (m.status.toLowerCase().includes('running') || m.status === 'Running/Operating')
    ).length;
    const idle = machineStatus.filter(m => 
      m.status && (m.status.toLowerCase().includes('idle') || m.status === 'Idle / Waiting')
    ).length;
    const breakdown = machineStatus.filter(m => 
      m.status && (m.status.toLowerCase().includes('breakdown') || m.status === 'Breakdown')
    ).length;
    const maintenance = machineStatus.filter(m => 
      m.status && (m.status.toLowerCase().includes('maintenance') || m.status === 'Under Maintenance')
    ).length;
    
    return { total, running, idle, breakdown, maintenance };
  }
}

export default new ExcelService();