// src/config/database.js - FIXED VERSION
const { Sequelize } = require('sequelize');
const {
  DB_DATABASE,
  DB_USERNAME,
  DB_PASSWORD,
  DB_HOST,
  DB_PORT,
  NODE_ENV
} = require('./env');

console.log('='.repeat(50));
console.log('📊 DATABASE CONFIGURATION');
console.log('='.repeat(50));
console.log(`   Environment: ${NODE_ENV}`);
console.log(`   Host: ${DB_HOST}`);
console.log(`   Port: ${DB_PORT}`);
console.log(`   Database: ${DB_DATABASE}`);
console.log(`   User: ${DB_USERNAME}`);
console.log('='.repeat(50));

// Create Sequelize instance with additional options
const sequelize = new Sequelize(DB_DATABASE, DB_USERNAME, DB_PASSWORD, {
  host: DB_HOST,
  port: DB_PORT,
  dialect: 'mysql',
  logging: NODE_ENV === 'development' ? (msg) => console.log(`📝 SQL: ${msg}`) : false,
  pool: {
    max: 10, // Increased from 5 for better performance
    min: 0,
    acquire: 60000, // Increased timeout for large queries
    idle: 10000,
    evict: 1000 // Remove idle connections faster
  },
  dialectOptions: {
    connectTimeout: 60000, // 60 seconds connection timeout
    // For MariaDB/MySQL specific options
    timezone: '+08:00' // Philippine Time Zone
  },
  retry: {
    max: 3, // Retry failed connections 3 times
    match: [
      /SequelizeConnectionError/,
      /SequelizeConnectionRefusedError/,
      /SequelizeHostNotFoundError/,
      /SequelizeHostNotReachableError/,
      /SequelizeInvalidConnectionError/,
      /SequelizeConnectionTimedOutError/
    ]
  }
});

// Test connection function
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection test: SUCCESS');
    
    // Get database version
    const [result] = await sequelize.query('SELECT VERSION() as version');
    console.log(`📦 Database Version: ${result[0]?.version || 'Unknown'}`);
    
    return true;
  } catch (error) {
    console.error('❌ Database connection test: FAILED');
    console.error(`   Error: ${error.message}`);
    return false;
  }
};

// Connect to database function
const connectDB = async () => {
  try {
    console.log('🔄 Connecting to database...');
    
    // Authenticate connection
    await sequelize.authenticate();
    console.log('✅✅✅ Database connected successfully! ✅✅✅');
    
    // Test connection and get version
    await testConnection();
    
    // Sync all models in development only
    if (NODE_ENV === 'development') {
      console.log('🔄 Syncing database models (development mode)...');
      await sequelize.sync({ alter: true });
      console.log('✅ Database models synced');
    } else if (NODE_ENV === 'production') {
      // In production, only sync if needed (use migrations instead)
      console.log('⚠️ Production mode: Use migrations instead of sync');
      // await sequelize.sync(); // Uncomment if needed
    }
    
    console.log('='.repeat(50));
    console.log('🎉 DATABASE READY!');
    console.log('='.repeat(50));
    
    return sequelize;
  } catch (error) {
    console.error('='.repeat(50));
    console.error('❌❌❌ DATABASE CONNECTION FAILED! ❌❌❌');
    console.error('='.repeat(50));
    console.error(`Error: ${error.message}`);
    console.error(`Code: ${error.code || 'N/A'}`);
    console.error(`Errno: ${error.errno || 'N/A'}`);
    console.error('='.repeat(50));
    
    // Provide helpful suggestions
    console.log('\n💡 TROUBLESHOOTING TIPS:');
    console.log('1. Make sure XAMPP/MAMP is running');
    console.log('2. Check if MySQL/MariaDB service is started');
    console.log('3. Verify credentials in .env file');
    console.log('4. Check if database exists: CREATE DATABASE ' + DB_DATABASE);
    console.log('5. Check if user has privileges');
    console.log('6. Try running: mysql -u ' + DB_USERNAME + ' -p -h ' + DB_HOST + ' -P ' + DB_PORT);
    console.log('='.repeat(50));
    
    // Don't exit in development to allow for debugging
    if (NODE_ENV === 'production') {
      process.exit(1);
    } else {
      console.log('⚠️ Continuing in development mode despite DB error...');
      return sequelize;
    }
  }
};

// Graceful shutdown
const closeDB = async () => {
  try {
    await sequelize.close();
    console.log('📴 Database connection closed');
  } catch (error) {
    console.error('❌ Error closing database:', error.message);
  }
};

// Handle process termination
process.on('SIGINT', async () => {
  await closeDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await closeDB();
  process.exit(0);
});

module.exports = { 
  sequelize, 
  connectDB, 
  testConnection,
  closeDB 
};