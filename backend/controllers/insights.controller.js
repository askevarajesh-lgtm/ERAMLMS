const { OpenAI } = require('openai');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const StandaloneQuizResult = require('../models/StandaloneQuizResult');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const generateSummary = async (user, userId) => {
  const [insights, enrollments] = await Promise.all([
    computeInsights(userId),
    Enrollment.find({ userId }).populate('courseId', 'title')
  ]);

  const completedCourseNames = enrollments
    .filter(e => e.status === 'Completed' && e.courseId?.title)
    .map(e => e.courseId.title)
    .slice(0, 6);

  const inProgressCourseNames = enrollments
    .filter(e => e.status === 'In Progress' && e.courseId?.title)
    .map(e => e.courseId.title)
    .slice(0, 3);

  const prompt = `You are an HR learning analytics assistant. Write a 2-3 sentence professional performance summary for this employee based on their LMS data.

Employee: ${user.fullName}
Department: ${user.department || 'General'}
Overall Learning Score: ${insights.overallScore}/100
Quiz Performance: ${insights.quizScore}/100 (${insights.quizzesTaken} quiz${insights.quizzesTaken !== 1 ? 'zes' : ''} taken)
Course Completion: ${insights.completionScore}/100 (${insights.completedCourses} of ${insights.totalEnrollments} courses completed)
Compliance: ${insights.complianceScore}/100 (${insights.complianceCourses > 0 ? `${insights.onTimeCompliance} of ${insights.complianceCourses} compliance courses completed on time` : 'no compliance courses assigned'})
${completedCourseNames.length > 0 ? `Completed Courses: ${completedCourseNames.join(', ')}` : 'No courses completed yet.'}
${inProgressCourseNames.length > 0 ? `Currently In Progress: ${inProgressCourseNames.join(', ')}` : ''}

Write 2-3 concise professional sentences highlighting this employee's strengths, progress, and one specific area for improvement. Be encouraging and reference the actual course names where possible. No bullet points or headings.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 220,
    temperature: 0.7
  });

  return response.choices[0].message.content.trim();
};

const computeInsights = async (userId) => {
  const [quizResults, enrollments] = await Promise.all([
    StandaloneQuizResult.find({ userId }),
    Enrollment.find({ userId })
  ]);

  // Quiz Score (30%)
  let quizScore = 0;
  if (quizResults.length > 0) {
    const avg = quizResults.reduce((sum, r) => sum + (r.maxScore > 0 ? r.score / r.maxScore : 0), 0) / quizResults.length;
    quizScore = Math.round(avg * 100);
  }

  // Course Completion (40%)
  const completedCourses = enrollments.filter(e => e.status === 'Completed').length;
  const completionScore = enrollments.length > 0
    ? Math.round((completedCourses / enrollments.length) * 100)
    : 0;

  // Compliance (30%) — enrollments with a due date
  const complianceEnrollments = enrollments.filter(e => e.dueDate);
  let complianceScore = 100; // no obligations = fully compliant
  let onTimeCompliance = 0;
  if (complianceEnrollments.length > 0) {
    onTimeCompliance = complianceEnrollments.filter(e =>
      e.status === 'Completed' && e.completionDate && e.completionDate <= e.dueDate
    ).length;
    complianceScore = Math.round((onTimeCompliance / complianceEnrollments.length) * 100);
  }

  const overallScore = Math.round(quizScore * 0.3 + completionScore * 0.4 + complianceScore * 0.3);

  return {
    quizScore,
    completionScore,
    complianceScore,
    overallScore,
    quizzesTaken: quizResults.length,
    totalEnrollments: enrollments.length,
    completedCourses,
    complianceCourses: complianceEnrollments.length,
    onTimeCompliance
  };
};

exports.getMyInsights = async (req, res) => {
  try {
    const userId = req.user.userId || req.user._id;
    const insights = await computeInsights(userId);
    res.json(insights);
  } catch (error) {
    console.error('Error getting my insights:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getAllEmployeeInsights = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const userFilter = { role: 'employee', ...req.companyFilter };
    const users = await User.find(userFilter).select('fullName email department designation lmsStatus');

    const results = await Promise.all(
      users.map(async (user) => {
        const insights = await computeInsights(user._id);
        return {
          userId: user._id,
          fullName: user.fullName,
          email: user.email,
          department: user.department,
          designation: user.designation,
          lmsStatus: user.lmsStatus,
          ...insights
        };
      })
    );

    results.sort((a, b) => b.overallScore - a.overallScore);
    res.json(results);
  } catch (error) {
    console.error('Error getting all employee insights:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getMyInsightSummary = async (req, res) => {
  try {
    const userId = req.user.userId || req.user._id;
    const user = await User.findById(userId).select('fullName department');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const summary = await generateSummary(user, userId);
    res.json({ summary });
  } catch (error) {
    console.error('Error generating my insight summary:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getEmployeeInsightSummary = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const user = await User.findById(req.params.userId).select('fullName department');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const summary = await generateSummary(user, req.params.userId);
    res.json({ summary });
  } catch (error) {
    console.error('Error generating employee insight summary:', error);
    res.status(500).json({ message: 'Server error' });
  }
};