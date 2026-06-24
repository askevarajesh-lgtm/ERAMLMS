const mongoose = require('mongoose');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const User = require('../models/User');
  const Branch = require('../models/Branch');
  const Course = require('../models/Course');
  
  await Branch.deleteMany({});
  console.log('Dropped all branches');
  
  await User.updateMany({ companyName: 'Branch 1' }, { $set: { companyId: 'BR-001', companyName: 'BR-001' } });
  await User.updateMany({ companyName: 'Branch 2' }, { $set: { companyId: 'BR-002', companyName: 'BR-002' } });
  
  // also update any legacy companyId that had branch-1-id
  await User.updateMany({ companyId: 'branch-1-id' }, { $set: { companyId: 'BR-001', companyName: 'BR-001' } });
  await User.updateMany({ companyId: 'branch-2-id' }, { $set: { companyId: 'BR-002', companyName: 'BR-002' } });

  // Update courses that might be assigned to branch-1-id
  await Course.updateMany({ companyId: 'branch-1-id' }, { $set: { companyId: 'BR-001' } });
  await Course.updateMany({ companyId: 'branch-2-id' }, { $set: { companyId: 'BR-002' } });
  
  await Branch.create([{name: 'BR-001'}, {name: 'BR-002'}]);
  console.log('Migrated existing users and created new branches BR-001 and BR-002.');
  
  process.exit(0);
});
