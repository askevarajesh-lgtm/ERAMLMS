const User = require('../models/User');
const Enrollment = require('../models/Enrollment');

/**
 * Fetches real-time progress for all direct reports of a manager.
 */
exports.getTeamProgress = async (req, res) => {
  try {
    const managerId = req.user.userId;

    // 1. Find all direct reports/subordinates
    let teamMembers = await User.find({ managerId }).select('fullName email department sector');
    
    // Fall back to company-wide employees if no direct reports exist and the user is an admin/instructor/teacher/super_admin
    if (teamMembers.length === 0 && ['admin', 'super_admin', 'instructor', 'teacher'].includes(req.user.role)) {
      const query = { role: { $in: ['employee', 'student', 'user'] } };
      if (req.user.role !== 'super_admin' && req.user.companyId) {
        query.companyId = req.user.companyId;
      }
      teamMembers = await User.find(query).select('fullName email department sector');
    }

    const teamIds = teamMembers.map(m => m._id);

    // 2. Fetch enrollments for these members
    const enrollments = await Enrollment.find({ userId: { $in: teamIds } })
      .populate('courseId', 'title category')
      .populate('userId', 'fullName email');

    // 3. Format the data for the dashboard
    const report = teamMembers.map(member => {
      const memberEnrollments = enrollments.filter(e => e.userId && e.userId._id.toString() === member._id.toString());
      return {
        _id: member._id,
        fullName: member.fullName,
        email: member.email,
        department: member.department,
        enrollments: memberEnrollments.filter(e => e.courseId).map(e => ({
          courseTitle: e.courseId.title,
          status: e.status,
          progress: e.progress,
          score: e.quizAttempts && e.quizAttempts.length > 0 ? Math.max(...e.quizAttempts.map(a => a.score)) : 0,
          completed: e.status === 'Completed'
        }))
      };
    });

    res.status(200).json({ report });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
