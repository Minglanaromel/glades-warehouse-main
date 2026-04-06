// src/components/ExcelUpload/ExcelUpload.jsx - COMPLETE FIXED VERSION
// SUPPORTS: Local files, Google Sheets, OneDrive, Dropbox, GitHub, AWS S3, Direct URLs
import React, { useState, useEffect, useCallback } from 'react';
import { useExcelData } from '../../context/ExcelDataContext';
import { 
  DocumentArrowUpIcon, 
  LinkIcon, 
  ArrowPathIcon, 
  CheckCircleIcon, 
  ExclamationTriangleIcon, 
  ClockIcon,
  CloudArrowUpIcon,
  GlobeAltIcon,
  XMarkIcon,
  FolderOpenIcon,
  DocumentTextIcon,
  DevicePhoneMobileIcon,
  CloudIcon,
  ServerIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const ExcelUpload = () => {
  const { excelData, loading, lastUpdate, uploadExcel, uploadFromUrl, refreshData, dataSource } = useExcelData();
  const [isUploading, setIsUploading] = useState(false);
  const [excelUrl, setExcelUrl] = useState('');
  const [savedUrls, setSavedUrls] = useState([]);
  const [activeTab, setActiveTab] = useState('local');
  const [dragActive, setDragActive] = useState(false);
  const [onlineSource, setOnlineSource] = useState('url');
  const [googleSheetId, setGoogleSheetId] = useState('');
  const [sharePointUrl, setSharePointUrl] = useState('');
  const [dropboxUrl, setDropboxUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [s3Url, setS3Url] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState(300000);

  // Load saved URLs from localStorage
  useEffect(() => {
    const urls = localStorage.getItem('excelUrls');
    if (urls) setSavedUrls(JSON.parse(urls));
  }, []);

  // Save URL to localStorage
  const saveUrlToStorage = (url, sourceType) => {
    const urlData = { url, sourceType, timestamp: new Date().toISOString() };
    const newUrls = [urlData, ...savedUrls.filter(u => u.url !== url)].slice(0, 10);
    setSavedUrls(newUrls);
    localStorage.setItem('excelUrls', JSON.stringify(newUrls));
  };

  // Handle drag events
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      await handleFileUpload(files[0]);
    }
  };

  // ==================== LOCAL FILE UPLOAD ====================
  const handleFileUpload = async (file) => {
    if (!file) return;
    
    const validExtensions = ['.xlsx', '.xls', '.xlsm', '.xlsx', '.csv'];
    const fileExt = '.' + file.name.split('.').pop().toLowerCase();
    if (!validExtensions.includes(fileExt)) {
      toast.error('Please upload an Excel file (.xlsx, .xls, .xlsm, or .csv)');
      return;
    }
    
    setIsUploading(true);
    const toastId = toast.loading(`Uploading ${file.name}...`);
    
    try {
      const result = await uploadExcel(file);
      if (result && result.success) {
        toast.success(`✅ ${file.name} loaded successfully!`, { id: toastId });
        setTimeout(() => refreshData(), 500);
      } else {
        toast.error(result?.message || 'Failed to upload', { id: toastId });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Error uploading file: ' + error.message, { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (file) {
      await handleFileUpload(file);
    }
    event.target.value = '';
  };

  // ==================== UNIVERSAL URL UPLOAD (FIXED) ====================
  const handleUrlUpload = async () => {
    let urlToUse = '';
    let sourceType = 'url';
    
    // Determine URL based on selected source
    if (onlineSource === 'url') {
      urlToUse = excelUrl;
      if (!urlToUse) {
        toast.error('Please enter a valid URL');
        return;
      }
      sourceType = 'direct-url';
      
    } else if (onlineSource === 'googlesheets') {
      if (!googleSheetId) {
        toast.error('Please enter a Google Sheet ID or URL');
        return;
      }
      
      // Extract Google Sheet ID from URL or use as is
      let sheetId = googleSheetId;
      const urlMatch = googleSheetId.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (urlMatch) {
        sheetId = urlMatch[1];
      } else {
        const idMatch = googleSheetId.match(/[a-zA-Z0-9-_]{25,}/);
        if (idMatch) {
          sheetId = idMatch[0];
        }
      }
      
      urlToUse = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
      sourceType = 'google-sheets';
      console.log('🔄 Google Sheets export URL:', urlToUse);
      
    } else if (onlineSource === 'onedrive') {
      if (!sharePointUrl) {
        toast.error('Please enter a OneDrive/SharePoint URL');
        return;
      }
      urlToUse = sharePointUrl;
      sourceType = 'onedrive';
      
      // Convert OneDrive sharing link to direct download
      if (urlToUse.includes('onedrive.live.com') && urlToUse.includes('?cid=')) {
        urlToUse = urlToUse.replace('?cid=', '/download?cid=');
      }
      if (urlToUse.includes('sharepoint.com') && urlToUse.includes('/:x:/')) {
        // SharePoint link conversion
        urlToUse = urlToUse.replace(/\/:x:\//, '/_api/web/GetFileByServerRelativeUrl');
      }
      
    } else if (onlineSource === 'dropbox') {
      if (!dropboxUrl) {
        toast.error('Please enter a Dropbox URL');
        return;
      }
      urlToUse = dropboxUrl;
      sourceType = 'dropbox';
      
      // Convert Dropbox sharing link to direct download
      if (urlToUse.includes('dropbox.com') && !urlToUse.includes('dl=1')) {
        urlToUse = urlToUse.replace('?dl=0', '?dl=1');
        if (!urlToUse.includes('?dl=1') && !urlToUse.includes('&dl=1')) {
          urlToUse = urlToUse + (urlToUse.includes('?') ? '&dl=1' : '?dl=1');
        }
      }
      
    } else if (onlineSource === 'github') {
      if (!githubUrl) {
        toast.error('Please enter a GitHub URL');
        return;
      }
      urlToUse = githubUrl;
      sourceType = 'github';
      
      // Convert GitHub blob URL to raw URL
      if (urlToUse.includes('github.com') && urlToUse.includes('/blob/')) {
        urlToUse = urlToUse.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/');
      }
      
    } else if (onlineSource === 's3') {
      if (!s3Url) {
        toast.error('Please enter an AWS S3 URL');
        return;
      }
      urlToUse = s3Url;
      sourceType = 'aws-s3';
    }
    
    if (!urlToUse) {
      toast.error('Please enter a valid URL');
      return;
    }

    setIsUploading(true);
    const toastId = toast.loading(`Loading from ${sourceType}...`);
    
    try {
      console.log('📤 Calling uploadFromUrl with:', urlToUse);
      const result = await uploadFromUrl(urlToUse, { autoRefresh, refreshInterval });
      
      if (result && result.success) {
        toast.success(`✅ Excel loaded from ${sourceType}!`, { id: toastId });
        saveUrlToStorage(urlToUse, sourceType);
        
        // Clear inputs
        setExcelUrl('');
        setGoogleSheetId('');
        setSharePointUrl('');
        setDropboxUrl('');
        setGithubUrl('');
        setS3Url('');
        
        setTimeout(() => refreshData(), 500);
      } else {
        toast.error(result?.message || 'Failed to load from source', { id: toastId });
      }
    } catch (error) {
      console.error('URL upload error:', error);
      toast.error('Error loading from URL: ' + (error.message || 'Unknown error'), { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRefresh = async () => {
    if (loading) return;
    
    const toastId = toast.loading('Refreshing data...');
    try {
      await refreshData();
      toast.success('✅ Data refreshed!', { id: toastId });
    } catch (error) {
      toast.error('Error refreshing data', { id: toastId });
    }
  };

  const formatTime = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleTimeString('en-PH', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDataStats = () => {
    const totalMachines = excelData.machineStatus?.length || 0;
    const totalDowntime = excelData.downtime?.length || 0;
    const totalCapacity = excelData.capacityUtilization?.length || 0;
    const hasAttendance = excelData.attendance !== null && 
      (Object.keys(excelData.attendance.shiftA || {}).length > 0 || 
       Object.keys(excelData.attendance.shiftB || {}).length > 0);
    
    return { totalMachines, totalDowntime, totalCapacity, hasAttendance };
  };

  const stats = getDataStats();

  // Online sources configuration
  const onlineSources = [
    { 
      id: 'url', 
      name: 'Direct URL', 
      icon: LinkIcon, 
      placeholder: 'https://example.com/file.xlsx', 
      description: 'Direct link to any public Excel file',
      color: 'blue'
    },
    { 
      id: 'googlesheets', 
      name: 'Google Sheets', 
      icon: GlobeAltIcon, 
      placeholder: 'https://docs.google.com/spreadsheets/d/... or Sheet ID', 
      description: 'Share as "Anyone with link can view"',
      color: 'green'
    },
    { 
      id: 'onedrive', 
      name: 'OneDrive/SharePoint', 
      icon: CloudArrowUpIcon, 
      placeholder: 'https://1drv.ms/x/... or SharePoint link', 
      description: 'Get shareable link with view permissions',
      color: 'blue'
    },
    { 
      id: 'dropbox', 
      name: 'Dropbox', 
      icon: CloudIcon, 
      placeholder: 'https://www.dropbox.com/s/.../file.xlsx', 
      description: 'Create a shared link with "view" access',
      color: 'indigo'
    },
    { 
      id: 'github', 
      name: 'GitHub', 
      icon: ServerIcon, 
      placeholder: 'https://github.com/user/repo/blob/main/file.xlsx', 
      description: 'Public repository file (convert to raw URL automatically)',
      color: 'gray'
    },
    { 
      id: 's3', 
      name: 'AWS S3', 
      icon: ShieldCheckIcon, 
      placeholder: 'https://bucket.s3.amazonaws.com/file.xlsx', 
      description: 'Presigned URL or public S3 object',
      color: 'orange'
    }
  ];

  const currentSource = onlineSources.find(s => s.id === onlineSource);

  // Get color classes for current source
  const getColorClasses = () => {
    const colors = {
      blue: 'from-blue-500 to-blue-600',
      green: 'from-green-500 to-green-600',
      indigo: 'from-indigo-500 to-indigo-600',
      gray: 'from-gray-500 to-gray-600',
      orange: 'from-orange-500 to-orange-600'
    };
    return colors[currentSource?.color] || 'from-blue-500 to-blue-600';
  };

  const getButtonColor = () => {
    const colors = {
      blue: 'bg-blue-600 hover:bg-blue-700',
      green: 'bg-green-600 hover:bg-green-700',
      indigo: 'bg-indigo-600 hover:bg-indigo-700',
      gray: 'bg-gray-600 hover:bg-gray-700',
      orange: 'bg-orange-600 hover:bg-orange-700'
    };
    return colors[currentSource?.color] || 'bg-blue-600 hover:bg-blue-700';
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Excel Data Management</h1>
        <p className="text-gray-500 mt-2">Upload local Excel files or load from any online source</p>
      </div>

      <div className="flex gap-2 mb-6 border-b">
        <button
          onClick={() => setActiveTab('local')}
          className={`px-6 py-3 font-medium text-sm rounded-t-lg transition-all flex items-center gap-2 ${
            activeTab === 'local'
              ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <DocumentArrowUpIcon className="h-5 w-5" />
          Local File
        </button>
        <button
          onClick={() => setActiveTab('online')}
          className={`px-6 py-3 font-medium text-sm rounded-t-lg transition-all flex items-center gap-2 ${
            activeTab === 'online'
              ? 'text-green-600 border-b-2 border-green-600 bg-green-50'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <GlobeAltIcon className="h-5 w-5" />
          Online Source
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          {activeTab === 'local' && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                <h2 className="font-semibold flex items-center">
                  <DocumentArrowUpIcon className="h-5 w-5 mr-2" />
                  Upload Local Excel File
                </h2>
                <p className="text-sm text-blue-100 mt-1">Supported: .xlsx, .xls, .xlsm, .csv</p>
              </div>
              <div className="p-6">
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`cursor-pointer block w-full border-2 border-dashed rounded-xl p-8 text-center transition-all ${
                    dragActive 
                      ? 'border-blue-500 bg-blue-100' 
                      : isUploading 
                        ? 'border-gray-300 bg-gray-50' 
                        : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
                  }`}
                  onClick={() => document.getElementById('fileInput').click()}
                >
                  {isUploading ? (
                    <div className="flex flex-col items-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-3"></div>
                      <p className="text-gray-600">Uploading and processing...</p>
                    </div>
                  ) : (
                    <>
                      <FolderOpenIcon className={`h-12 w-12 mx-auto mb-3 ${dragActive ? 'text-blue-500' : 'text-gray-400'}`} />
                      <p className="text-gray-600 mb-1">
                        {dragActive ? 'Drop your file here' : 'Click to upload or drag and drop'}
                      </p>
                      <p className="text-xs text-gray-400">Excel files only</p>
                    </>
                  )}
                  <input
                    id="fileInput"
                    type="file"
                    accept=".xlsx,.xls,.xlsm,.csv"
                    onChange={handleFileChange}
                    className="hidden"
                    disabled={isUploading}
                  />
                </div>
                <div className="mt-4 text-xs text-gray-400 text-center">
                  <p>Files are processed locally and can be synced with backend</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'online' && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className={`px-6 py-4 bg-gradient-to-r ${getColorClasses()} text-white`}>
                <h2 className="font-semibold flex items-center">
                  <GlobeAltIcon className="h-5 w-5 mr-2" />
                  Load from Online Source
                </h2>
                <p className="text-sm text-white/80 mt-1">Google Sheets, OneDrive, Dropbox, GitHub, AWS S3, or Direct URL</p>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {onlineSources.map(source => (
                    <button
                      key={source.id}
                      onClick={() => setOnlineSource(source.id)}
                      className={`px-3 py-2 text-xs sm:text-sm rounded-lg transition-all flex items-center justify-center gap-1 ${
                        onlineSource === source.id
                          ? `bg-${source.color}-100 text-${source.color}-700 border border-${source.color}-300`
                          : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <source.icon className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span className="hidden sm:inline">{source.name}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {currentSource?.name} URL / Identifier
                  </label>
                  
                  {onlineSource === 'googlesheets' && (
                    <input
                      type="text"
                      value={googleSheetId}
                      onChange={(e) => setGoogleSheetId(e.target.value)}
                      placeholder={currentSource?.placeholder}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  )}
                  
                  {onlineSource === 'onedrive' && (
                    <input
                      type="text"
                      value={sharePointUrl}
                      onChange={(e) => setSharePointUrl(e.target.value)}
                      placeholder={currentSource?.placeholder}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  )}
                  
                  {onlineSource === 'dropbox' && (
                    <input
                      type="text"
                      value={dropboxUrl}
                      onChange={(e) => setDropboxUrl(e.target.value)}
                      placeholder={currentSource?.placeholder}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  )}
                  
                  {onlineSource === 'github' && (
                    <input
                      type="text"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder={currentSource?.placeholder}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-gray-500 focus:border-transparent"
                    />
                  )}
                  
                  {onlineSource === 's3' && (
                    <input
                      type="text"
                      value={s3Url}
                      onChange={(e) => setS3Url(e.target.value)}
                      placeholder={currentSource?.placeholder}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  )}
                  
                  {onlineSource === 'url' && (
                    <input
                      type="text"
                      value={excelUrl}
                      onChange={(e) => setExcelUrl(e.target.value)}
                      placeholder={currentSource?.placeholder}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  )}
                  
                  <p className="text-xs text-gray-400 mt-1">{currentSource?.description}</p>
                </div>

                {/* Auto-refresh options */}
                <div className="mt-4 flex items-center gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={autoRefresh}
                      onChange={(e) => setAutoRefresh(e.target.checked)}
                      className="rounded text-green-500 focus:ring-green-500"
                    />
                    <span className="text-sm text-gray-700">Auto-refresh data</span>
                  </label>
                  
                  {autoRefresh && (
                    <select
                      value={refreshInterval}
                      onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
                      className="px-2 py-1 border border-gray-300 rounded text-sm"
                    >
                      <option value={60000}>Every 1 minute</option>
                      <option value={300000}>Every 5 minutes</option>
                      <option value={600000}>Every 10 minutes</option>
                      <option value={1800000}>Every 30 minutes</option>
                      <option value={3600000}>Every hour</option>
                    </select>
                  )}
                </div>

                <button
                  onClick={handleUrlUpload}
                  disabled={isUploading || loading}
                  className={`mt-4 w-full ${getButtonColor()} px-4 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-50 transition-all flex items-center justify-center gap-2`}
                >
                  {isUploading || loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Loading...
                    </>
                  ) : (
                    <>
                      <CloudArrowUpIcon className="h-4 w-4" />
                      Load from {currentSource?.name}
                    </>
                  )}
                </button>

                {/* Saved URLs */}
                {savedUrls.length > 0 && (
                  <div className="mt-6">
                    <p className="text-xs font-medium text-gray-500 mb-2 flex items-center">
                      <ClockIcon className="h-3 w-3 mr-1" />
                      RECENT SOURCES
                    </p>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {savedUrls.map((item, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            const url = item.url;
                            const sourceType = item.sourceType;
                            
                            if (sourceType === 'google-sheets' || url.includes('docs.google.com')) {
                              setOnlineSource('googlesheets');
                              setGoogleSheetId(url);
                            } else if (sourceType === 'onedrive' || url.includes('onedrive') || url.includes('sharepoint')) {
                              setOnlineSource('onedrive');
                              setSharePointUrl(url);
                            } else if (sourceType === 'dropbox' || url.includes('dropbox.com')) {
                              setOnlineSource('dropbox');
                              setDropboxUrl(url);
                            } else if (sourceType === 'github' || url.includes('github.com')) {
                              setOnlineSource('github');
                              setGithubUrl(url);
                            } else if (sourceType === 'aws-s3' || url.includes('s3.amazonaws.com')) {
                              setOnlineSource('s3');
                              setS3Url(url);
                            } else {
                              setOnlineSource('url');
                              setExcelUrl(url);
                            }
                            setTimeout(() => handleUrlUpload(), 100);
                          }}
                          className="w-full text-left text-xs bg-gray-50 hover:bg-gray-100 px-3 py-2 rounded-lg mb-1 truncate flex items-center justify-between group"
                        >
                          <span className="truncate flex-1">
                            <span className="text-gray-400 text-[10px] mr-1">{item.sourceType || 'url'}</span>
                            {item.url}
                          </span>
                          <XMarkIcon className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-100" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {/* Data Status Card */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b bg-gradient-to-r from-gray-50 to-gray-100">
              <h2 className="font-semibold text-gray-700 flex items-center">
                <CheckCircleIcon className="h-5 w-5 mr-2 text-green-500" />
                Current Data Status
              </h2>
            </div>
            <div className="p-6">
              {stats.totalMachines > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center p-4 bg-blue-50 rounded-xl">
                      <p className="text-3xl font-bold text-blue-600">{stats.totalMachines}</p>
                      <p className="text-xs text-gray-500 mt-1">Machines</p>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-xl">
                      <p className="text-3xl font-bold text-green-600">{stats.totalCapacity}</p>
                      <p className="text-xs text-gray-500 mt-1">Capacity Records</p>
                    </div>
                    <div className="text-center p-4 bg-red-50 rounded-xl">
                      <p className="text-3xl font-bold text-red-600">{stats.totalDowntime}</p>
                      <p className="text-xs text-gray-500 mt-1">Downtime Events</p>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-xl">
                      <p className="text-3xl font-bold text-purple-600">
                        {stats.hasAttendance ? '✓' : '✗'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Attendance Data</p>
                    </div>
                  </div>

                  {excelData.otif && excelData.otif.overallOTIF > 0 && (
                    <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <p className="text-sm font-medium text-yellow-800">OTIF Performance</p>
                      <p className="text-lg font-bold text-yellow-700">{excelData.otif.overallOTIF.toFixed(1)}%</p>
                      <p className="text-xs text-yellow-600">Overall OTIF Rate</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-8">
                  <ExclamationTriangleIcon className="h-12 w-12 text-yellow-400 mx-auto mb-3" />
                  <p className="text-gray-500">No data loaded yet</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Upload an Excel file or load from online source to get started
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Actions Card */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b bg-gray-50">
              <h2 className="font-semibold text-gray-700">Actions</h2>
            </div>
            <div className="p-6">
              <button
                onClick={handleRefresh}
                disabled={loading || isUploading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center space-x-2 disabled:opacity-50 transition-all"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Refreshing...</span>
                  </>
                ) : (
                  <>
                    <ArrowPathIcon className="h-4 w-4" />
                    <span>Refresh Data</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Data Source Info */}
          {dataSource.type !== 'none' && (
            <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl p-4 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircleIcon className="h-4 w-4 text-green-600" />
                <p className="text-xs font-medium text-gray-600">Current Data Source</p>
              </div>
              <p className="text-sm font-semibold text-gray-800 capitalize">{dataSource.type}</p>
              {dataSource.location && (
                <p className="text-xs text-gray-500 truncate mt-1">{dataSource.location}</p>
              )}
              {dataSource.autoRefresh && (
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                  <ArrowPathIcon className="h-3 w-3 animate-spin" />
                  Auto-refresh active
                </p>
              )}
            </div>
          )}

          {/* Last Sync */}
          <div className="bg-gray-50 rounded-xl p-4 text-center">
            <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
              <ClockIcon className="h-4 w-4" />
              <p>Last sync: {formatTime(lastUpdate)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExcelUpload;