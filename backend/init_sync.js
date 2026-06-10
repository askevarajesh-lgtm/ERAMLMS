const { connection } = require('./db');
const { syncWithHCM } = require('./services/sync.service');
require('dotenv').config();

const runInitSync = async () => {
  try {
    await connection;
    console.log('Connected to Database for Initial Sync');
    
    const result = await syncWithHCM();
    console.log('Sync Result:', result);
    
    process.exit(0);
  } catch (error) {
    console.error('Init Sync Error:', error);
    process.exit(1);
  }
};

runInitSync();
