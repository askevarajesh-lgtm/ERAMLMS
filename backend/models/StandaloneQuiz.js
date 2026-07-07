const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  department: { type: String, default: 'General' },
  topic: { type: String, required: true },
  questionText: { type: String, required: true },
  options: {
    A: { type: String, required: true },
    B: { type: String, required: true },
    C: { type: String, required: true },
    D: { type: String, required: true }
  },
  correctAnswer: { type: String, required: true, enum: ['Option A', 'Option B', 'Option C', 'Option D'] },
  explanation: { type: String, required: true }
});

const standaloneQuizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  companyId: { type: String, default: null }, // For multi-tenancy support
  department: { type: String, default: 'General' }, // Which department this quiz belongs to
  questions: [questionSchema],
  allowRetake: { type: Boolean, default: false },
  assignedToUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  assignedToDepartments: [{ type: String }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('StandaloneQuiz', standaloneQuizSchema);
