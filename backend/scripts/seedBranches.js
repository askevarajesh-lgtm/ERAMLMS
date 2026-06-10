const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config({ path: __dirname + '/../.env' });

async function seedBranches() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to DB');

    const users = await User.find({ role: { $ne: 'super_admin' } });
    let count = 0;
    
    for (const user of users) {
      // Alternate between Branch 1 and Branch 2
      const isBranch1 = count % 2 === 0;
      const companyId = isBranch1 ? 'branch-1-id' : 'branch-2-id';
      const companyName = isBranch1 ? 'Branch 1' : 'Branch 2';
      
      user.companyId = companyId;
      user.companyName = companyName;
      if (user.role === 'student') user.role = 'employee';
      if (user.role === 'teacher') user.role = 'instructor';
      await user.save();
      count++;
    }
    
    console.log(`Successfully assigned ${count} users to Branch 1 and Branch 2.`);
    mongoose.connection.close();
  } catch (error) {
    console.error('Error seeding branches:', error);
    process.exit(1);
  }
}

seedBranches();
