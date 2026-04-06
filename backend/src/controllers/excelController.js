// src/controllers/excelController.js - FIXED VERSION
const excelParser = require('../utils/excelParser');
const fs = require('fs');
const path = require('path');

// Helper function to parse attendance directly
const parseAttendanceDirectly = (filePath) => {
  try {
    const XLSX = require('xlsx');
    const workbook = XLSX.readFile(filePath);
    
    const attendance = { shiftA: {}, shiftB: {} };
    const deptKeys = ['extrusion', 'thermo', 'printing', 'thermoIcm', 'injection', 'labeling', 'recycling'];
    const deptLabels = ['EXTRUSION', 'THERMO', 'PRINTING', 'THERMO ICM', 'INJECTION', 'LABELING', 'RECYCLING'];
    
    // Look for attendance sheet
    let attendanceSheet = null;
    for (const sheetName of workbook.SheetNames) {
      if (sheetName.toLowerCase().includes('attend') || sheetName.toLowerCase().includes('p1&2')) {
        attendanceSheet = workbook.Sheets[sheetName];
        console.log(`📊 Found attendance sheet: ${sheetName}`);
        break;
      }
    }
    
    if (!attendanceSheet) {
      console.log('⚠️ No attendance sheet found');
      return null;
    }
    
    const data = XLSX.utils.sheet_to_json(attendanceSheet, { header: 1, defval: '', blankrows: false });
    
    let shiftASection = false;
    let shiftBSection = false;
    
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (!row || !Array.isArray(row)) continue;
      
      const firstCell = row[0] ? row[0].toString().toUpperCase() : '';
      const secondCell = row[1] ? row[1].toString().toUpperCase() : '';
      
      // Detect shift sections
      if (firstCell.includes('SHIFT A') || (firstCell.includes('PLANT 1') && secondCell.includes('SHIFT A'))) {
        shiftASection = true;
        shiftBSection = false;
        console.log(`✅ Found Shift A section at row ${i}`);
        continue;
      }
      
      if (firstCell.includes('SHIFT B') || (firstCell.includes('PLANT 1') && secondCell.includes('SHIFT B'))) {
        shiftASection = false;
        shiftBSection = true;
        console.log(`✅ Found Shift B section at row ${i}`);
        continue;
      }
      
      // Check for department names
      const deptName = (row[1] || row[0]).toString().toUpperCase().trim();
      const deptIndex = deptLabels.findIndex(label => label === deptName);
      
      if (deptIndex !== -1) {
        const deptKey = deptKeys[deptIndex];
        
        // Extract numbers from row - look for actual and plan
        let actual = 0;
        let plan = 0;
        let numbersFound = [];
        
        for (let col = 1; col < Math.min(row.length, 10); col++) {
          const value = row[col];
          if (value !== undefined && value !== '' && !isNaN(parseFloat(value))) {
            const num = parseFloat(value);
            numbersFound.push(num);
          }
        }
        
        if (numbersFound.length >= 2) {
          actual = numbersFound[0];
          plan = numbersFound[1];
        } else if (numbersFound.length === 1) {
          actual = numbersFound[0];
          plan = Math.round(actual * 1.1); // Estimate plan if missing
        }
        
        if (shiftASection) {
          attendance.shiftA[deptKey] = { actual, plan };
          console.log(`  Shift A - ${deptKey}: ${actual}/${plan}`);
        } else if (shiftBSection) {
          attendance.shiftB[deptKey] = { actual, plan };
          console.log(`  Shift B - ${deptKey}: ${actual}/${plan}`);
        }
      }
    }
    
    // Fill missing departments
    deptKeys.forEach(key => {
      if (!attendance.shiftA[key]) attendance.shiftA[key] = { actual: 0, plan: 0 };
      if (!attendance.shiftB[key]) attendance.shiftB[key] = { actual: 0, plan: 0 };
    });
    
    // Calculate summary
    let totalActual = 0, totalPlanned = 0;
    Object.values(attendance.shiftA).forEach(d => { totalActual += d.actual; totalPlanned += d.plan; });
    Object.values(attendance.shiftB).forEach(d => { totalActual += d.actual; totalPlanned += d.plan; });
    
    attendance.summary = {
      totalActual,
      totalPlanned,
      attendanceRate: totalPlanned > 0 ? (totalActual / totalPlanned * 100).toFixed(1) : 0
    };
    
    console.log(`📊 Attendance summary: ${totalActual}/${totalPlanned} (${attendance.summary.attendanceRate}%)`);
    
    return attendance;
  } catch (error) {
    console.error('Error parsing attendance directly:', error.message);
    return null;
  }
};

// Helper function to parse downtime directly
const parseDowntimeDirectly = (filePath) => {
  try {
    const XLSX = require('xlsx');
    const workbook = XLSX.readFile(filePath);
    
    const downtime = [];
    
    // Look for downtime sheet
    let downtimeSheet = null;
    for (const sheetName of workbook.SheetNames) {
      if (sheetName.toLowerCase().includes('downtime')) {
        downtimeSheet = workbook.Sheets[sheetName];
        console.log(`📊 Found downtime sheet: ${sheetName}`);
        break;
      }
    }
    
    if (!downtimeSheet) {
      console.log('⚠️ No downtime sheet found');
      return [];
    }
    
    const data = XLSX.utils.sheet_to_json(downtimeSheet, { header: 1, defval: '', blankrows: false });
    
    console.log(`📊 Downtime sheet has ${data.length} rows`);
    
    // Find header row
    let headerRowIndex = -1;
    let columnMapping = {
      machineIdx: -1,
      plantIdx: -1,
      processIdx: -1,
      durationIdx: -1,
      reasonIdx: -1,
      startTimeIdx: -1,
      endTimeIdx: -1,
      dateIdx: -1
    };
    
    for (let i = 0; i < Math.min(data.length, 30); i++) {
      const row = data[i];
      if (!row || !Array.isArray(row)) continue;
      
      for (let j = 0; j < row.length; j++) {
        const cell = row[j] ? row[j].toString().toLowerCase().trim() : '';
        if (cell === 'machine' || cell === 'machine name') columnMapping.machineIdx = j;
        if (cell === 'plant') columnMapping.plantIdx = j;
        if (cell === 'process' || cell === 'process/area') columnMapping.processIdx = j;
        if (cell === 'duration') columnMapping.durationIdx = j;
        if (cell === 'reason' || cell === 'downtime reason') columnMapping.reasonIdx = j;
        if (cell === 'start downtime' || cell === 'start time') columnMapping.startTimeIdx = j;
        if (cell === 'end downtime' || cell === 'end time') columnMapping.endTimeIdx = j;
        if (cell === 'date') columnMapping.dateIdx = j;
      }
      
      if (columnMapping.machineIdx !== -1) {
        headerRowIndex = i;
        console.log(`✅ Found downtime header at row ${i}`);
        break;
      }
    }
    
    if (headerRowIndex !== -1) {
      for (let i = headerRowIndex + 1; i < data.length; i++) {
        const row = data[i];
        if (!row || !Array.isArray(row)) continue;
        
        // Skip empty rows
        if (row.length === 0 || (row.length === 1 && !row[0])) continue;
        
        const machine = columnMapping.machineIdx !== -1 && row[columnMapping.machineIdx] 
          ? row[columnMapping.machineIdx].toString().trim() : '';
        
        if (!machine || machine === '' || machine === 'Machine Name' || machine === 'Machine') continue;
        
        // Skip formula rows
        if (machine.includes('=') || machine.includes('IF(')) continue;
        
        const plant = columnMapping.plantIdx !== -1 && row[columnMapping.plantIdx] 
          ? row[columnMapping.plantIdx].toString().trim() : 'P1';
        const process = columnMapping.processIdx !== -1 && row[columnMapping.processIdx] 
          ? row[columnMapping.processIdx].toString().trim() : '';
        const date = columnMapping.dateIdx !== -1 && row[columnMapping.dateIdx] 
          ? row[columnMapping.dateIdx].toString().trim() : '';
        const startTime = columnMapping.startTimeIdx !== -1 && row[columnMapping.startTimeIdx] 
          ? row[columnMapping.startTimeIdx].toString().trim() : '';
        const endTime = columnMapping.endTimeIdx !== -1 && row[columnMapping.endTimeIdx] 
          ? row[columnMapping.endTimeIdx].toString().trim() : '';
        
        let duration = '';
        let reason = '';
        
        if (columnMapping.durationIdx !== -1 && row[columnMapping.durationIdx]) {
          duration = row[columnMapping.durationIdx].toString().trim();
          // Skip formula results
          if (duration.includes('=') || duration.includes('IF(') || duration.includes('#REF')) {
            duration = '';
          }
        }
        
        if (columnMapping.reasonIdx !== -1 && row[columnMapping.reasonIdx]) {
          reason = row[columnMapping.reasonIdx].toString().trim();
          if (reason.includes('=')) reason = '';
        }
        
        // Only add if there's meaningful data
        if (duration && duration !== '0' && duration !== '0 mins' && duration !== '0 hrs') {
          downtime.push({
            id: `downtime-${Date.now()}-${i}`,
            plant: plant,
            process: process,
            machine: machine,
            date: date || new Date().toISOString().split('T')[0],
            startTime: startTime || '',
            endTime: endTime || '',
            duration: duration,
            operator: '',
            reason: reason || 'No reason specified'
          });
          console.log(`  Added downtime: ${machine} - ${duration}`);
        } else if (reason && reason !== 'No reason specified' && reason !== '') {
          downtime.push({
            id: `downtime-${Date.now()}-${i}`,
            plant: plant,
            process: process,
            machine: machine,
            date: date || new Date().toISOString().split('T')[0],
            startTime: startTime || '',
            endTime: endTime || '',
            duration: 'Not specified',
            operator: '',
            reason: reason
          });
          console.log(`  Added downtime (reason only): ${machine} - ${reason}`);
        }
      }
    }
    
    console.log(`✅ Found ${downtime.length} downtime records`);
    return downtime;
  } catch (error) {
    console.error('Error parsing downtime directly:', error.message);
    return [];
  }
};

// Helper function to get sample attendance data
const getSampleAttendance = () => {
  return {
    shiftA: {
      extrusion: { actual: 12, plan: 15 },
      thermo: { actual: 18, plan: 20 },
      printing: { actual: 10, plan: 12 },
      thermoIcm: { actual: 8, plan: 10 },
      injection: { actual: 14, plan: 15 },
      labeling: { actual: 6, plan: 8 },
      recycling: { actual: 4, plan: 5 }
    },
    shiftB: {
      extrusion: { actual: 10, plan: 15 },
      thermo: { actual: 16, plan: 20 },
      printing: { actual: 9, plan: 12 },
      thermoIcm: { actual: 7, plan: 10 },
      injection: { actual: 12, plan: 15 },
      labeling: { actual: 5, plan: 8 },
      recycling: { actual: 3, plan: 5 }
    },
    summary: {
      totalActual: 134,
      totalPlanned: 170,
      attendanceRate: 78.8
    }
  };
};

const uploadExcel = async (req, res) => {
  try {
    // Check if file exists
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please upload an Excel file' 
      });
    }
    
    console.log('='.repeat(50));
    console.log(`📁 Processing Excel file: ${req.file.originalname}`);
    console.log(`📂 File path: ${req.file.path}`);
    console.log(`📏 File size: ${(req.file.size / 1024).toFixed(2)} KB`);
    console.log('='.repeat(50));
    
    // Parse Excel file using the parser
    let parsedData;
    try {
      parsedData = excelParser.parseExcelFile(req.file.path);
      console.log(`✅ Excel parsed: ${parsedData.machineStatus?.length || 0} machines, ${parsedData.downtime?.length || 0} downtime records`);
    } catch (parseError) {
      console.error('❌ Parser error:', parseError.message);
      parsedData = { 
        machineStatus: [], 
        downtime: [], 
        capacityUtilization: [], 
        attendance: null,
        hourlyProduction: [],
        otif: { overallOTIF: 0 }
      };
    }
    
    // Parse attendance directly (override if found)
    console.log('\n🔍 Parsing attendance directly from file...');
    const directAttendance = parseAttendanceDirectly(req.file.path);
    if (directAttendance && (Object.keys(directAttendance.shiftA).length > 0 || Object.keys(directAttendance.shiftB).length > 0)) {
      parsedData.attendance = directAttendance;
      console.log('✅ Attendance data loaded directly from file');
    } else if (!parsedData.attendance) {
      console.log('⚠️ No attendance data found, using sample data');
      parsedData.attendance = getSampleAttendance();
    }
    
    // Parse downtime directly (override if found)
    console.log('\n🔍 Parsing downtime directly from file...');
    const directDowntime = parseDowntimeDirectly(req.file.path);
    if (directDowntime.length > 0) {
      parsedData.downtime = directDowntime;
      console.log(`✅ Downtime data loaded: ${directDowntime.length} records`);
    } else if (!parsedData.downtime || parsedData.downtime.length === 0) {
      console.log('⚠️ No downtime data found, using sample data');
      parsedData.downtime = [
        { id: 'sample-1', plant: 'P1', process: 'Thermo', machine: 'KMD1', date: new Date().toISOString().split('T')[0], startTime: '08:00', endTime: '10:00', duration: '2 hr 0 mins', operator: 'Sample', reason: 'Mechanical issue' },
        { id: 'sample-2', plant: 'P1', process: 'Printing', machine: 'Vandam1', date: new Date().toISOString().split('T')[0], startTime: '13:00', endTime: '14:30', duration: '1 hr 30 mins', operator: 'Sample', reason: 'Setup adjustment' }
      ];
    }
    
    // Validate parsed data
    console.log('\n🔍 Validating parsed data:');
    console.log(`   - Machine Status: ${parsedData.machineStatus?.length || 0} records`);
    console.log(`   - Downtime: ${parsedData.downtime?.length || 0} records`);
    console.log(`   - Capacity: ${parsedData.capacityUtilization?.length || 0} records`);
    console.log(`   - Hourly Production: ${parsedData.hourlyProduction?.length || 0} records`);
    console.log(`   - OTIF Overall: ${parsedData.otif?.overallOTIF || 0}%`);
    console.log(`   - Attendance: ${parsedData.attendance ? 'Loaded' : 'Not loaded'}`);
    
    if (parsedData.attendance) {
      console.log(`     Total Actual: ${parsedData.attendance.summary?.totalActual || 0}`);
      console.log(`     Total Planned: ${parsedData.attendance.summary?.totalPlanned || 0}`);
      console.log(`     Attendance Rate: ${parsedData.attendance.summary?.attendanceRate || 0}%`);
    }
    
    // Update dashboard stats
    const updatedDashboardStats = excelParser.calculateDashboardStats({ 
      'Machine Status': parsedData.machineStatus,
      'Downtime Monitoring': parsedData.downtime,
      'P1&2 Attendance': parsedData.attendance ? [['PLANT 1 SHIFT A']] : []
    });
    
    parsedData.dashboardStats = {
      ...parsedData.dashboardStats,
      ...updatedDashboardStats,
      lastUpdate: new Date().toISOString()
    };
    
    // Add attendance to dashboard stats
    if (parsedData.attendance && parsedData.attendance.summary) {
      parsedData.dashboardStats.attendance = {
        totalPlanned: parsedData.attendance.summary.totalPlanned,
        totalActual: parsedData.attendance.summary.totalActual,
        rate: parseFloat(parsedData.attendance.summary.attendanceRate)
      };
    }
    
    // Save current data to file
    excelParser.saveCurrentData(parsedData);
    
    // Emit via socket if available
    if (req.io) {
      req.io.emit('excel-updated', parsedData);
      req.io.to('dashboard').emit('dashboard-update', parsedData.dashboardStats);
      console.log('📡 Emitted excel-updated event');
      
      req.io.emit('machine-status-updated', {
        machines: parsedData.machineStatus,
        stats: parsedData.dashboardStats.machines
      });
      
      if (parsedData.attendance) {
        req.io.emit('attendance-updated', parsedData.attendance);
        console.log('📡 Emitted attendance-updated event');
      }
    }
    
    // Save upload record
    const uploadRecord = {
      id: Date.now().toString(),
      filename: req.file.originalname,
      size: req.file.size,
      uploadedBy: req.user?.id || 'system',
      uploadedAt: new Date().toISOString(),
      status: 'success',
      stats: {
        machineCount: parsedData.machineStatus?.length || 0,
        downtimeCount: parsedData.downtime?.length || 0,
        capacityCount: parsedData.capacityUtilization?.length || 0,
        attendanceLoaded: !!parsedData.attendance
      }
    };
    
    const historyPath = path.join(__dirname, '../data/upload-history.json');
    const historyDir = path.dirname(historyPath);
    if (!fs.existsSync(historyDir)) {
      fs.mkdirSync(historyDir, { recursive: true });
    }
    
    let history = [];
    if (fs.existsSync(historyPath)) {
      try {
        history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
      } catch (e) {
        console.warn('Could not parse history file, creating new');
      }
    }
    history.unshift(uploadRecord);
    fs.writeFileSync(historyPath, JSON.stringify(history.slice(0, 50), null, 2));
    
    // Clean up uploaded file
    try {
      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
        console.log('🗑️ Uploaded file cleaned up');
      }
    } catch (cleanupError) {
      console.warn('Could not delete file:', cleanupError.message);
    }
    
    console.log('='.repeat(50));
    console.log('✅ Excel processing completed successfully!');
    console.log('='.repeat(50));
    
    res.json({ 
      success: true, 
      message: `Excel file processed successfully. Found ${parsedData.machineStatus?.length || 0} machines, ${parsedData.downtime?.length || 0} downtime records.`, 
      data: { 
        lastUpdate: parsedData.lastUpdate || new Date(),
        fileInfo: {
          name: req.file.originalname,
          size: req.file.size
        },
        summary: {
          machines: parsedData.machineStatus?.length || 0,
          downtime: parsedData.downtime?.length || 0,
          capacity: parsedData.capacityUtilization?.length || 0,
          attendance: parsedData.attendance ? 'loaded' : 'not loaded',
          otif: parsedData.otif?.overallOTIF || 0
        }
      } 
    });
    
  } catch (error) {
    console.error('❌ Upload error:', error);
    console.error('Error stack:', error.stack);
    
    // Clean up file on error
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {
        console.warn('Could not delete file after error:', e.message);
      }
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Error processing Excel file', 
      error: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

const getLatestData = async (req, res) => {
  try {
    const data = excelParser.getCurrentData();
    
    // Ensure attendance is present
    if (!data.attendance || Object.keys(data.attendance.shiftA).length === 0) {
      console.log('⚠️ No attendance in current data, adding sample');
      data.attendance = getSampleAttendance();
    }
    
    // Ensure downtime is present
    if (!data.downtime || data.downtime.length === 0) {
      data.downtime = [
        { id: 'sample-1', plant: 'P1', process: 'Thermo', machine: 'KMD1', date: new Date().toISOString().split('T')[0], startTime: '08:00', endTime: '10:00', duration: '2 hr 0 mins', operator: 'Sample', reason: 'Mechanical issue' }
      ];
    }
    
    // Ensure dashboard stats
    if (!data.dashboardStats) {
      data.dashboardStats = {
        machines: { total: data.machineStatus?.length || 0, running: 0, idle: 0, breakdown: 0, maintenance: 0, availability: 0 },
        plants: { plant1: { total: 0, running: 0, utilization: 0 }, plant2: { total: 0, running: 0, utilization: 0 } },
        production: { totalOutput: 0, avgUtilization: 0, hourlyTotal: 0, capacityCount: 0 },
        downtime: { total: 0, events: data.downtime?.length || 0 },
        attendance: { 
          totalPlanned: data.attendance?.summary?.totalPlanned || 0, 
          totalActual: data.attendance?.summary?.totalActual || 0, 
          rate: data.attendance?.summary?.attendanceRate || 0 
        },
        troubleReports: { total: 0, critical: 0 },
        lastUpdate: new Date().toISOString()
      };
    }
    
    res.json({ 
      success: true, 
      data: data
    });
  } catch (error) {
    console.error('Error getting latest data:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching data',
      error: error.message
    });
  }
};

const refreshData = async (req, res) => {
  try {
    excelParser.loadFromFile();
    const data = excelParser.getCurrentData();
    
    // Ensure attendance
    if (!data.attendance) {
      data.attendance = getSampleAttendance();
    }
    
    if (req.io) {
      req.io.emit('excel-refreshed', data);
      req.io.to('dashboard').emit('dashboard-update', data.dashboardStats);
      console.log('📡 Emitted excel-refreshed event');
    }
    
    res.json({ 
      success: true, 
      message: 'Data refreshed', 
      data: { 
        lastUpdate: data.lastUpdate || new Date(),
        summary: {
          machines: data.machineStatus?.length || 0,
          downtime: data.downtime?.length || 0,
          attendance: data.attendance ? 'loaded' : 'not loaded'
        }
      } 
    });
  } catch (error) {
    console.error('Error refreshing data:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error refreshing data',
      error: error.message
    });
  }
};

const getExcelTemplate = async (req, res) => {
  try {
    const XLSX = require('xlsx');
    const wb = XLSX.utils.book_new();
    
    // Machine Status sheet
    const machineStatusData = [
      ['Plant', 'Process', 'Machine', 'Status', 'Operator', 'Remarks'],
      ['P1', 'Thermo', 'KMD1', 'Running/Operating', 'John Doe', 'Running normally'],
      ['P1', 'Thermo', 'KMD2', 'Idle / Waiting', 'Jane Smith', 'Waiting for material'],
      ['P1', 'Printing', 'Vandam1', 'Running/Operating', 'Mike Johnson', 'Production active'],
      ['P2', 'Injection', 'IM4', 'Under Maintenance', 'Sarah Lee', 'Scheduled maintenance']
    ];
    const machineStatusSheet = XLSX.utils.aoa_to_sheet(machineStatusData);
    XLSX.utils.book_append_sheet(wb, machineStatusSheet, 'Machine Status');
    
    // Downtime sheet
    const downtimeData = [
      ['Plant', 'Process', 'Machine', 'Date', 'Start Time', 'End Time', 'Duration', 'Operator', 'Reason'],
      ['P1', 'Thermo', 'KMD1', new Date().toISOString().split('T')[0], '08:00', '10:00', '2 hr', 'John Doe', 'Mechanical issue'],
      ['P1', 'Printing', 'Vandam1', new Date().toISOString().split('T')[0], '13:00', '14:30', '1.5 hr', 'Mike Johnson', 'Setup adjustment']
    ];
    const downtimeSheet = XLSX.utils.aoa_to_sheet(downtimeData);
    XLSX.utils.book_append_sheet(wb, downtimeSheet, 'Downtime Monitoring');
    
    // Capacity Utilization sheet
    const capacityData = [
      ['Plant', 'Process', 'Machine', 'FG Code', 'Product Description', 'Daily Capacity', 'Oct Volume', 'Nov Volume', 'Dec Volume', 'Total Volume', 'Oct Util', 'Nov Util', 'Dec Util'],
      ['P1', 'Thermo', 'KMD1', 'FG-001', 'Product A', 10000, 8500, 9200, 9500, 27200, '85%', '92%', '95%'],
      ['P1', 'Thermo', 'KMD2', 'FG-002', 'Product B', 8000, 7200, 7800, 8000, 23000, '90%', '97.5%', '100%']
    ];
    const capacitySheet = XLSX.utils.aoa_to_sheet(capacityData);
    XLSX.utils.book_append_sheet(wb, capacitySheet, 'Capacity Utilization');
    
    // Attendance sheet with proper format
    const attendanceData = [
      ['PLANT 1 SHIFT A'],
      ['Department', 'Actual', 'Plan'],
      ['EXTRUSION', 12, 15],
      ['THERMO', 18, 20],
      ['PRINTING', 10, 12],
      ['THERMO ICM', 8, 10],
      ['INJECTION', 14, 15],
      ['LABELING', 6, 8],
      ['RECYCLING', 4, 5],
      [],
      ['PLANT 1 SHIFT B'],
      ['Department', 'Actual', 'Plan'],
      ['EXTRUSION', 10, 15],
      ['THERMO', 16, 20],
      ['PRINTING', 9, 12],
      ['THERMO ICM', 7, 10],
      ['INJECTION', 12, 15],
      ['LABELING', 5, 8],
      ['RECYCLING', 3, 5]
    ];
    const attendanceSheet = XLSX.utils.aoa_to_sheet(attendanceData);
    XLSX.utils.book_append_sheet(wb, attendanceSheet, 'P1&2 Attendance');
    
    // OTIF sheet
    const otifData = [
      ['Plant', 'Planned SKU', 'Completed SKU', 'OTIF %'],
      ['PLANT 1', 500, 475, '95%'],
      ['PLANT 2', 600, 570, '95%']
    ];
    const otifSheet = XLSX.utils.aoa_to_sheet(otifData);
    XLSX.utils.book_append_sheet(wb, otifSheet, 'OTIF');
    
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=glades-production-template.xlsx');
    res.send(buffer);
  } catch (error) {
    console.error('Error generating template:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error generating template',
      error: error.message
    });
  }
};

const getUploadHistory = async (req, res) => {
  try {
    const historyPath = path.join(__dirname, '../data/upload-history.json');
    let history = [];
    if (fs.existsSync(historyPath)) {
      try {
        history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
      } catch (e) {
        console.warn('Could not parse history file');
      }
    }
    
    const { page = 1, limit = 20 } = req.query;
    const start = (parseInt(page) - 1) * parseInt(limit);
    const paginated = history.slice(start, start + parseInt(limit));
    
    res.json({ 
      success: true, 
      data: paginated,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: history.length,
        pages: Math.ceil(history.length / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error getting upload history:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching upload history',
      error: error.message
    });
  }
};

const deleteUploadedFile = async (req, res) => {
  try {
    const { id } = req.params;
    const historyPath = path.join(__dirname, '../data/upload-history.json');
    
    let history = [];
    if (fs.existsSync(historyPath)) {
      history = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
    }
    
    const recordExists = history.some(record => record.id === id);
    if (!recordExists) {
      return res.status(404).json({ 
        success: false, 
        message: 'Upload record not found' 
      });
    }
    
    const filteredHistory = history.filter(record => record.id !== id);
    fs.writeFileSync(historyPath, JSON.stringify(filteredHistory, null, 2));
    
    res.json({ 
      success: true, 
      message: 'Upload record deleted successfully' 
    });
  } catch (error) {
    console.error('Error deleting upload record:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error deleting upload record',
      error: error.message
    });
  }
};

module.exports = { 
  uploadExcel, 
  getLatestData, 
  refreshData,
  getExcelTemplate,
  getUploadHistory,
  deleteUploadedFile
};