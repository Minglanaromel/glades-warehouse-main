// src/routes/cctvRoutes.js
const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');

// Mock CCTV data (replace with actual database later)
const mockCameras = [
  { id: 'CAM-1-01', name: 'Plant 1 - Entrance', plant: 'P1', status: 'online', streamUrl: '/api/cctv/stream/CAM-1-01' },
  { id: 'CAM-1-02', name: 'Plant 1 - Production Area', plant: 'P1', status: 'online', streamUrl: '/api/cctv/stream/CAM-1-02' },
  { id: 'CAM-1-03', name: 'Plant 1 - Warehouse', plant: 'P1', status: 'online', streamUrl: '/api/cctv/stream/CAM-1-03' },
  { id: 'CAM-1-04', name: 'Plant 1 - Packaging', plant: 'P1', status: 'online', streamUrl: '/api/cctv/stream/CAM-1-04' },
  { id: 'CAM-1-05', name: 'Plant 1 - Quality Control', plant: 'P1', status: 'online', streamUrl: '/api/cctv/stream/CAM-1-05' },
  { id: 'CAM-1-06', name: 'Plant 1 - Loading Bay', plant: 'P1', status: 'online', streamUrl: '/api/cctv/stream/CAM-1-06' },
  { id: 'CAM-1-07', name: 'Plant 1 - Admin Building', plant: 'P1', status: 'online', streamUrl: '/api/cctv/stream/CAM-1-07' },
  { id: 'CAM-1-08', name: 'Plant 1 - Parking', plant: 'P1', status: 'offline', streamUrl: null },
  { id: 'CAM-2-01', name: 'Plant 2 - Entrance', plant: 'P2', status: 'online', streamUrl: '/api/cctv/stream/CAM-2-01' },
  { id: 'CAM-2-02', name: 'Plant 2 - Production Area', plant: 'P2', status: 'online', streamUrl: '/api/cctv/stream/CAM-2-02' },
  { id: 'CAM-2-03', name: 'Plant 2 - Warehouse', plant: 'P2', status: 'online', streamUrl: '/api/cctv/stream/CAM-2-03' },
  { id: 'CAM-2-04', name: 'Plant 2 - Packaging', plant: 'P2', status: 'online', streamUrl: '/api/cctv/stream/CAM-2-04' },
  { id: 'CAM-2-05', name: 'Plant 2 - Quality Control', plant: 'P2', status: 'online', streamUrl: '/api/cctv/stream/CAM-2-05' },
  { id: 'CAM-2-06', name: 'Plant 2 - Loading Bay', plant: 'P2', status: 'online', streamUrl: '/api/cctv/stream/CAM-2-06' },
  { id: 'CAM-2-07', name: 'Plant 2 - Admin Building', plant: 'P2', status: 'online', streamUrl: '/api/cctv/stream/CAM-2-07' },
  { id: 'CAM-2-08', name: 'Plant 2 - Parking', plant: 'P2', status: 'offline', streamUrl: null }
];

// All routes require authentication
router.use(protect);

/**
 * GET /api/cctv
 * Get all cameras
 */
router.get('/', async (req, res) => {
  try {
    const { plant, status } = req.query;
    let cameras = [...mockCameras];
    
    if (plant && plant !== 'all') {
      cameras = cameras.filter(c => c.plant === plant);
    }
    
    if (status && status !== 'all') {
      cameras = cameras.filter(c => c.status === status);
    }
    
    const stats = {
      total: cameras.length,
      online: cameras.filter(c => c.status === 'online').length,
      offline: cameras.filter(c => c.status === 'offline').length,
      byPlant: {
        P1: cameras.filter(c => c.plant === 'P1').length,
        P2: cameras.filter(c => c.plant === 'P2').length
      }
    };
    
    res.json({
      success: true,
      data: cameras,
      stats
    });
  } catch (error) {
    console.error('Error fetching cameras:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/cctv/status
 * Get CCTV system status
 */
router.get('/status', async (req, res) => {
  try {
    const online = mockCameras.filter(c => c.status === 'online').length;
    const total = mockCameras.length;
    
    res.json({
      success: true,
      data: {
        total,
        online,
        offline: total - online,
        availability: ((online / total) * 100).toFixed(1),
        lastCheck: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error fetching CCTV status:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/cctv/gesture/stats
 * Get gesture detection statistics
 */
router.get('/gesture/stats', async (req, res) => {
  try {
    // Mock gesture stats (replace with actual data)
    res.json({
      success: true,
      data: {
        totalDetections: 0,
        activeGestures: 0,
        lastDetection: null,
        gesturesByType: {
          wave: 0,
          pointing: 0,
          thumbsUp: 0,
          other: 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching gesture stats:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/cctv/stream/:cameraId
 * Get stream URL for specific camera
 */
router.get('/stream/:cameraId', async (req, res) => {
  try {
    const { cameraId } = req.params;
    const camera = mockCameras.find(c => c.id === cameraId);
    
    if (!camera) {
      return res.status(404).json({ success: false, message: 'Camera not found' });
    }
    
    // For demo purposes, return a placeholder stream
    // In production, this would return an actual video stream URL
    res.json({
      success: true,
      data: {
        cameraId: camera.id,
        name: camera.name,
        streamUrl: camera.status === 'online' 
          ? `https://placehold.co/640x480/1a1a2e/white?text=${encodeURIComponent(camera.name)}`
          : null,
        status: camera.status
      }
    });
  } catch (error) {
    console.error('Error getting stream:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/cctv/recordings
 * Get recorded footage (mock)
 */
router.post('/recordings', async (req, res) => {
  try {
    const { cameraId, startDate, endDate } = req.body;
    
    // Mock response
    res.json({
      success: true,
      data: {
        recordings: [],
        message: 'No recordings found for the selected period'
      }
    });
  } catch (error) {
    console.error('Error fetching recordings:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;