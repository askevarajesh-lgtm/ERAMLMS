const mongoose = require('mongoose');

const standaloneQuizResultSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StandaloneQuiz',
    required: true
  },
  companyId: {
    type: String,
    default: null
  },
  score: {
    type: Number,
    required: true,
    default: 0
  },
  maxScore: {
    type: Number,
    required: true
  },
  // Optionally store which options the user picked to show them their past answers
  answers: [{
    questionId: { type: mongoose.Schema.Types.ObjectId },
    selectedOption: { type: String, enum: ['Option A', 'Option B', 'Option C', 'Option D', null] },
    isCorrect: { type: Boolean }
  }],
  completedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('StandaloneQuizResult', standaloneQuizResultSchema);
