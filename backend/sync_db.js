const mongoose = require('mongoose');
const syncService = require('./services/sync.service');
require('dotenv').config();

const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elearning';

const run = async () => {
  try {
    await mongoose.connect(mongoURI);
    console.log('Connected to DB for manual synchronization...');
    const result = await syncService.syncWithHCM();
    console.log('Sync result:', result);
    process.exit(0);
  } catch (err) {
    console.error('Sync failed:', err);
    process.exit(1);
  }
};

run();
