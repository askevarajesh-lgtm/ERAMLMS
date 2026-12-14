const mongoose = require('mongoose');
const Course = require('./models/Course');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  console.log('Connected to DB');
  const courses = await Course.find().sort({ updatedAt: -1 }).limit(3);
  for (const course of courses) {
    if (course.sections && course.sections.length > 0) {
      console.log(`\n=== Course: ${course.title} === (Updated: ${course.updatedAt})`);
      course.sections.forEach((s, idx) => {
        console.log(`[${idx}] Title: ${s.title} | Type: ${s.type} | isVideoUpload: ${s.isVideoUpload} | Content: ${s.content}`);
      });
    }
  }
  process.exit();
}).catch(console.error);
