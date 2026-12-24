const mongoose = require('mongoose');

const emailLogSchema = new mongoose.Schema({
  to: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  subject: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['sso', 'forgot-password', 'course-invite', 'course-assigned', 'bundle-assigned'],
    required: true
  },
  otp: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 86400 // Expire in 24 hours to keep it clean
  }
});

const EmailLog = mongoose.model('EmailLog', emailLogSchema);
module.exports = EmailLog;
