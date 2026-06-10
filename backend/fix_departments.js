const mongoose = require('mongoose');
const User = require('./models/User');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elearning').then(async () => {
  const result = await User.updateMany(
    { department: 'Global Operations' },
    { $set: { department: 'Global' } }
  );
  console.log('Updated', result.modifiedCount, 'users from "Global Operations" to "Global"');
  process.exit(0);
}).catch(e => { console.error(e); process.exit(1); });
