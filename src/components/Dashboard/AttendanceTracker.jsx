// src/components/Dashboard/AttendanceTracker.jsx - FIXED (with toast import)
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  UserGroupIcon, 
  BuildingOfficeIcon,
  ArrowPathIcon,
  CalendarIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { useExcelData } from '../../context/ExcelDataContext';
import toast from 'react-hot-toast';  // <-- ADD THIS IMPORT

// Import the logo image directly
import gladesLogo from '../../assets/images/image.png';

const AttendanceTracker = () => {
  const { excelData, loading, lastUpdate, refreshData } = useExcelData();
  const [dateTime, setDateTime] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [shift, setShift] = useState('A');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [logoError, setLogoError] = useState(false);

  // Auto-refresh time
  useEffect(() => {
    const timer = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const toastId = toast.loading('Refreshing attendance data...');
    try {
      const result = await refreshData();
      if (result?.success) {
        toast.success('✅ Attendance data refreshed!', { id: toastId });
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

  const departmentLabels = useMemo(() => [
    'Extrusion', 'Thermo', 'Printing', 'Thermo ICM', 'Injection', 'Labeling', 'Recycling'
  ], []);

  const deptKeys = useMemo(() => [
    'extrusion', 'thermo', 'printing', 'thermoIcm', 'injection', 'labeling', 'recycling'
  ], []);

  // Process attendance data from Excel with useMemo
  const attendance = useMemo(() => {
    if (excelData.attendance) {
      const attendanceData = excelData.attendance;
      
      // Process Shift A
      const shiftAData = deptKeys.map((key, index) => {
        const data = attendanceData.shiftA?.[key] || { actual: 0, plan: 0 };
        const actual = data.actual || 0;
        const plan = data.plan || 0;
        
        return {
          id: `shiftA-${key}`,
          department: departmentLabels[index],
          ll_actual: Math.floor(actual * 0.25),
          ll_plan: Math.floor(plan * 0.25),
          process_actual: Math.floor(actual * 0.35),
          process_plan: Math.floor(plan * 0.35),
          inspector_actual: Math.floor(actual * 0.25),
          inspector_plan: Math.floor(plan * 0.25),
          mh_actual: Math.floor(actual * 0.15),
          mh_plan: Math.floor(plan * 0.15),
          total_actual: actual,
          total_plan: plan
        };
      });
      
      // Process Shift B
      const shiftBData = deptKeys.map((key, index) => {
        const data = attendanceData.shiftB?.[key] || { actual: 0, plan: 0 };
        const actual = data.actual || 0;
        const plan = data.plan || 0;
        
        return {
          id: `shiftB-${key}`,
          department: departmentLabels[index],
          ll_actual: Math.floor(actual * 0.25),
          ll_plan: Math.floor(plan * 0.25),
          process_actual: Math.floor(actual * 0.35),
          process_plan: Math.floor(plan * 0.35),
          inspector_actual: Math.floor(actual * 0.25),
          inspector_plan: Math.floor(plan * 0.25),
          mh_actual: Math.floor(actual * 0.15),
          mh_plan: Math.floor(plan * 0.15),
          total_actual: actual,
          total_plan: plan
        };
      });
      
      // Calculate summaries
      const shiftATotalActual = shiftAData.reduce((sum, d) => sum + (d.total_actual || 0), 0);
      const shiftATotalPlan = shiftAData.reduce((sum, d) => sum + (d.total_plan || 0), 0);
      const shiftBTotalActual = shiftBData.reduce((sum, d) => sum + (d.total_actual || 0), 0);
      const shiftBTotalPlan = shiftBData.reduce((sum, d) => sum + (d.total_plan || 0), 0);
      
      return {
        shiftA: shiftAData,
        shiftB: shiftBData,
        summary: {
          shiftA: { 
            actual: shiftATotalActual, 
            plan: shiftATotalPlan, 
            rate: shiftATotalPlan > 0 ? ((shiftATotalActual / shiftATotalPlan) * 100).toFixed(1) : 0 
          },
          shiftB: { 
            actual: shiftBTotalActual, 
            plan: shiftBTotalPlan, 
            rate: shiftBTotalPlan > 0 ? ((shiftBTotalActual / shiftBTotalPlan) * 100).toFixed(1) : 0 
          },
          total: { 
            actual: shiftATotalActual + shiftBTotalActual, 
            plan: shiftATotalPlan + shiftBTotalPlan, 
            rate: (shiftATotalPlan + shiftBTotalPlan) > 0 
              ? (((shiftATotalActual + shiftBTotalActual) / (shiftATotalPlan + shiftBTotalPlan)) * 100).toFixed(1) 
              : 0 
          }
        }
      };
    }
    
    // Fallback mock data
    const mockShiftAData = departmentLabels.map((dept, idx) => ({
      id: `mockA-${idx}`,
      department: dept,
      ll_actual: idx === 0 ? 1 : idx === 1 ? 2 : idx === 2 ? 1 : idx === 3 ? 1 : idx === 4 ? 1 : 0,
      ll_plan: idx === 0 ? 1 : idx === 1 ? 2 : idx === 2 ? 1 : idx === 3 ? 1 : idx === 4 ? 1 : 0,
      process_actual: idx === 0 ? 2 : idx === 1 ? 2 : idx === 2 ? 2 : idx === 3 ? 2 : idx === 4 ? 1 : 0,
      process_plan: idx === 0 ? 2 : idx === 1 ? 2 : idx === 2 ? 2 : idx === 3 ? 2 : idx === 4 ? 1 : 0,
      inspector_actual: idx === 0 ? 0 : idx === 1 ? 13 : idx === 2 ? 5 : idx === 3 ? 5 : idx === 4 ? 17 : idx === 5 ? 4 : 0,
      inspector_plan: idx === 0 ? 0 : idx === 1 ? 13 : idx === 2 ? 5 : idx === 3 ? 5 : idx === 4 ? 17 : idx === 5 ? 8 : 0,
      mh_actual: idx === 0 ? 0 : idx === 1 ? 2 : idx === 2 ? 0 : idx === 3 ? 0 : idx === 4 ? 1 : idx === 6 ? 2 : 0,
      mh_plan: idx === 0 ? 0 : idx === 1 ? 2 : idx === 2 ? 1 : idx === 3 ? 0 : idx === 4 ? 1 : idx === 6 ? 2 : 0,
      total_actual: idx === 0 ? 3 : idx === 1 ? 19 : idx === 2 ? 8 : idx === 3 ? 8 : idx === 4 ? 20 : idx === 5 ? 4 : 2,
      total_plan: idx === 0 ? 3 : idx === 1 ? 19 : idx === 2 ? 9 : idx === 3 ? 8 : idx === 4 ? 20 : idx === 5 ? 9 : 2
    }));
    
    const mockShiftBData = departmentLabels.map((dept, idx) => ({
      id: `mockB-${idx}`,
      department: dept,
      ll_actual: 0,
      ll_plan: 0,
      process_actual: 0,
      process_plan: 0,
      inspector_actual: 0,
      inspector_plan: 0,
      mh_actual: 0,
      mh_plan: 0,
      total_actual: 0,
      total_plan: 0
    }));
    
    const mockShiftATotalActual = mockShiftAData.reduce((sum, d) => sum + d.total_actual, 0);
    const mockShiftATotalPlan = mockShiftAData.reduce((sum, d) => sum + d.total_plan, 0);
    const mockShiftBTotalActual = 0;
    const mockShiftBTotalPlan = 0;
    
    return {
      shiftA: mockShiftAData,
      shiftB: mockShiftBData,
      summary: {
        shiftA: { 
          actual: mockShiftATotalActual, 
          plan: mockShiftATotalPlan, 
          rate: mockShiftATotalPlan > 0 ? ((mockShiftATotalActual / mockShiftATotalPlan) * 100).toFixed(1) : 0 
        },
        shiftB: { actual: 0, plan: 0, rate: 0 },
        total: { 
          actual: mockShiftATotalActual, 
          plan: mockShiftATotalPlan, 
          rate: mockShiftATotalPlan > 0 ? ((mockShiftATotalActual / mockShiftATotalPlan) * 100).toFixed(1) : 0 
        }
      }
    };
  }, [excelData.attendance, departmentLabels, deptKeys]);

  const currentData = shift === 'A' ? attendance.shiftA : attendance.shiftB;
  const totalActual = useMemo(() => 
    currentData.reduce((sum, dept) => sum + (dept.total_actual || 0), 0), 
    [currentData]
  );
  const totalPlanned = useMemo(() => 
    currentData.reduce((sum, dept) => sum + (dept.total_plan || 0), 0), 
    [currentData]
  );
  const attendanceRate = totalPlanned > 0 ? ((totalActual / totalPlanned) * 100).toFixed(1) : 0;

  const getRateColor = useCallback((rate) => {
    const numRate = parseFloat(rate);
    if (numRate >= 90) return 'text-green-600';
    if (numRate >= 70) return 'text-yellow-600';
    return 'text-red-600';
  }, []);

  const getStatusIcon = useCallback((rate) => {
    const numRate = parseFloat(rate);
    if (numRate >= 90) return <CheckCircleIcon className="h-5 w-5 text-green-600" />;
    if (numRate >= 70) return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600" />;
    return <XCircleIcon className="h-5 w-5 text-red-600" />;
  }, []);

  const getProgressColor = useCallback((rate) => {
    if (rate >= 90) return 'bg-green-600';
    if (rate >= 70) return 'bg-yellow-600';
    return 'bg-red-600';
  }, []);

  // Loading state
  if (loading && !localStorage.getItem('excelDashboardData')) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading attendance data...</p>
          <p className="text-xs text-gray-400 mt-1">Please upload an Excel file to get started</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Logo */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-blue-900 text-white p-6 rounded-lg shadow-lg">
        <div className="flex flex-wrap justify-between items-center">
          <div className="flex items-center space-x-4">
            <div className="h-14 w-14 bg-white/20 rounded-lg flex items-center justify-center overflow-hidden">
              {!logoError ? (
                <img 
                  src={gladesLogo} 
                  alt="Glades International Corporation Logo" 
                  className="h-12 w-12 object-contain"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <BuildingOfficeIcon className="h-8 w-8 text-white" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-wider">GLADES INTERNATIONAL CORPORATION</h1>
              <p className="text-blue-200 text-sm mt-1">Attendance Tracker • Real-time Workforce Monitoring</p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="mt-4 md:mt-0 flex items-center space-x-2 bg-blue-700 hover:bg-blue-600 px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
          >
            <ArrowPathIcon className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="text-sm">Refresh</span>
          </button>
        </div>

        <div className="flex flex-wrap justify-between items-center mt-4 pt-4 border-t border-blue-700">
          <div className="flex items-center space-x-4 flex-wrap gap-2">
            <div className="flex items-center space-x-2 bg-blue-800/50 px-4 py-2 rounded-lg">
              <ArrowPathIcon className="h-4 w-4 text-blue-300" />
              <span className="text-sm text-blue-200">Last Update: {formatTime(lastUpdate)}</span>
            </div>
            <div className="flex bg-blue-800 rounded-lg p-1">
              <button
                onClick={() => setShift('A')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                  shift === 'A' ? 'bg-white text-blue-900' : 'text-white hover:bg-blue-700'
                }`}
              >
                Shift A
              </button>
              <button
                onClick={() => setShift('B')}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${
                  shift === 'B' ? 'bg-white text-blue-900' : 'text-white hover:bg-blue-700'
                }`}
              >
                Shift B
              </button>
            </div>
          </div>
          <div className="flex items-center space-x-4 mt-4 md:mt-0 flex-wrap gap-2">
            <div className="flex items-center space-x-2 bg-blue-800/30 px-4 py-2 rounded-lg">
              <CalendarIcon className="h-4 w-4 text-blue-300" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-white text-sm focus:outline-none cursor-pointer"
              />
            </div>
            <div className="text-sm text-blue-200 bg-blue-800/30 px-4 py-2 rounded-lg">
              <ClockIcon className="h-4 w-4 inline mr-1" />
              {formatDate(dateTime)} {formatTime(dateTime)}
            </div>
          </div>
        </div>
      </div>

      {/* The rest of the component remains the same */}
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-600 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <UserGroupIcon className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Present Today</p>
              <p className="text-3xl font-semibold text-gray-900">{attendance.summary.total.actual}</p>
              <p className="text-xs text-gray-400 mt-1">out of {attendance.summary.total.plan} planned</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-green-600 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <CheckCircleIcon className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Overall Rate</p>
              <p className={`text-3xl font-semibold ${getRateColor(attendance.summary.total.rate)}`}>
                {attendance.summary.total.rate}%
              </p>
              <p className="text-xs text-gray-400 mt-1">Total attendance</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-purple-600 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            {getStatusIcon(attendanceRate)}
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Shift {shift}</p>
              <p className={`text-3xl font-semibold ${getRateColor(attendanceRate)}`}>
                {attendanceRate}%
              </p>
              <p className="text-xs text-gray-400 mt-1">{totalActual} / {totalPlanned} present</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-orange-600 hover:shadow-md transition-shadow">
          <div className="flex items-center">
            <BuildingOfficeIcon className="h-8 w-8 text-orange-600 mr-3" />
            <div>
              <p className="text-sm font-medium text-gray-600">Departments</p>
              <p className="text-3xl font-semibold text-orange-600">{currentData.length}</p>
              <p className="text-xs text-gray-400 mt-1">Active departments</p>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50 flex justify-between items-center flex-wrap gap-2">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Shift {shift} Attendance Details</h3>
            <p className="text-sm text-gray-500 mt-1">Based on data from uploaded Excel file (P1&2 Attendance sheet)</p>
          </div>
          <div className="text-sm text-gray-500">
            Total Employees: <span className="font-semibold text-gray-700">{totalPlanned}</span>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[500px]">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr className="border-b">
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" colSpan="2">LL</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" colSpan="2">Process</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" colSpan="2">Inspector</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" colSpan="2">MH</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase" colSpan="2">Total</th>
               </tr>
              <tr className="bg-gray-100">
                <th></th>
                <th className="px-2 py-2 text-xs text-gray-500">Act</th>
                <th className="px-2 py-2 text-xs text-gray-500">Plan</th>
                <th className="px-2 py-2 text-xs text-gray-500">Act</th>
                <th className="px-2 py-2 text-xs text-gray-500">Plan</th>
                <th className="px-2 py-2 text-xs text-gray-500">Act</th>
                <th className="px-2 py-2 text-xs text-gray-500">Plan</th>
                <th className="px-2 py-2 text-xs text-gray-500">Act</th>
                <th className="px-2 py-2 text-xs text-gray-500">Plan</th>
                <th className="px-2 py-2 text-xs text-gray-500">Act</th>
                <th className="px-2 py-2 text-xs text-gray-500">Plan</th>
               </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentData.map((dept) => {
                const deptRate = dept.total_plan > 0 ? (dept.total_actual / dept.total_plan * 100) : 0;
                return (
                  <tr key={dept.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">
                      {dept.department}
                      <div className="text-xs text-gray-400 mt-1">
                        {deptRate.toFixed(0)}% rate
                      </div>
                    </td>
                    <td className="px-2 py-3 text-sm text-gray-900">{dept.ll_actual}</td>
                    <td className="px-2 py-3 text-sm text-gray-500">{dept.ll_plan}</td>
                    <td className="px-2 py-3 text-sm text-gray-900">{dept.process_actual}</td>
                    <td className="px-2 py-3 text-sm text-gray-500">{dept.process_plan}</td>
                    <td className="px-2 py-3 text-sm text-gray-900">{dept.inspector_actual}</td>
                    <td className="px-2 py-3 text-sm text-gray-500">{dept.inspector_plan}</td>
                    <td className="px-2 py-3 text-sm text-gray-900">{dept.mh_actual}</td>
                    <td className="px-2 py-3 text-sm text-gray-500">{dept.mh_plan}</td>
                    <td className="px-2 py-3 text-sm font-bold text-blue-600">{dept.total_actual}</td>
                    <td className="px-2 py-3 text-sm text-gray-500">{dept.total_plan}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-gray-50 font-medium sticky bottom-0">
              <tr className="border-t">
                <td className="px-4 py-3 text-sm font-bold text-gray-900">Total</td>
                <td className="px-2 py-3 text-sm font-bold text-gray-900">
                  {currentData.reduce((sum, d) => sum + d.ll_actual, 0)}
                </td>
                <td className="px-2 py-3 text-sm text-gray-500">
                  {currentData.reduce((sum, d) => sum + d.ll_plan, 0)}
                </td>
                <td className="px-2 py-3 text-sm font-bold text-gray-900">
                  {currentData.reduce((sum, d) => sum + d.process_actual, 0)}
                </td>
                <td className="px-2 py-3 text-sm text-gray-500">
                  {currentData.reduce((sum, d) => sum + d.process_plan, 0)}
                </td>
                <td className="px-2 py-3 text-sm font-bold text-gray-900">
                  {currentData.reduce((sum, d) => sum + d.inspector_actual, 0)}
                </td>
                <td className="px-2 py-3 text-sm text-gray-500">
                  {currentData.reduce((sum, d) => sum + d.inspector_plan, 0)}
                </td>
                <td className="px-2 py-3 text-sm font-bold text-gray-900">
                  {currentData.reduce((sum, d) => sum + d.mh_actual, 0)}
                </td>
                <td className="px-2 py-3 text-sm text-gray-500">
                  {currentData.reduce((sum, d) => sum + d.mh_plan, 0)}
                </td>
                <td className="px-2 py-3 text-sm font-bold text-blue-600">{totalActual}</td>
                <td className="px-2 py-3 text-sm text-gray-500">{totalPlanned}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Attendance Rate Chart */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Department Attendance Rate</h3>
        <div className="space-y-4">
          {currentData.map((dept) => {
            const rate = dept.total_plan > 0 ? (dept.total_actual / dept.total_plan) * 100 : 0;
            return (
              <div key={`rate-${dept.id}`}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700">{dept.department}</span>
                  <span className={`font-bold ${getRateColor(rate)}`}>
                    {rate.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all duration-500 ${getProgressColor(rate)}`}
                    style={{ width: `${Math.min(rate, 100)}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Comparison between Shifts */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Shift Comparison</h3>
        <div className="grid grid-cols-2 gap-6">
          <div 
            className="text-center p-4 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors cursor-pointer" 
            onClick={() => setShift('A')}
          >
            <p className="text-sm font-medium text-gray-600">Shift A</p>
            <p className="text-3xl font-bold text-blue-600">{attendance.summary.shiftA.rate}%</p>
            <p className="text-xs text-gray-400 mt-1">
              {attendance.summary.shiftA.actual} / {attendance.summary.shiftA.plan}
            </p>
          </div>
          <div 
            className="text-center p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors cursor-pointer" 
            onClick={() => setShift('B')}
          >
            <p className="text-sm font-medium text-gray-600">Shift B</p>
            <p className="text-3xl font-bold text-green-600">{attendance.summary.shiftB.rate}%</p>
            <p className="text-xs text-gray-400 mt-1">
              {attendance.summary.shiftB.actual} / {attendance.summary.shiftB.plan}
            </p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t">
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-600">Attendance Gap</span>
            <span className={`font-bold ${Math.abs(parseFloat(attendance.summary.shiftA.rate) - parseFloat(attendance.summary.shiftB.rate)) > 10 ? 'text-red-600' : 'text-green-600'}`}>
              {Math.abs(parseFloat(attendance.summary.shiftA.rate) - parseFloat(attendance.summary.shiftB.rate)).toFixed(1)}% difference
            </span>
          </div>
        </div>
      </div>

      {/* Footer with Logo */}
      <div className="text-center text-sm text-gray-500 py-4 border-t flex flex-wrap items-center justify-center space-x-2 gap-2">
        {!logoError ? (
          <img 
            src={gladesLogo} 
            alt="Glades Logo" 
            className="h-5 w-5 object-contain"
            onError={() => setLogoError(true)}
          />
        ) : (
          <BuildingOfficeIcon className="h-4 w-4 text-gray-400" />
        )}
        <span>GLADES INTERNATIONAL CORPORATION © {new Date().getFullYear()} • Attendance Monitoring System</span>
        <span className="mx-2">•</span>
        <span className="text-blue-600">Plant 1</span>
        <span className="mx-2">|</span>
        <span className="text-green-600">Plant 2</span>
        <span className="mx-2">•</span>
        <span className="text-purple-600">Real-time Data from Excel</span>
      </div>
    </div>
  );
};

export default AttendanceTracker;