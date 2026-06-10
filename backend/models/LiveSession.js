const mongoose = require('mongoose');

const liveSessionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  meetingLink: {
    type: String,
    required: true
  },
  scheduledAt: {
    type: Date,
    required: true
  },
  duration: {
    type: Number, // in minutes
    default: 60
  },
  hostName: {
    type: String,
    required: true
  },
  hostId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetSector: {
    type: String,
    enum: ['Global', 'IT', 'Finance', 'Workforce'],
    default: 'Global'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const LiveSession = mongoose.model('LiveSession', liveSessionSchema);
module.exports = LiveSession;
