const mongoose = require('mongoose');

const lnaLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  companyId: {
    type: String,
    default: null
  },
  source: {
    type: String,
    enum: ['OnboardingSurvey', 'QuizFailure', 'AITutor', 'MonthlySurvey', 'PostCourseSurvey', 'EmpiricalTime', 'StandaloneQuiz'],
    required: true
  },
  topic: {
    type: String,
    required: true
  },
  score: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('LnaLog', lnaLogSchema);
