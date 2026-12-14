const mongoose = require('mongoose');
const User = require('./models/User');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');
const CourseInvite = require('./models/CourseInvite');
require('dotenv').config();

const test = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/e-learning');
    console.log('Connected to DB');

    const email = "diana.i@skillup.com";
    const courseId = "6a08cf24c031588de7780915"; // Advanced Financial Reporting
    const dueDate = new Date();

    const userTarget = await User.findOne({ email: email.toLowerCase().trim() });
    console.log('Found UserTarget:', userTarget ? userTarget._id : 'NULL');

    if (userTarget) {
      const existingEnrollment = await Enrollment.findOne({ userId: userTarget._id, courseId: courseId });
      console.log('Existing Enrollment:', existingEnrollment ? existingEnrollment._id : 'NONE');
      if (existingEnrollment) {
        existingEnrollment.dueDate = dueDate;
        await existingEnrollment.save();
        console.log('Updated existing enrollment');
      } else {
        const newEnrollment = new Enrollment({
          userId: userTarget._id,
          courseId: courseId,
          status: 'Not Started',
          progress: 0,
          completedSections: [],
          dueDate: dueDate
        });
        await newEnrollment.save();
        console.log('Created new enrollment:', newEnrollment._id);
      }
    }

    process.exit(0);
  } catch (err) {
    console.error('Error during test:', err);
    process.exit(1);
  }
};

test();
