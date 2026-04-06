// src/hooks/useExcelData.js
import { useState, useCallback, useEffect } from 'react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';

const useExcelData = () => {
  const [capacityData, setCapacityData] = useState([]);
  const [machineStatus, setMachineStatus] = useState([]);
  const [downtimeData, setDowntimeData] = useState([]);
  const [attendanceData, setAttendanceData] = useState(null);
  const [productionData, setProductionData] = useState([]);
  const [troubleReports, setTroubleReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [error, setError] = useState(null);

  // Process Capacity Utilization from multiple possible sheet names
  const parseCapacityUtilization = (sheetData) => {
    if (!sheetData || sheetData.length === 0) return [];
    
    const capacities = [];
    let currentPlant = '';
    
    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      const rowArray = Object.values(row);
      
      // Detect plant
      if (rowArray[0] === 'PLANT 1') {
        currentPlant = 'PLANT 1';
        continue;
      }
      if (rowArray[0] === 'PLANT 2') {
        currentPlant = 'PLANT 2';
        continue;
      }
      
      // Check if this is a machine row
      if (row.Machine || rowArray[1] === 'THERMO' || rowArray[1] === 'PRINTING' || 
          rowArray[1] === 'INJECTION' || rowArray[1] === 'LABELING') {
        
        // Skip header rows
        if (rowArray[1] === 'Process' || rowArray[1] === 'THERMO' || 
            rowArray[1] === 'PRINTING' || rowArray[1] === 'INJECTION') {
          continue;
        }
        
        // Get machine name - try different possible column names
        const machine = row.Machine || rowArray[1] || rowArray[2] || '';
        if (!machine || machine === 'Process' || machine === 'Machine') continue;
        
        capacities.push({
          plant: currentPlant,
          process: row.Process || rowArray[1] || '',
          machine: machine,
          productDesc: row['Product Desc'] || rowArray[3] || '',
          dailyCap: parseFloat(row['Daily Cap. pcs'] || rowArray[5] || 0),
          octUtil: parseFloat(row.Oct || rowArray[14] || 0),
          novUtil: parseFloat(row.Nov || rowArray[15] || 0),
          decUtil: parseFloat(row.Dec || rowArray[16] || 0),
          totalVolume: parseFloat(row.Total || rowArray[10] || 0)
        });
      }
    }
    
    return capacities;
  };

  // Process Machine Status
  const parseMachineStatus = (sheetData) => {
    if (!sheetData || sheetData.length === 0) return [];
    
    const machines = [];
    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      const rowArray = Object.values(row);
      
      // Check if this is a machine row
      if ((row.Plant === 'P1' || row.Plant === 'P2') && row.Machine) {
        machines.push({
          plant: row.Plant || 'P1',
          process: row.Process || '',
          machine: row.Machine || '',
          status: row.Status || 'Unknown',
          operator: row.Operator || '',
          remarks: row.Remarks || '',
          downtimeStart: row['Downtime (start time)'] || '',
          downtimeEnd: row['Downtime (end time'] || '',
          duration: row.Duration || '',
          sku: row.SKU || ''
        });
      }
      // Also try to parse from array format
      else if (rowArray[0] === 'P1' || rowArray[0] === 'P2') {
        machines.push({
          plant: rowArray[0] || 'P1',
          process: rowArray[1] || '',
          machine: rowArray[2] || '',
          status: rowArray[3] || 'Unknown',
          operator: rowArray[4] || '',
          remarks: rowArray[5] || '',
          downtimeStart: rowArray[6] || '',
          downtimeEnd: rowArray[7] || '',
          duration: rowArray[8] || '',
          sku: rowArray[9] || ''
        });
      }
    }
    
    return machines;
  };

  // Process Downtime Monitoring
  const parseDowntime = (sheetData) => {
    if (!sheetData || sheetData.length === 0) return [];
    
    const downtimes = [];
    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      const rowArray = Object.values(row);
      
      if (row['Machine Name'] || row.Machine || rowArray[2]) {
        downtimes.push({
          plant: row.Plant || rowArray[0] || 'P1',
          process: row['Process/Area'] || rowArray[1] || '',
          machine: row['Machine Name'] || row.Machine || rowArray[2] || '',
          date: row.Date || rowArray[3] || '',
          startTime: row['Start Downtime'] || rowArray[4] || '',
          endTime: row['End Downtime'] || rowArray[5] || '',
          duration: row.Duration || rowArray[6] || '0 mins',
          operator: row.Operator || rowArray[7] || '',
          reason: row['Downtime Reason'] || rowArray[8] || ''
        });
      }
    }
    
    return downtimes;
  };

  // Process Attendance (P1&2 Attendance sheet)
  const parseAttendance = (sheetData) => {
    if (!sheetData || sheetData.length === 0) return null;
    
    const attendance = {
      shiftA: {
        extrusion: { actual: 0, plan: 0 },
        thermo: { actual: 0, plan: 0 },
        printing: { actual: 0, plan: 0 },
        thermoIcm: { actual: 0, plan: 0 },
        injection: { actual: 0, plan: 0 },
        labeling: { actual: 0, plan: 0 },
        recycling: { actual: 0, plan: 0 }
      },
      shiftB: {
        extrusion: { actual: 0, plan: 0 },
        thermo: { actual: 0, plan: 0 },
        printing: { actual: 0, plan: 0 },
        thermoIcm: { actual: 0, plan: 0 },
        injection: { actual: 0, plan: 0 },
        labeling: { actual: 0, plan: 0 },
        recycling: { actual: 0, plan: 0 }
      },
      summary: {
        totalActual: 0,
        totalPlanned: 0,
        attendanceRate: 0
      }
    };
    
    const deptKeys = ['extrusion', 'thermo', 'printing', 'thermoIcm', 'injection', 'labeling', 'recycling'];
    const deptIndices = [4, 8, 12, 16, 20, 24, 28]; // Approximate column indices
    
    // Parse Shift A (around row 5-9 in your Excel)
    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      const rowArray = Object.values(row);
      const deptName = (row.Department || rowArray[0] || '').toString().toUpperCase();
      
      if (deptName === 'EXTRUSION') {
        attendance.shiftA.extrusion = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
      } else if (deptName === 'THERMO') {
        attendance.shiftA.thermo = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
      } else if (deptName === 'PRINTING') {
        attendance.shiftA.printing = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
      } else if (deptName === 'THERMO ICM') {
        attendance.shiftA.thermoIcm = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
      } else if (deptName === 'INJECTION') {
        attendance.shiftA.injection = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
      } else if (deptName === 'LABELING') {
        attendance.shiftA.labeling = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
      } else if (deptName === 'RECYCLING') {
        attendance.shiftA.recycling = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
      }
    }
    
    // Parse Shift B
    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      const rowArray = Object.values(row);
      const deptName = (row.Department || rowArray[0] || '').toString().toUpperCase();
      
      // Shift B typically starts around row 20
      if (i >= 20) {
        if (deptName === 'EXTRUSION') {
          attendance.shiftB.extrusion = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
        } else if (deptName === 'THERMO') {
          attendance.shiftB.thermo = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
        } else if (deptName === 'PRINTING') {
          attendance.shiftB.printing = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
        } else if (deptName === 'THERMO ICM') {
          attendance.shiftB.thermoIcm = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
        } else if (deptName === 'INJECTION') {
          attendance.shiftB.injection = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
        } else if (deptName === 'LABELING') {
          attendance.shiftB.labeling = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
        } else if (deptName === 'RECYCLING') {
          attendance.shiftB.recycling = { actual: row.Actual || rowArray[2] || 0, plan: row.Plan || rowArray[3] || 0 };
        }
      }
    }
    
    // Calculate summary
    let totalActual = 0, totalPlanned = 0;
    Object.values(attendance.shiftA).forEach(d => { totalActual += d.actual || 0; totalPlanned += d.plan || 0; });
    Object.values(attendance.shiftB).forEach(d => { totalActual += d.actual || 0; totalPlanned += d.plan || 0; });
    
    attendance.summary = {
      totalActual,
      totalPlanned,
      attendanceRate: totalPlanned > 0 ? (totalActual / totalPlanned * 100).toFixed(1) : 0
    };
    
    return attendance;
  };

  // Process Hourly Production (Sheet1)
  const parseHourlyProduction = (sheetData) => {
    if (!sheetData || sheetData.length === 0) return [];
    
    const production = [];
    const machineNames = ['KMD1', 'KMD2', 'KMD3', 'KMD4', '70K1', '70K2', '70K3', '70K5', 
                          'R8', 'R14', 'R16', 'R22', 'ICM1', 'ICM3', 'ICM4', 'ICM5', 'ICM6', 'ICM7', 'ICM8'];
    
    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      const machineName = row.MACHINE || row[0] || '';
      
      if (machineNames.includes(machineName)) {
        // Get total from the row
        const total = row['Running Total'] || row['Total AB'] || row[27] || 0;
        const shiftA = row['Total A Shift'] || row[28] || 0;
        const shiftB = row['Total B Shift'] || row[29] || 0;
        
        if (total > 0 || shiftA > 0 || shiftB > 0) {
          production.push({
            machine: machineName,
            itemDesc: row['Item Desc.'] || row[1] || '',
            total: parseFloat(total),
            shiftA: parseFloat(shiftA),
            shiftB: parseFloat(shiftB),
            type: row[2] || 'Actual'
          });
        }
      }
    }
    
    return production;
  };

  // Process Trouble Reports
  const parseTroubleReports = (sheetData) => {
    if (!sheetData || sheetData.length === 0) return [];
    
    const reports = [];
    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      if (row.Machine && row.Plant) {
        reports.push({
          plant: row.Plant || '',
          machine: row.Machine || '',
          sku: row['SKU Affected'] || '',
          dateStarted: row['Date Started'] || '',
          issue: row.Issue || '',
          actions: row.Actions || '',
          status: row.Status || '',
          target: row['Target to up'] || '',
          remarks: row.Remarks || ''
        });
      }
    }
    
    return reports;
  };

  // Process Excel file
  const processExcelFile = useCallback(async (file) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('📁 Processing Excel file:', file.name);
      
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { 
        sheetRows: 1000,
        cellDates: true,
        cellNF: false,
        cellText: false
      });
      
      console.log('📊 Sheets found:', workbook.SheetNames);
      
      // Process each sheet
      let allCapacity = [];
      let allMachineStatus = [];
      let allDowntime = [];
      let allAttendance = null;
      let allProduction = [];
      let allTrouble = [];
      
      workbook.SheetNames.forEach(sheetName => {
        console.log(`📄 Processing sheet: ${sheetName}`);
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
          defval: '',
          blankrows: false,
          raw: true
        });
        
        if (jsonData.length === 0) return;
        
        // Check sheet type by name
        if (sheetName.includes('Capacity') || sheetName === 'Capacity Utilization') {
          const capacity = parseCapacityUtilization(jsonData);
          if (capacity.length > 0) {
            allCapacity = [...allCapacity, ...capacity];
            console.log(`✅ Found ${capacity.length} capacity records in ${sheetName}`);
          }
        }
        
        if (sheetName.includes('Machine') || sheetName === 'Machine Status') {
          const machines = parseMachineStatus(jsonData);
          if (machines.length > 0) {
            allMachineStatus = [...allMachineStatus, ...machines];
            console.log(`✅ Found ${machines.length} machine records in ${sheetName}`);
          }
        }
        
        if (sheetName.includes('Downtime') || sheetName === 'Downtime Monitoring') {
          const downtime = parseDowntime(jsonData);
          if (downtime.length > 0) {
            allDowntime = [...allDowntime, ...downtime];
            console.log(`✅ Found ${downtime.length} downtime records in ${sheetName}`);
          }
        }
        
        if (sheetName.includes('Attendance') || sheetName === 'P1&2 Attendance') {
          const attendance = parseAttendance(jsonData);
          if (attendance) {
            allAttendance = attendance;
            console.log(`✅ Found attendance data in ${sheetName}`);
          }
        }
        
        if (sheetName === 'Sheet1') {
          const production = parseHourlyProduction(jsonData);
          if (production.length > 0) {
            allProduction = [...allProduction, ...production];
            console.log(`✅ Found ${production.length} production records in ${sheetName}`);
          }
        }
        
        if (sheetName.includes('Trouble') || sheetName === 'Prodn Trouble Report') {
          const trouble = parseTroubleReports(jsonData);
          if (trouble.length > 0) {
            allTrouble = [...allTrouble, ...trouble];
            console.log(`✅ Found ${trouble.length} trouble reports in ${sheetName}`);
          }
        }
      });
      
      // Update state with all parsed data
      if (allCapacity.length > 0) {
        setCapacityData(allCapacity);
        localStorage.setItem('capacityData', JSON.stringify(allCapacity));
        console.log('💾 Saved capacity data:', allCapacity.length, 'records');
      }
      
      if (allMachineStatus.length > 0) {
        setMachineStatus(allMachineStatus);
        localStorage.setItem('machineStatus', JSON.stringify(allMachineStatus));
        console.log('💾 Saved machine status:', allMachineStatus.length, 'records');
      }
      
      if (allDowntime.length > 0) {
        setDowntimeData(allDowntime);
        localStorage.setItem('downtimeData', JSON.stringify(allDowntime));
        console.log('💾 Saved downtime data:', allDowntime.length, 'records');
      }
      
      if (allAttendance) {
        setAttendanceData(allAttendance);
        localStorage.setItem('attendanceData', JSON.stringify(allAttendance));
        console.log('💾 Saved attendance data');
      }
      
      if (allProduction.length > 0) {
        setProductionData(allProduction);
        localStorage.setItem('productionData', JSON.stringify(allProduction));
        console.log('💾 Saved production data:', allProduction.length, 'records');
      }
      
      if (allTrouble.length > 0) {
        setTroubleReports(allTrouble);
        localStorage.setItem('troubleReports', JSON.stringify(allTrouble));
        console.log('💾 Saved trouble reports:', allTrouble.length, 'records');
      }
      
      setLastUpdate(new Date());
      
      // Dispatch event to notify all components
      const eventData = {
        capacity: allCapacity,
        machineStatus: allMachineStatus,
        downtime: allDowntime,
        attendance: allAttendance,
        trouble: allTrouble,
        production: allProduction,
        timestamp: new Date()
      };
      
      window.dispatchEvent(new CustomEvent('excelDataUpdated', { detail: eventData }));
      
      toast.success(`Excel loaded: ${allMachineStatus.length} machines, ${allCapacity.length} capacity records`);
      console.log('✅ Excel processing complete!');
      
      return { success: true, data: eventData };
    } catch (err) {
      console.error('Error processing Excel file:', err);
      setError(err.message);
      toast.error('Failed to load Excel file: ' + err.message);
      return { success: false, message: err.message };
    } finally {
      setLoading(false);
    }
  }, []);

  // Load cached data on mount
  useEffect(() => {
    const loadCachedData = () => {
      const cachedCapacity = localStorage.getItem('capacityData');
      const cachedMachineStatus = localStorage.getItem('machineStatus');
      const cachedDowntime = localStorage.getItem('downtimeData');
      const cachedAttendance = localStorage.getItem('attendanceData');
      const cachedTrouble = localStorage.getItem('troubleReports');
      const cachedProduction = localStorage.getItem('productionData');
      
      if (cachedCapacity) setCapacityData(JSON.parse(cachedCapacity));
      if (cachedMachineStatus) setMachineStatus(JSON.parse(cachedMachineStatus));
      if (cachedDowntime) setDowntimeData(JSON.parse(cachedDowntime));
      if (cachedAttendance) setAttendanceData(JSON.parse(cachedAttendance));
      if (cachedTrouble) setTroubleReports(JSON.parse(cachedTrouble));
      if (cachedProduction) setProductionData(JSON.parse(cachedProduction));
      
      console.log('📦 Loaded cached data');
    };
    
    loadCachedData();
  }, []);

  const uploadExcel = useCallback(async (file) => {
    return await processExcelFile(file);
  }, [processExcelFile]);

  const refreshData = useCallback(() => {
    // Reload all data from localStorage
    const cachedCapacity = localStorage.getItem('capacityData');
    const cachedMachineStatus = localStorage.getItem('machineStatus');
    const cachedDowntime = localStorage.getItem('downtimeData');
    const cachedAttendance = localStorage.getItem('attendanceData');
    const cachedTrouble = localStorage.getItem('troubleReports');
    const cachedProduction = localStorage.getItem('productionData');
    
    if (cachedCapacity) setCapacityData(JSON.parse(cachedCapacity));
    if (cachedMachineStatus) setMachineStatus(JSON.parse(cachedMachineStatus));
    if (cachedDowntime) setDowntimeData(JSON.parse(cachedDowntime));
    if (cachedAttendance) setAttendanceData(JSON.parse(cachedAttendance));
    if (cachedTrouble) setTroubleReports(JSON.parse(cachedTrouble));
    if (cachedProduction) setProductionData(JSON.parse(cachedProduction));
    
    setLastUpdate(new Date());
    toast.success('Data refreshed from cache');
    return { success: true };
  }, []);

  return {
    capacityData,
    machineStatus,
    downtimeData,
    attendanceData,
    productionData,
    troubleReports,
    loading,
    lastUpdate,
    error,
    uploadExcel,
    refreshData
  };
};

export default useExcelData;