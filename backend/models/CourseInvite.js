const mongoose = require('mongoose');

const courseInviteSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  otp: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'used'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 604800 // 7 days in seconds
  },
  dueDate: {
    type: Date
  },
  bundleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CourseBundle'
  }
});

const CourseInvite = mongoose.model('CourseInvite', courseInviteSchema);
module.exports = CourseInvite;
