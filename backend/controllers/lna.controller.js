const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const LnaLog = require('../models/LnaLog');

/**
 * Helper to recalculate the User's LNA score for a specific category
 */
/**
 * Helper to recalculate the User's LNA score for a specific category
 */
const recalculateLNA = async (userId, category) => {
  try {
    const user = await User.findById(userId);
    if (!user) return;

    // 1. Fetch all enrollments for this user in this category
    const enrollments = await Enrollment.find({ userId }).populate('courseId');
    const categoryEnrollments = enrollments.filter(e => e.courseId && e.courseId.category === category);

    // Factors
    let postCourseAvg = 0;
    let empiricalTimeScore = 0;
    
    if (categoryEnrollments.length > 0) {
      // Post Course Survey Average (0-100)
      const scoredEnrollments = categoryEnrollments.filter(e => e.postCourseDifficultyScore !== undefined && e.postCourseDifficultyScore !== null);
      if (scoredEnrollments.length > 0) {
        const sum = scoredEnrollments.reduce((acc, curr) => acc + curr.postCourseDifficultyScore, 0);
        postCourseAvg = sum / scoredEnrollments.length;
      }

      // Empirical Time Score
      let timeScoreSum = 0;
      categoryEnrollments.forEach(e => {
        let baseline = 3600; // 1 hour fallback
        if (e.courseId.sections) {
          const minTime = e.courseId.sections.reduce((acc, s) => acc + (s.minWatchTime || 0), 0);
          if (minTime > 0) baseline = minTime;
        }
        
        let ratio = e.timeSpentSeconds / baseline;
        if (ratio > 2) ratio = 2; // cap at 2x
        let ts = (ratio / 2) * 100; 
        timeScoreSum += ts;
      });
      empiricalTimeScore = timeScoreSum / categoryEnrollments.length;
    }

    // 2. Fetch Quiz Performance Logs for this category
    const quizLogs = await LnaLog.find({ userId, source: 'QuizFailure', topic: category });
    let quizScore = 50; // Neutral default if they haven't taken a quiz yet
    if (quizLogs.length > 0) {
      const sum = quizLogs.reduce((acc, curr) => acc + curr.score, 0);
      quizScore = sum / quizLogs.length;
    }

    // 3. Fetch Monthly Survey Logs for this category (now used as optional override bonus)
    const monthlyLogs = await LnaLog.find({ userId, source: 'MonthlySurvey', topic: category });
    const monthlyBonus = Math.min(monthlyLogs.length * 10, 20); // max +20 points override boost

    // 4. Weighting
    // postCourseAvg (20%), empiricalTimeScore (30%), quizScore (50%) + monthly override boost
    const pWeight = Math.round(postCourseAvg * 0.20);
    const tWeight = Math.round(empiricalTimeScore * 0.30);
    const qWeight = Math.round(quizScore * 0.50);
    
    let finalScore = pWeight + tWeight + qWeight + monthlyBonus;
    finalScore = Math.min(Math.max(finalScore, 0), 100); // Clamp between 0-100

    // 5. Update User Profile
    const existingIndex = user.lnaCategoryScores.findIndex(s => s.category === category);
    
    const breakdown = {
      surveyPercent: finalScore > 0 ? Math.round((pWeight / finalScore) * 100) : 0,
      timePercent: finalScore > 0 ? Math.round((tWeight / finalScore) * 100) : 0,
      quizPercent: finalScore > 0 ? Math.round(((qWeight + monthlyBonus) / finalScore) * 100) : 0
    };

    if (existingIndex >= 0) {
      user.lnaCategoryScores[existingIndex].score = finalScore;
      user.lnaCategoryScores[existingIndex].lastUpdated = Date.now();
      user.lnaCategoryScores[existingIndex].breakdown = breakdown;
      user.lnaCategoryScores[existingIndex].history.push({ score: finalScore, date: Date.now() });
    } else {
      user.lnaCategoryScores.push({ 
        category, 
        score: finalScore, 
        lastUpdated: Date.now(),
        breakdown,
        history: [{ score: finalScore, date: Date.now() }]
      });
    }

    await user.save();
    return finalScore;

  } catch (err) {
    console.error("Error recalculating LNA:", err);
  }
};

exports.recalculateLNA = recalculateLNA;


/**
 * Submit Post-Course Survey
 */
exports.submitPostCourseSurvey = async (req, res) => {
  try {
    const { enrollmentId, difficultyScore } = req.body;
    const enrollment = await Enrollment.findById(enrollmentId).populate('courseId');
    
    if (!enrollment) {
      return res.status(404).json({ message: "Enrollment not found" });
    }

    enrollment.postCourseDifficultyScore = difficultyScore;
    await enrollment.save();

    // Log the event
    await LnaLog.create({
      userId: req.user.userId,
      companyId: req.user.companyId,
      source: 'PostCourseSurvey',
      topic: enrollment.courseId.category,
      score: difficultyScore
    });

    // Recalculate
    const finalScore = await recalculateLNA(req.user.userId, enrollment.courseId.category);

    res.status(200).json({ message: "Survey recorded", newCategoryScore: finalScore });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * Submit Monthly LNA Survey
 */
exports.submitMonthlySurvey = async (req, res) => {
  try {
    const { difficultCategories } = req.body; // Array of category strings
    
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Mark that they took it robustly
    await User.findByIdAndUpdate(req.user.userId, { lastLnaMonthlySurvey: new Date() });

    const results = [];
    const categories = Array.isArray(difficultCategories) ? difficultCategories : [];
    
    for (const category of categories) {
      await LnaLog.create({
        userId: req.user.userId,
        companyId: req.user.companyId,
        source: 'MonthlySurvey',
        topic: category,
        score: 100 // High impact flag
      });

      const finalScore = await recalculateLNA(req.user.userId, category);
      results.push({ category, score: finalScore });
    }

    res.status(200).json({ message: "Monthly survey recorded", results });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * Get LNA Analysis for a User (Recommendations based on gaps)
 */
exports.getMyLnaAnalysis = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    // Check if modal should pop up (> 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const userLastDate = user.lastLnaMonthlySurvey ? new Date(user.lastLnaMonthlySurvey) : null;
    const needsMonthlySurvey = !userLastDate || userLastDate < thirtyDaysAgo;

    // Get categories with score > 60 (Difficult)
    const difficultCategories = user.lnaCategoryScores.filter(s => s.score > 60).map(s => s.category);

    // Get completed courses to filter them out of suggestions
    const completedEnrollments = await Enrollment.find({ userId: req.user.userId, status: 'Completed' });
    const completedCourseIds = completedEnrollments.map(e => e.courseId);

    // Suggest courses in those categories
    // Only courses they have access to!
    const query = { 
      category: { $in: difficultCategories },
      _id: { $nin: completedCourseIds }
    };
    
    if (req.user.companyId) {
      query.$or = [
        { isGlobal: true },
        { companyId: req.user.companyId }
      ];
    } else {
      query.isGlobal = true;
    }

    // Sort by level (Beginner first if struggling heavily)
    const suggestedCourses = await Course.find(query).sort({ level: 1 }).limit(5);

    res.status(200).json({
      needsMonthlySurvey,
      lnaScores: user.lnaCategoryScores,
      suggestedCourses
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * Get Global LNA Telemetry (Admin)
 */
exports.getGlobalLnaTelemetry = async (req, res) => {
  try {
    // Admin check is done in middleware
    const query = {};
    if ((req.user.role === 'admin' || req.user.role === 'super_admin') && req.user.companyId) {
       query.companyId = req.user.companyId;
    }

    // Get all LnaLogs to build a chart of most difficult categories
    const logs = await LnaLog.find(query);
    
    const categoryCounts = {};
    logs.forEach(log => {
      if (!categoryCounts[log.topic]) categoryCounts[log.topic] = { total: 0, count: 0 };
      categoryCounts[log.topic].total += log.score || 0;
      categoryCounts[log.topic].count += 1;
    });

    const chartData = Object.keys(categoryCounts).map(cat => ({
      category: cat,
      averageDifficulty: categoryCounts[cat].count > 0 ? (categoryCounts[cat].total / categoryCounts[cat].count).toFixed(1) : 0,
      reportCount: categoryCounts[cat].count
    }));

    res.status(200).json(chartData);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
