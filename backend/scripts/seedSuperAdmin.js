const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

const seedSuperAdmin = async () => {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('Connected.');

    const email = 'superadmin@skillup.com'; // Default email
    const password = 'SuperAdmin!123'; // Default password

    // Check if it already exists
    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`[!] SuperAdmin account (${email}) already exists. Exiting.`);
      process.exit(0);
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create the bypass user
    const superAdmin = new User({
      fullName: 'System SuperAdmin',
      email: email,
      password: hashedPassword,
      role: 'super_admin',
      lmsStatus: 'active',
      isSuperAdminBypass: true, // Crucial: allows local login bypass
      department: 'IT',
      companyId: null // Global
    });

    await superAdmin.save();
    console.log('\n✅ SuperAdmin account created successfully!');
    console.log('--------------------------------------------------');
    console.log(`Email:    ${email}`);
    console.log(`Password: ${password}`);
    console.log('--------------------------------------------------');
    console.log('Please log in and change this password immediately.');

    process.exit(0);
  } catch (err) {
    console.error('Error seeding SuperAdmin:', err);
    process.exit(1);
  }
};

seedSuperAdmin();
