const StandaloneQuiz = require('../models/StandaloneQuiz');
const StandaloneQuizResult = require('../models/StandaloneQuizResult');
const LnaLog = require('../models/LnaLog');
const User = require('../models/User');

exports.uploadQuiz = async (req, res) => {
  try {
    const { title, department, questions, assignUsers, assignDepartments } = req.body;
    const companyId = req.user.companyId;

    if (!title || !questions || !Array.isArray(questions)) {
      return res.status(400).json({ message: 'Invalid quiz data' });
    }

    // Process assignDepartments
    let assignedToDepartments = [];
    if (assignDepartments && assignDepartments.trim() !== '') {
      assignedToDepartments = assignDepartments.split(',').map(d => d.trim()).filter(d => d);
    }

    // Process assignUsers (emails to ObjectIds)
    let assignedToUsers = [];
    if (assignUsers && assignUsers.trim() !== '') {
      const emails = assignUsers.split(',').map(e => e.trim()).filter(e => e);
      const users = await User.find({ email: { $in: emails }, ...req.companyFilter });
      assignedToUsers = users.map(u => u._id);
    }

    // Helper to read Excel columns safely (handles whitespace, casing, and falsy values like 0 or false)
    const getCell = (row, ...keys) => {
      const normalizedMap = {};
      Object.keys(row || {}).forEach(k => {
        normalizedMap[k.trim().toLowerCase()] = row[k];
      });
      for (const k of keys) {
        const direct = row?.[k];
        if (direct !== undefined && direct !== null && String(direct).trim() !== '') {
          return String(direct).trim();
        }
        const norm = normalizedMap[k.trim().toLowerCase()];
        if (norm !== undefined && norm !== null && String(norm).trim() !== '') {
          return String(norm).trim();
        }
      }
      return '';
    };

    // Basic validation on questions
    const formattedQuestions = questions.map(q => {
      const optA = getCell(q, 'Option A', 'optionA') || (q.options?.A !== undefined && q.options?.A !== null ? String(q.options.A).trim() : '');
      const optB = getCell(q, 'Option B', 'optionB') || (q.options?.B !== undefined && q.options?.B !== null ? String(q.options.B).trim() : '');
      const optC = getCell(q, 'Option C', 'optionC') || (q.options?.C !== undefined && q.options?.C !== null ? String(q.options.C).trim() : '');
      const optD = getCell(q, 'Option D', 'optionD') || (q.options?.D !== undefined && q.options?.D !== null ? String(q.options.D).trim() : '');

      // In case Excel has slightly different formatting, try to map it
      let correctAns = getCell(q, 'Correct Answer', 'correctAnswer');
      
      // If the user typed the literal answer text, or just "A" / "B", convert it to the enum format "Option A"
      if (correctAns && !['Option A', 'Option B', 'Option C', 'Option D'].includes(correctAns)) {
        const upperAns = correctAns.toUpperCase();
        
        // Check for literal "A", "B", "C", "D"
        if (upperAns === 'A') correctAns = 'Option A';
        else if (upperAns === 'B') correctAns = 'Option B';
        else if (upperAns === 'C') correctAns = 'Option C';
        else if (upperAns === 'D') correctAns = 'Option D';
        
        // Check for exact matching text of the option
        else if (correctAns === optA) correctAns = 'Option A';
        else if (correctAns === optB) correctAns = 'Option B';
        else if (correctAns === optC) correctAns = 'Option C';
        else if (correctAns === optD) correctAns = 'Option D';
      }

      return {
        department: getCell(q, 'Department', 'department') || 'General',
        topic: getCell(q, 'Topic', 'topic'),
        questionText: getCell(q, 'Question', 'questionText'),
        options: {
          A: optA,
          B: optB,
          C: optC,
          D: optD
        },
        correctAnswer: correctAns,
        explanation: getCell(q, 'Explanation', 'explanation')
      };
    });

    const newQuiz = new StandaloneQuiz({
      title,
      department,
      companyId,
      questions: formattedQuestions,
      assignedToUsers,
      assignedToDepartments,
      createdBy: req.user.userId || req.user._id
    });

    await newQuiz.save();
    res.status(201).json({ message: 'Quiz uploaded successfully', quiz: newQuiz });
  } catch (error) {
    console.error('Error uploading quiz:', error);
    res.status(500).json({ message: error.message, error: error });
  }
};

exports.getAvailableQuizzes = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId || req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const query = { ...req.companyFilter }; // Use companyIsolation middleware filter
    
    if (user.role === 'employee') {
      const userDept = user.department || 'General';
      query.$or = [
        { assignedToUsers: user._id },
        { assignedToDepartments: userDept },
        { assignedToUsers: { $size: 0 }, assignedToDepartments: { $size: 0 } }
      ];
    }

    const quizzes = await StandaloneQuiz.find(query).sort({ createdAt: -1 });
    
    // Check which ones the user has completed
    const results = await StandaloneQuizResult.find({ userId: user._id });
    const completedQuizIds = results.map(r => r.quizId.toString());

    const quizzesWithStatus = quizzes.map(q => ({
      ...q.toObject(),
      isCompleted: completedQuizIds.includes(q._id.toString()),
      // Don't send correct answers in the list! Only title and meta info
      questionsCount: q.questions.length
    }));

    // Remove the actual questions from the list view to save bandwidth and prevent cheating
    quizzesWithStatus.forEach(q => delete q.questions);

    res.json(quizzesWithStatus);
  } catch (error) {
    console.error('Error getting quizzes:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getQuizById = async (req, res) => {
  try {
    const quiz = await StandaloneQuiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    // Ensure they don't cheat by stripping correct answers!
    const sanitizedQuiz = quiz.toObject();
    sanitizedQuiz.questions.forEach(q => {
      delete q.correctAnswer;
      delete q.explanation;
    });

    res.json(sanitizedQuiz);
  } catch (error) {
    console.error('Error getting quiz:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.submitQuizResult = async (req, res) => {
  try {
    const { quizId, answers } = req.body;
    const userId = req.user.userId || req.user._id;

    const quiz = await StandaloneQuiz.findById(quizId);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    let score = 0;
    const processedAnswers = [];
    const lnaLogs = [];

    // Calculate score
    quiz.questions.forEach(question => {
      const userAnswer = answers.find(a => a.questionId === question._id.toString());
      const isCorrect = userAnswer && userAnswer.selectedOption === question.correctAnswer;
      
      if (isCorrect) score++;

      processedAnswers.push({
        questionId: question._id,
        selectedOption: userAnswer ? userAnswer.selectedOption : null,
        isCorrect
      });

      // Generate LNA Log for this topic
      // We log points for correct answers, and 0 for incorrect answers to map their knowledge.
      lnaLogs.push({
        userId,
        companyId: req.user.companyId,
        source: 'StandaloneQuiz',
        topic: question.topic,
        score: isCorrect ? 100 : 0
      });
    });

    // Save result
    const result = new StandaloneQuizResult({
      userId,
      quizId,
      companyId: req.user.companyId,
      score,
      maxScore: quiz.questions.length,
      answers: processedAnswers
    });
    await result.save();

    // Insert all LNA logs
    if (lnaLogs.length > 0) {
      await LnaLog.insertMany(lnaLogs);
    }

    // Now update the User's lnaCategoryScores based on these new topics
    const user = await User.findById(userId);
    // Simple logic: we just update hasCompletedLna to true if they haven't done any LNA before.
    user.hasCompletedLna = true;

    // A more advanced LNA update would involve finding the category and adjusting the score.
    // For now, we will add points directly to their profile to represent leaderboard progress.
    user.points = (user.points || 0) + (score * 10);
    await user.save();

    res.json({ message: 'Quiz submitted successfully', score, result });
  } catch (error) {
    console.error('Error submitting quiz result:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getLeaderboard = async (req, res) => {
  try {
    // Leaderboard across all standalone quizzes (employees only; exclude admin/super_admin/instructor test runs)
    const results = await StandaloneQuizResult.aggregate([
      { $match: req.companyFilter },
      { $group: {
          _id: "$userId",
          totalScore: { $sum: "$score" },
          quizzesTaken: { $sum: 1 }
      }},
      { $sort: { totalScore: -1 } }
    ]);

    await User.populate(results, { path: '_id', select: 'fullName email department role' });

    const employeeRoles = ['employee', 'student', 'user', 'candidate'];
    const requesterRole = (req.user?.role || '').toLowerCase();
    const requesterId = String(req.user?.userId || req.user?._id || '');

    const formattedLeaderboard = results
      .filter(r => r._id && employeeRoles.includes((r._id.role || '').toLowerCase()))
      .filter(r => {
        // Employees should never see other employees' activities in their panel
        if (employeeRoles.includes(requesterRole)) {
          return String(r._id._id) === requesterId;
        }
        return true;
      })
      .slice(0, 10)
      .map(r => ({
        userId: r._id._id,
        name: r._id.fullName,
        department: r._id.department,
        totalScore: r.totalScore,
        quizzesTaken: r.quizzesTaken
      }));

    res.json(formattedLeaderboard);
  } catch (error) {
    console.error('Error getting leaderboard:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateAssignment = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { assignUsers, assignDepartments } = req.body;

    // Convert emails to user IDs
    let assignedToUsers = [];
    if (assignUsers && assignUsers.trim()) {
      const emails = assignUsers.split(',').map(e => e.trim()).filter(Boolean);
      const users = await User.find({ email: { $in: emails }, ...req.companyFilter });
      assignedToUsers = users.map(u => u._id);
    }

    // Parse departments
    let assignedToDepartments = [];
    if (assignDepartments && assignDepartments.trim()) {
      assignedToDepartments = assignDepartments.split(',').map(d => d.trim()).filter(Boolean);
    }

    const quiz = await StandaloneQuiz.findOneAndUpdate(
      { _id: req.params.id, ...req.companyFilter },
      { assignedToUsers, assignedToDepartments },
      { new: true }
    ).populate('assignedToUsers', 'fullName email');

    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    res.json({ message: 'Assignment updated', quiz });
  } catch (error) {
    console.error('Error updating assignment:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.toggleRetake = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const quiz = await StandaloneQuiz.findOne({ _id: req.params.id, ...req.companyFilter });
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    quiz.allowRetake = !quiz.allowRetake;
    await quiz.save();

    res.json({ message: `Retake ${quiz.allowRetake ? 'enabled' : 'disabled'}`, allowRetake: quiz.allowRetake });
  } catch (error) {
    console.error('Error toggling retake:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteQuiz = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if the user is an admin or super_admin
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Apply company filter to prevent cross-company deletion
    const query = { _id: id, ...req.companyFilter };
    
    const deletedQuiz = await StandaloneQuiz.findOneAndDelete(query);
    
    if (!deletedQuiz) {
      return res.status(404).json({ message: 'Quiz not found or you do not have permission to delete it' });
    }

    // Optionally delete related results
    const StandaloneQuizResult = require('../models/StandaloneQuizResult');
    await StandaloneQuizResult.deleteMany({ quizId: id });

    res.json({ message: 'Quiz deleted successfully' });
  } catch (error) {
    console.error('Error deleting quiz:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getAllQuizzesForAdmin = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const query = { ...req.companyFilter };
    const quizzes = await StandaloneQuiz.find(query).sort({ createdAt: -1 })
      .populate('createdBy', 'fullName email')
      .populate('assignedToUsers', 'fullName email');
    res.json(quizzes);
  } catch (error) {
    console.error('Error getting admin quizzes:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getQuizResult = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.userId || req.user._id;

    const result = await StandaloneQuizResult.findOne({ quizId: id, userId });
    if (!result) return res.status(404).json({ message: 'Result not found' });

    const quiz = await StandaloneQuiz.findById(id);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

    const detailedAnswers = result.answers.map(ans => {
      const q = quiz.questions.id(ans.questionId);
      return {
        questionText: q?.questionText,
        topic: q?.topic,
        options: q?.options,
        userAnswer: ans.selectedOption,
        correctAnswer: q?.correctAnswer,
        explanation: q?.explanation,
        isCorrect: ans.isCorrect
      };
    });

    res.json({
      score: result.score,
      maxScore: result.maxScore,
      detailedAnswers
    });
  } catch (error) {
    console.error('Error fetching quiz result:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
