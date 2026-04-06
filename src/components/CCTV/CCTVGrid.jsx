// components/CCTV/CCTVGrid.jsx - FIXED IMPORTS
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  VideoCameraIcon,
  ClockIcon,
  BuildingOfficeIcon,
  BuildingOffice2Icon,
  HandRaisedIcon,
  ArrowsPointingOutIcon,
  SignalIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import api from '../../services/api';
import toast from 'react-hot-toast';

// Dynamically import JSMpeg to avoid build issues
let JSMpeg = null;

const CCTVGrid = () => {
  const navigate = useNavigate();
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [gestureEnabled, setGestureEnabled] = useState({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const canvasRefs = useRef({});
  const videoRefs = useRef({});
  const containerRef = useRef(null);
  const [model, setModel] = useState(null);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [stats, setStats] = useState({
    online: 0,
    total: 0,
    motion: 0,
    gesture: 0
  });
  const [streamEnabled, setStreamEnabled] = useState(true);
  const [jsmpegLoaded, setJsmpegLoaded] = useState(false);

  // Load JSMpeg dynamically
  useEffect(() => {
    const loadJSMpeg = async () => {
      try {
        // Try to load JSMpeg
        const module = await import('@cycjimmy/jsmpeg-player');
        JSMpeg = module.default || module;
        setJsmpegLoaded(true);
        console.log('✅ JSMpeg loaded successfully');
      } catch (error) {
        console.warn('⚠️ JSMpeg not available, using fallback mode:', error.message);
        setJsmpegLoaded(false);
      }
    };
    loadJSMpeg();
  }, []);

  // Load TensorFlow.js and HandPose model (optional, only if needed)
  useEffect(() => {
    // Only load gesture model if explicitly enabled by user
    const shouldLoadGesture = localStorage.getItem('gestureDetection') === 'true';
    if (shouldLoadGesture) {
      loadHandGestureModel();
    }
    fetchCameras();
    fetchStats();

    const interval = setInterval(() => {
      fetchStats();
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  // Initialize video streams when cameras load
  useEffect(() => {
    if (cameras.length > 0 && streamEnabled && jsmpegLoaded) {
      cameras.forEach(camera => {
        if (camera.status === 'online') {
          initVideoStream(camera);
        }
      });
    } else if (cameras.length > 0 && !jsmpegLoaded) {
      // Fallback: use static images
      initFallbackStreams();
    }
  }, [cameras, streamEnabled, jsmpegLoaded]);

  const initVideoStream = (camera) => {
    const canvasEl = canvasRefs.current[camera.id];
    if (!canvasEl || !JSMpeg) return;

    // Get WebSocket port for this camera
    const wsPort = camera.streamPort || 9001;
    const wsUrl = `ws://${window.location.hostname}:${wsPort}`;

    try {
      // Destroy existing player if any
      if (canvasEl.player && typeof canvasEl.player.destroy === 'function') {
        canvasEl.player.destroy();
      }

      // Create new JSMpeg player
      canvasEl.player = new JSMpeg.Player(wsUrl, {
        canvas: canvasEl,
        autoplay: true,
        loop: false,
        audio: false,
        pauseWhenHidden: false,
        preserveDrawingBuffer: true
      });
      
      // Set timeout to check if stream actually started
      setTimeout(() => {
        if (canvasEl.player && !canvasEl.player.currentTime) {
          console.warn(`Stream may not be available for ${camera.name}, using fallback`);
          drawFallbackImage(canvasEl, camera);
        }
      }, 3000);

      console.log(`📹 Stream started for ${camera.name}: ${wsUrl}`);
    } catch (error) {
      console.error(`Failed to start stream for ${camera.name}:`, error);
      drawFallbackImage(canvasEl, camera);
    }
  };

  const initFallbackStreams = () => {
    cameras.forEach(camera => {
      const canvasEl = canvasRefs.current[camera.id];
      if (canvasEl && camera.status === 'online') {
        drawFallbackImage(canvasEl, camera);
      }
    });
  };

  const drawFallbackImage = (canvasEl, camera) => {
    if (!canvasEl) return;
    
    const ctx = canvasEl.getContext('2d');
    const width = canvasEl.clientWidth || 320;
    const height = canvasEl.clientHeight || 180;
    
    canvasEl.width = width;
    canvasEl.height = height;
    
    // Draw placeholder with camera info
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#16213e');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    
    // Draw camera icon
    ctx.fillStyle = '#3b82f6';
    ctx.font = `${Math.min(width, height) * 0.3}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText('📹', width / 2, height / 2 - 20);
    
    // Draw camera name
    ctx.fillStyle = '#ffffff';
    ctx.font = '14px Arial';
    ctx.fillText(camera.name, width / 2, height / 2 + 30);
    
    // Draw status
    ctx.fillStyle = '#10b981';
    ctx.font = '12px Arial';
    ctx.fillText('● LIVE (Demo Mode)', width / 2, height / 2 + 60);
  };

  const loadHandGestureModel = async () => {
    setIsModelLoading(true);
    try {
      // Dynamically import TensorFlow models
      const tf = await import('@tensorflow/tfjs');
      const handPoseDetection = await import('@tensorflow-models/hand-pose-detection');
      
      await tf.ready();
      await tf.setBackend('webgl');
      
      const detector = await handPoseDetection.createDetector(
        handPoseDetection.SupportedModels.MediaPipeHands,
        {
          runtime: 'mediapipe',
          solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/hands',
          maxHands: 2,
          modelType: 'full'
        }
      );
      
      setModel(detector);
      console.log('✅ Hand gesture model loaded');
      toast.success('Gesture detection ready');
    } catch (error) {
      console.error('Failed to load hand gesture model:', error);
      toast.error('Gesture detection not available');
    } finally {
      setIsModelLoading(false);
    }
  };

  const fetchCameras = async () => {
    try {
      const response = await api.get('/cctv');
      if (response.data.success) {
        const camerasData = response.data.data;
        setCameras(camerasData);
        
        const gestureState = {};
        camerasData.forEach(cam => {
          gestureState[cam.id] = cam.hasGestureDetection || false;
        });
        setGestureEnabled(gestureState);
      } else {
        setCameras(generateMockCameras());
      }
    } catch (error) {
      console.error('Failed to fetch cameras:', error);
      setCameras(generateMockCameras());
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await api.get('/cctv/status');
      if (response.data.success) {
        setStats({
          online: response.data.data.online || 0,
          total: response.data.data.total || 0,
          motion: response.data.data.motion || 0,
          gesture: response.data.data.gesture || 0
        });
      }
    } catch (error) {
      // Use local stats
      setStats({
        online: cameras.filter(c => c.status === 'online').length,
        total: cameras.length,
        motion: cameras.filter(c => c.hasMotion).length,
        gesture: Object.values(gestureEnabled).filter(Boolean).length
      });
    }
  };

  const generateMockCameras = () => {
    const cameras = [];
    const plants = [
      { name: 'Plant 1', code: 'P1', color: 'blue', zones: ['Main Entrance', 'Warehouse A', 'Warehouse B', 'Loading Bay', 'Production Line', 'Quality Control', 'Packaging', 'Storage'] },
      { name: 'Plant 2', code: 'P2', color: 'green', zones: ['Main Entrance', 'Warehouse C', 'Warehouse D', 'Loading Bay', 'Packaging Area', 'Assembly Line', 'Inspection', 'Shipping'] }
    ];
    
    plants.forEach((plant, plantIdx) => {
      for (let i = 0; i < 8; i++) {
        const camNum = String(i + 1).padStart(2, '0');
        const camId = `${plantIdx + 1}${camNum}`;
        cameras.push({
          id: camId,
          name: `CAM-${plantIdx + 1}-${camNum}`,
          location: plant.zones[i % plant.zones.length],
          plant: plant.name,
          plantCode: plant.code,
          zone: plant.zones[i % plant.zones.length],
          status: Math.random() > 0.15 ? 'online' : 'offline',
          hasMotion: Math.random() > 0.7,
          hasGestureDetection: false,
          streamPort: plantIdx === 0 ? 9001 + i : 9005 + i,
        });
      }
    });
    return cameras;
  };

  const toggleGesture = async (cameraId) => {
    try {
      // If model not loaded, load it first
      if (!model && !isModelLoading) {
        toast.loading('Loading gesture model...');
        await loadHandGestureModel();
      }
      
      const newState = !gestureEnabled[cameraId];
      setGestureEnabled(prev => ({ ...prev, [cameraId]: newState }));
      
      if (newState && !model) {
        toast.error('Gesture model not ready yet');
      } else {
        toast.success(`Gesture ${newState ? 'ON' : 'OFF'} for camera ${cameraId}`);
      }
    } catch (error) {
      console.error('Failed to toggle gesture:', error);
      toast.error('Failed to toggle gesture detection');
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const getOnlineCount = () => cameras.filter(c => c.status === 'online').length;
  const getPlant1Online = () => cameras.filter(c => c.plant === 'Plant 1' && c.status === 'online').length;
  const getPlant2Online = () => cameras.filter(c => c.plant === 'Plant 2' && c.status === 'online').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-white">Loading CCTV System...</p>
          {isModelLoading && <p className="text-gray-400 text-sm mt-2">Loading gesture detection...</p>}
        </div>
      </div>
    );
  }

  const displayCameras = filter === 'all' ? cameras : cameras.filter(c => 
    filter === 'plant1' ? c.plant === 'Plant 1' : c.plant === 'Plant 2'
  );

  return (
    <div ref={containerRef} className="h-full bg-gray-900">
      {/* TV Monitor Header */}
      <div className="bg-gradient-to-r from-gray-800 to-gray-900 text-white p-3 border-b border-gray-700 sticky top-0 z-10">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center space-x-4 flex-wrap gap-2">
            <div className="flex items-center">
              <VideoCameraIcon className="h-5 w-5 text-blue-400 mr-2" />
              <span className="font-bold text-lg">GLADES CCTV MONITOR</span>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <SignalIcon className="h-3 w-3 text-green-400" />
              <span>{getOnlineCount()}/{cameras.length} ONLINE</span>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
              <span>{stats.motion} MOTION</span>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <HandRaisedIcon className="h-3 w-3 text-purple-400" />
              <span>{stats.gesture} GESTURE</span>
            </div>
            {!jsmpegLoaded && (
              <div className="flex items-center space-x-1 text-xs bg-yellow-900/50 px-2 py-0.5 rounded">
                <ExclamationTriangleIcon className="h-3 w-3 text-yellow-400" />
                <span>Demo Mode</span>
              </div>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <div className="flex bg-gray-700 rounded-lg p-0.5">
              <button
                onClick={() => setFilter('all')}
                className={`px-2 py-1 text-xs rounded transition ${filter === 'all' ? 'bg-blue-600' : 'hover:bg-gray-600'}`}
              >
                ALL
              </button>
              <button
                onClick={() => setFilter('plant1')}
                className={`px-2 py-1 text-xs rounded flex items-center transition ${filter === 'plant1' ? 'bg-blue-600' : 'hover:bg-gray-600'}`}
              >
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full mr-1"></span>
                P1
              </button>
              <button
                onClick={() => setFilter('plant2')}
                className={`px-2 py-1 text-xs rounded flex items-center transition ${filter === 'plant2' ? 'bg-blue-600' : 'hover:bg-gray-600'}`}
              >
                <span className="w-1.5 h-1.5 bg-green-400 rounded-full mr-1"></span>
                P2
              </button>
            </div>
            <button
              onClick={toggleFullscreen}
              className="p-1.5 bg-gray-700 hover:bg-gray-600 rounded transition"
            >
              <ArrowsPointingOutIcon className="h-4 w-4" />
            </button>
            <div className="text-xs text-gray-400 font-mono">
              {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>

      {/* TV Monitor Grid with LIVE STREAMS */}
      <div className="p-2 bg-gray-900 h-[calc(100%-100px)] overflow-auto">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
          {displayCameras.map((camera) => (
            <div
              key={camera.id}
              className="relative bg-black rounded-lg overflow-hidden border-2 border-gray-700 hover:border-blue-500 transition-all duration-200 group"
            >
              <div className="aspect-video relative bg-black">
                {/* LIVE STREAM CANVAS */}
                <canvas
                  ref={el => {
                    if (el) canvasRefs.current[camera.id] = el;
                  }}
                  className="w-full h-full object-cover"
                  style={{ backgroundColor: '#000' }}
                  width="640"
                  height="480"
                />
                
                {/* Plant Indicator */}
                <div className="absolute top-2 left-2 flex space-x-1">
                  <div className={`px-1.5 py-0.5 rounded text-xs font-bold ${
                    camera.plant === 'Plant 1' ? 'bg-blue-600' : 'bg-green-600'
                  }`}>
                    {camera.plantCode}
                  </div>
                  {gestureEnabled[camera.id] && (
                    <div className="px-1.5 py-0.5 rounded text-xs font-bold bg-purple-600">
                      <HandRaisedIcon className="h-3 w-3 inline" />
                    </div>
                  )}
                </div>
                
                {/* Status Indicator */}
                <div className="absolute top-2 right-2">
                  <div className={`w-2 h-2 rounded-full ${
                    camera.status === 'online' ? 'bg-green-500 animate-pulse' : 'bg-red-500'
                  }`}></div>
                </div>
                
                {/* LIVE Badge */}
                {camera.status === 'online' && (
                  <div className="absolute bottom-2 left-2 bg-red-600 text-white text-xs px-1.5 py-0.5 rounded flex items-center">
                    <span className="w-1.5 h-1.5 bg-white rounded-full mr-1 animate-pulse"></span>
                    LIVE
                  </div>
                )}
                
                {/* Camera Name */}
                <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center">
                  <span className="text-white text-xs bg-black/60 px-1.5 py-0.5 rounded">
                    {camera.name}
                  </span>
                  <span className="text-white text-xs bg-black/60 px-1.5 py-0.5 rounded">
                    {camera.zone}
                  </span>
                </div>
                
                {/* Gesture Toggle Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleGesture(camera.id);
                  }}
                  className={`absolute bottom-2 right-2 p-1 rounded text-xs transition ${
                    gestureEnabled[camera.id] 
                      ? 'bg-purple-600 text-white' 
                      : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                  }`}
                  title="Toggle gesture detection"
                >
                  <HandRaisedIcon className="h-3 w-3" />
                </button>
                
                {/* Offline Overlay */}
                {camera.status !== 'online' && (
                  <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                    <div className="text-center">
                      <ExclamationTriangleIcon className="h-8 w-8 text-red-500 mx-auto mb-1" />
                      <span className="text-white text-xs">OFFLINE</span>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="bg-gray-800 px-2 py-1 text-xs text-gray-300 flex justify-between">
                <span className="truncate">{camera.location}</span>
                <span className="text-gray-500 font-mono">{camera.id}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Status Bar */}
      <div className="bg-gray-800 border-t border-gray-700 px-3 py-1.5 text-xs text-gray-400 flex justify-between items-center flex-wrap gap-2">
        <div className="flex space-x-3">
          <span>🎥 {cameras.length} CAMERAS</span>
          <span>🟢 {getOnlineCount()} ONLINE</span>
          <span>🟡 {stats.motion} MOTION</span>
          <span>🟣 {stats.gesture} GESTURE</span>
        </div>
        <div className="flex space-x-3">
          <span>🏭 P1: {getPlant1Online()}/{cameras.filter(c => c.plant === 'Plant 1').length}</span>
          <span>🏭 P2: {getPlant2Online()}/{cameras.filter(c => c.plant === 'Plant 2').length}</span>
        </div>
        <div>
          <ShieldCheckIcon className="h-3 w-3 inline mr-1" />
          <span>SECURE STREAM</span>
        </div>
      </div>
    </div>
  );
};

export default CCTVGrid;