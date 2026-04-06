// controllers/cctvController.js
const CCTV = require('../models/CCTV');
const { getIO } = require('../utils/websocket');

// Existing functions
const getCameras = async (req, res) => {
  try {
    const cameras = CCTV.findAll();
    res.json({ success: true, data: cameras });
  } catch (error) {
    console.error('Error fetching cameras:', error);
    res.status(500).json({ success: false, message: 'Error fetching cameras' });
  }
};

const getCameraById = async (req, res) => {
  try {
    const camera = CCTV.findById(req.params.id);
    if (!camera) {
      return res.status(404).json({ success: false, message: 'Camera not found' });
    }
    res.json({ success: true, data: camera });
  } catch (error) {
    console.error('Error fetching camera:', error);
    res.status(500).json({ success: false, message: 'Error fetching camera' });
  }
};

const createCamera = async (req, res) => {
  try {
    const { name, url, location, status, streamUrl, hasGestureDetection } = req.body;
    
    if (!name || !url) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide name and URL' 
      });
    }
    
    const camera = CCTV.create({
      name,
      url,
      location: location || '',
      status: status || 'active',
      streamUrl: streamUrl || url,
      hasGestureDetection: hasGestureDetection || false
    });
    
    res.status(201).json({ success: true, data: camera });
  } catch (error) {
    console.error('Error creating camera:', error);
    res.status(500).json({ success: false, message: 'Error creating camera' });
  }
};

const updateCamera = async (req, res) => {
  try {
    const camera = CCTV.update(req.params.id, req.body);
    res.json({ success: true, data: camera });
  } catch (error) {
    console.error('Error updating camera:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteCamera = async (req, res) => {
  try {
    CCTV.delete(req.params.id);
    res.json({ success: true, message: 'Camera deleted successfully' });
  } catch (error) {
    console.error('Error deleting camera:', error);
    res.status(500).json({ success: false, message: 'Error deleting camera' });
  }
};

const getCameraStream = async (req, res) => {
  try {
    const camera = CCTV.findById(req.params.id);
    if (!camera) {
      return res.status(404).json({ success: false, message: 'Camera not found' });
    }
    res.json({ success: true, data: { streamUrl: camera.streamUrl || camera.url } });
  } catch (error) {
    console.error('Error getting stream:', error);
    res.status(500).json({ success: false, message: 'Error getting stream' });
  }
};

const toggleCamera = async (req, res) => {
  try {
    const camera = CCTV.findById(req.params.id);
    if (!camera) {
      return res.status(404).json({ success: false, message: 'Camera not found' });
    }
    
    const updated = CCTV.update(req.params.id, { 
      isActive: !camera.isActive,
      status: !camera.isActive ? 'active' : 'inactive'
    });
    
    res.json({ 
      success: true, 
      data: updated,
      message: `Camera ${updated.isActive ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Error toggling camera:', error);
    res.status(500).json({ success: false, message: 'Error toggling camera' });
  }
};

const getCameraStatus = async (req, res) => {
  try {
    const cameras = CCTV.findAll();
    const stats = {
      total: cameras.length,
      active: cameras.filter(c => c.isActive).length,
      inactive: cameras.filter(c => !c.isActive).length,
      withGestureDetection: cameras.filter(c => c.hasGestureDetection).length,
      byLocation: {}
    };
    
    cameras.forEach(camera => {
      const location = camera.location || 'Unknown';
      stats.byLocation[location] = (stats.byLocation[location] || 0) + 1;
    });
    
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error getting camera status:', error);
    res.status(500).json({ success: false, message: 'Error getting camera status' });
  }
};

// ============ NEW HAND GESTURE FUNCTIONS ============

// Update gesture settings for a camera
const updateGestureSettings = async (req, res) => {
  try {
    const { id } = req.params;
    const { enabled, confidence, actions } = req.body;
    
    const camera = CCTV.findById(id);
    if (!camera) {
      return res.status(404).json({ success: false, message: 'Camera not found' });
    }
    
    const gestureSettings = {
      enabled: enabled !== undefined ? enabled : camera.gestureSettings?.enabled,
      confidence: confidence || camera.gestureSettings?.confidence || 0.7,
      actions: actions || camera.gestureSettings?.actions
    };
    
    const updated = CCTV.updateGestureSettings(id, gestureSettings);
    
    // Broadcast via WebSocket
    const io = getIO();
    if (io) {
      io.to(`camera_${id}`).emit('gesture_settings_updated', {
        type: 'GESTURE_SETTINGS_UPDATED',
        cameraId: id,
        settings: gestureSettings
      });
    }
    
    res.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating gesture settings:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Receive gesture detection from frontend
const receiveGesture = async (req, res) => {
  try {
    const { id } = req.params;
    const { gesture, confidence, imageData, timestamp } = req.body;
    
    const camera = CCTV.findById(id);
    if (!camera) {
      return res.status(404).json({ success: false, message: 'Camera not found' });
    }
    
    // Log the gesture
    const log = CCTV.logGesture(id, gesture, confidence, imageData);
    
    // Get action for this gesture
    const actionConfig = camera.gestureSettings?.actions?.[gesture];
    let action = null;
    
    if (actionConfig) {
      action = actionConfig.action;
      
      // Execute action based on type
      if (action === 'alert') {
        const io = getIO();
        if (io) {
          io.to(`camera_${id}`).emit('gesture_alert', {
            type: 'GESTURE_ALERT',
            cameraId: id,
            cameraName: camera.name,
            gesture,
            confidence,
            message: actionConfig.message || `${gesture} detected`,
            priority: actionConfig.priority || 'medium',
            timestamp: timestamp || new Date().toISOString()
          });
        }
      }
      
      if (action === 'snapshot' && actionConfig.save) {
        // Save snapshot logic here
        console.log(`Snapshot saved from camera ${id}`);
      }
      
      if (action === 'command') {
        console.log(`Command executed: ${actionConfig.command}`);
      }
    }
    
    res.json({ 
      success: true, 
      data: { log, action, confidence },
      message: `Gesture ${gesture} received`
    });
  } catch (error) {
    console.error('Error receiving gesture:', error);
    res.status(500).json({ success: false, message: 'Error processing gesture' });
  }
};

// Get gesture logs
const getGestureLogs = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 100 } = req.query;
    
    const logs = CCTV.getGestureLogs(id, parseInt(limit));
    
    res.json({ success: true, data: logs });
  } catch (error) {
    console.error('Error fetching gesture logs:', error);
    res.status(500).json({ success: false, message: 'Error fetching gesture logs' });
  }
};

// Enable/disable gesture detection for a camera
const toggleGestureDetection = async (req, res) => {
  try {
    const { id } = req.params;
    const { enabled } = req.body;
    
    const camera = CCTV.findById(id);
    if (!camera) {
      return res.status(404).json({ success: false, message: 'Camera not found' });
    }
    
    const updated = CCTV.update(id, { 
      hasGestureDetection: enabled,
      'gestureSettings.enabled': enabled
    });
    
    // Broadcast via WebSocket
    const io = getIO();
    if (io) {
      io.to(`camera_${id}`).emit('gesture_toggled', {
        type: 'GESTURE_TOGGLED',
        cameraId: id,
        enabled
      });
    }
    
    res.json({ 
      success: true, 
      data: updated,
      message: `Gesture detection ${enabled ? 'enabled' : 'disabled'}`
    });
  } catch (error) {
    console.error('Error toggling gesture detection:', error);
    res.status(500).json({ success: false, message: 'Error toggling gesture detection' });
  }
};

// Get gesture statistics
const getGestureStats = async (req, res) => {
  try {
    const logs = CCTV.getGestureLogs(null, 1000);
    
    const stats = {
      total: logs.length,
      byGesture: {},
      last24Hours: 0,
      last7Days: 0
    };
    
    const now = new Date();
    const last24h = new Date(now - 24 * 60 * 60 * 1000);
    const last7d = new Date(now - 7 * 24 * 60 * 60 * 1000);
    
    logs.forEach(log => {
      // Count by gesture
      stats.byGesture[log.gesture] = (stats.byGesture[log.gesture] || 0) + 1;
      
      const logDate = new Date(log.timestamp);
      if (logDate >= last24h) stats.last24Hours++;
      if (logDate >= last7d) stats.last7Days++;
    });
    
    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('Error fetching gesture stats:', error);
    res.status(500).json({ success: false, message: 'Error fetching gesture stats' });
  }
};

module.exports = {
  getCameras,
  getCameraById,
  createCamera,
  updateCamera,
  deleteCamera,
  getCameraStream,
  toggleCamera,
  getCameraStatus,
  updateGestureSettings,
  receiveGesture,
  getGestureLogs,
  toggleGestureDetection,
  getGestureStats
};