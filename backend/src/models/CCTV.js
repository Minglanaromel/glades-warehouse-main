// models/CCTV.js
const fs = require('fs');
const path = require('path');

const CCTV_FILE = path.join(__dirname, '../data/cctv.json');

class CCTV {
  static findAll() {
    if (!fs.existsSync(CCTV_FILE)) {
      return [];
    }
    const data = fs.readFileSync(CCTV_FILE, 'utf8');
    return JSON.parse(data);
  }

  static save(cameras) {
    fs.writeFileSync(CCTV_FILE, JSON.stringify(cameras, null, 2));
  }

  static create(cameraData) {
    const cameras = this.findAll();
    const newCamera = {
      id: Date.now().toString(),
      name: cameraData.name,
      url: cameraData.url,
      location: cameraData.location,
      type: cameraData.type || 'ip_camera',
      status: cameraData.status || 'active',
      streamUrl: cameraData.streamUrl || cameraData.url,
      thumbnail: cameraData.thumbnail || null,
      isActive: true,
      hasGestureDetection: cameraData.hasGestureDetection || false,
      gestureSettings: {
        enabled: false,
        models: ['hand_landmarks', 'gesture_recognition'],
        confidence: 0.7,
        actions: {
          wave: { action: 'alert', message: 'Wave detected' },
          thumbs_up: { action: 'command', command: 'start_recording' },
          peace: { action: 'snapshot', save: true },
          fist: { action: 'alert', priority: 'high' },
          pointing: { action: 'focus', area: 'center' }
        }
      },
      recordingSettings: {
        enabled: false,
        motionDetection: true,
        gestureTrigger: false,
        retentionDays: 7
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    cameras.push(newCamera);
    this.save(cameras);
    return newCamera;
  }

  static findById(id) {
    const cameras = this.findAll();
    return cameras.find(c => c.id === id);
  }

  static update(id, updateData) {
    const cameras = this.findAll();
    const index = cameras.findIndex(c => c.id === id);
    
    if (index === -1) {
      throw new Error('Camera not found');
    }
    
    cameras[index] = { 
      ...cameras[index], 
      ...updateData, 
      updatedAt: new Date().toISOString() 
    };
    this.save(cameras);
    return cameras[index];
  }

  static delete(id) {
    const cameras = this.findAll();
    const filteredCameras = cameras.filter(c => c.id !== id);
    this.save(filteredCameras);
    return true;
  }

  static findByLocation(location) {
    const cameras = this.findAll();
    return cameras.filter(c => c.location === location);
  }

  static getActive() {
    const cameras = this.findAll();
    return cameras.filter(c => c.isActive);
  }

  static updateGestureSettings(id, gestureSettings) {
    const cameras = this.findAll();
    const index = cameras.findIndex(c => c.id === id);
    
    if (index === -1) {
      throw new Error('Camera not found');
    }
    
    cameras[index].gestureSettings = { ...cameras[index].gestureSettings, ...gestureSettings };
    cameras[index].updatedAt = new Date().toISOString();
    this.save(cameras);
    return cameras[index];
  }

  static logGesture(cameraId, gesture, confidence, imageData) {
    const logFile = path.join(__dirname, '../data/gesture_logs.json');
    let logs = [];
    
    if (fs.existsSync(logFile)) {
      const data = fs.readFileSync(logFile, 'utf8');
      logs = JSON.parse(data);
    }
    
    logs.push({
      id: Date.now().toString(),
      cameraId,
      gesture,
      confidence,
      timestamp: new Date().toISOString(),
      imageData: imageData || null,
      processed: false
    });
    
    // Keep only last 1000 logs
    if (logs.length > 1000) {
      logs = logs.slice(-1000);
    }
    
    fs.writeFileSync(logFile, JSON.stringify(logs, null, 2));
    return logs[logs.length - 1];
  }

  static getGestureLogs(cameraId = null, limit = 100) {
    const logFile = path.join(__dirname, '../data/gesture_logs.json');
    
    if (!fs.existsSync(logFile)) {
      return [];
    }
    
    const data = fs.readFileSync(logFile, 'utf8');
    let logs = JSON.parse(data);
    
    if (cameraId) {
      logs = logs.filter(l => l.cameraId === cameraId);
    }
    
    return logs.slice(-limit).reverse();
  }
}

module.exports = CCTV;