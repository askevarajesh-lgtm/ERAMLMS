const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  type: {
    type: String,
    enum: ['video', 'documentation', 'quiz', 'powerpoint'],
    required: true
  },
  content: {
    // For video: YouTube/Vimeo embed URL or hosted URL
    // For documentation: HTML/Markdown string or PDF URL
    // For quiz: Array of question objects
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  transcript: {
    type: String,
    default: ""
  },
  isVideoUpload: {
    type: Boolean,
    default: false
  },
  minWatchTime: {
    type: Number,
    default: 0 // seconds required before completion is credited (0 = disabled)
  },
  isDisabled: {
    type: Boolean,
    default: false
  }
});

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    unique: true
  },
  description: {
    type: String,
    required: true
  },
  thumbnail: {
    type: String,
    required: false
  },
  category: String,
  department: {
    type: String,
    default: ''
  },
  sections: [sectionSchema], // Sequential modules (Videos, PDFs, Quizzes)
  passingScore: {
    type: Number,
    default: 80 // Percentage
  },
  teacher: String,
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  targetSectors: {
    type: [String],
    default: []
  },
  companyId: {
    type: String,
    default: null // null means it's a global course created by super_admin
  },
  isGlobal: {
    type: Boolean,
    default: true
  },
  isInviteOnly: {
    type: Boolean,
    default: false
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  quizBank: {
    // Pre-generated pool of 25 MCQs for the entire course — generated once at section creation
    // Employees are served a random 10 each time they take the quiz (zero API calls per attempt)
    type: [mongoose.Schema.Types.Mixed],
    default: []
  },
  isDisabled: {
    type: Boolean,
    default: false
  },
  qaThreads: [
    {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      userName: String,
      message: String,
      isAiResponse: { type: Boolean, default: false },
      timestamp: { type: Date, default: Date.now },
      // Nested replies (Instagram-style threaded comments)
      replies: [
        {
          userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
          userName: String,
          message: String,
          isAiResponse: { type: Boolean, default: false },
          timestamp: { type: Date, default: Date.now }
        }
      ]
    }
  ],
  allowComments: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Course = mongoose.model('Course', courseSchema);
module.exports = Course;
