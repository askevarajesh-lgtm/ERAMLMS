const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  status: {
    type: String,
    enum: ['Not Started', 'In Progress', 'Completed'],
    default: 'Not Started'
  },
  progress: {
    type: Number,
    default: 0 // Percentage based on sections viewed
  },
  completedSections: [
    {
      type: mongoose.Schema.Types.ObjectId
    }
  ],
  quizAttempts: [
    {
      score: Number,
      passed: Boolean,
      correctCount: Number,
      totalQuestions: Number,
      detailedAnswers: [
        {
          questionText: String,
          options: [String],
          userAnswerIndex: Number,
          userAnswer: String,
          correctAnswerIndex: Number,
          correctAnswer: String,
          explanation: String,
          isCorrect: Boolean
        }
      ],
      attemptDate: { type: Date, default: Date.now }
    }
  ],
  completionDate: {
    type: Date
  },
  videoPositions: [
    {
      sectionId: { type: mongoose.Schema.Types.ObjectId, required: true },
      position: { type: Number, default: 0 },
      duration: { type: Number, default: 0 }
    }
  ],
  lastAccessedSectionId: {
    type: mongoose.Schema.Types.ObjectId
  },
  lastAccessedAt: {
    type: Date,
    default: Date.now
  },
  dueDate: {
    type: Date
  },
  bundleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CourseBundle'
  },
  projectGroupId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProjectGroup'
  },
  timeSpentSeconds: {
    type: Number,
    default: 0
  },
  postCourseDifficultyScore: {
    type: Number,
    min: 0,
    max: 100
  }
}, { timestamps: true });

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
module.exports = Enrollment;
