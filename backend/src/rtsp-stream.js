// backend/src/rtsp-stream.js
const Stream = require('node-rtsp-stream');

// CCTV Camera Configuration
// Palitan ang mga RTSP URLs ng actual camera streams
const cameras = [
  {
    id: 'P1-01',
    name: 'Main Entrance',
    plant: 'Plant 1',
    location: 'Main Gate',
    url: process.env.CCTV_PLANT1_ENTRANCE || 'rtsp://admin:12345@192.168.1.100:554/stream',
    wsPort: 9001,
    enabled: true
  },
  {
    id: 'P1-02',
    name: 'Warehouse A',
    plant: 'Plant 1',
    location: 'Storage Area',
    url: process.env.CCTV_PLANT1_WAREHOUSE || 'rtsp://admin:12345@192.168.1.101:554/stream',
    wsPort: 9002,
    enabled: true
  },
  {
    id: 'P1-03',
    name: 'Loading Bay',
    plant: 'Plant 1',
    location: 'Dock Area',
    url: process.env.CCTV_PLANT1_LOADING || 'rtsp://admin:12345@192.168.1.102:554/stream',
    wsPort: 9003,
    enabled: true
  },
  {
    id: 'P1-04',
    name: 'Production Line',
    plant: 'Plant 1',
    location: 'Factory Floor',
    url: process.env.CCTV_PLANT1_PRODUCTION || 'rtsp://admin:12345@192.168.1.103:554/stream',
    wsPort: 9004,
    enabled: true
  },
  {
    id: 'P2-01',
    name: 'Main Entrance',
    plant: 'Plant 2',
    location: 'Main Gate',
    url: process.env.CCTV_PLANT2_ENTRANCE || 'rtsp://admin:12345@192.168.1.200:554/stream',
    wsPort: 9005,
    enabled: true
  },
  {
    id: 'P2-02',
    name: 'Warehouse B',
    plant: 'Plant 2',
    location: 'Storage Area',
    url: process.env.CCTV_PLANT2_WAREHOUSE || 'rtsp://admin:12345@192.168.1.201:554/stream',
    wsPort: 9006,
    enabled: true
  },
  {
    id: 'P2-03',
    name: 'Packaging Area',
    plant: 'Plant 2',
    location: 'Packaging Line',
    url: process.env.CCTV_PLANT2_PACKAGING || 'rtsp://admin:12345@192.168.1.202:554/stream',
    wsPort: 9007,
    enabled: true
  },
  {
    id: 'P2-04',
    name: 'Security Gate',
    plant: 'Plant 2',
    location: 'Exit Gate',
    url: process.env.CCTV_PLANT2_SECURITY || 'rtsp://admin:12345@192.168.1.203:554/stream',
    wsPort: 9008,
    enabled: true
  }
];

// Start streams for enabled cameras
const activeStreams = [];

cameras.forEach(camera => {
  if (!camera.enabled) {
    console.log(`⏭️ Skipping ${camera.name} (disabled)`);
    return;
  }

  try {
    const stream = new Stream({
      name: `${camera.plant} - ${camera.name}`,
      streamUrl: camera.url,
      wsPort: camera.wsPort,
      ffmpegOptions: {
        '-stats': '',
        '-r': 25,           // frame rate
        '-s': '1280x720',   // resolution
        '-b:v': '800k',     // bitrate
        '-f': 'mpegts',     // format
        '-codec:v': 'mpeg1video',
        '-bf': '0',
        '-an': ''           // no audio
      }
    });
    
    activeStreams.push({
      ...camera,
      stream
    });
    
    console.log(`✅ Stream started: ${camera.plant} - ${camera.name}`);
    console.log(`   📹 URL: ws://localhost:${camera.wsPort}`);
    console.log(`   🎯 RTSP: ${camera.url.replace(/rtsp:\/\/[^@]+@/, 'rtsp://***:***@')}`);
    
  } catch (error) {
    console.error(`❌ Failed to start stream for ${camera.name}:`, error.message);
  }
});

// Display summary
console.log('\n' + '='.repeat(50));
console.log(`🎥 RTSP Streaming Server Running`);
console.log(`📡 Active streams: ${activeStreams.length}/${cameras.length}`);
console.log('='.repeat(50));

activeStreams.forEach(stream => {
  console.log(`🔴 ${stream.plant} - ${stream.name}: ws://localhost:${stream.wsPort}`);
});

console.log('\n💡 Connect using JSMpeg player in browser');
console.log('📖 Example: new JSMpeg.Player("ws://localhost:9001", {canvas: element})');

module.exports = { activeStreams };