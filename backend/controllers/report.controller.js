const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const User = require('../models/User');
const ExcelJS = require('exceljs');

exports.getStatistics = async (req, res) => {
  try {
    // 1. Core Counts
    const totalStudents = await User.countDocuments({ role: { $in: ['employee', 'staff', 'user', 'student'] } });
    const totalTeachers = await User.countDocuments({ role: { $in: ['instructor', 'teacher'] } });
    const totalCourses = await Course.countDocuments();
    const totalEnrollments = await Enrollment.countDocuments();
    
    // 2. Active Learners (Users who have at least one enrollment that is > 0% progress)
    const activeEnrollments = await Enrollment.find({ progress: { $gt: 0 } }).distinct('userId');
    const activeStudents = activeEnrollments.length;

    // 3. Completion Rates
    const completedEnrollments = await Enrollment.countDocuments({ status: 'Completed' });
    const completionRate = totalEnrollments === 0 ? 0 : Math.round((completedEnrollments / totalEnrollments) * 100);

    // 4. Top Students Computation (Most completed courses, then highest avg score)
    const topStudentsData = await Enrollment.aggregate([
      { $match: { status: 'Completed' } },
      { $group: {
          _id: '$userId',
          completedCount: { $sum: 1 },
          avgProgress: { $avg: '$progress' }
        }
      },
      { $sort: { completedCount: -1, avgProgress: -1 } },
      { $limit: 3 }
    ]);

    const topStudentsIds = topStudentsData.map(ts => ts._id);
    const topUsers = await User.find({ _id: { $in: topStudentsIds } }).select('fullName email');
    
    const topStudents = topStudentsData.map(ts => {
      const u = topUsers.find(user => user._id.toString() === ts._id.toString());
      return {
        id: ts._id,
        name: u ? u.fullName : 'Unknown',
        email: u ? u.email : '',
        completedCourses: ts.completedCount,
        score: Math.round(ts.avgProgress)
      };
    });

    res.status(200).json({
      totalStudents,
      totalTeachers,
      activeStudents,
      totalCourses,
      totalEnrollments,
      completedEnrollments,
      completionRate,
      topStudents,
      avgLearningTime: "4.5 h" // Using static for now as time tracking isn't fully implemented in the db model
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.exportProgressReport = async (req, res) => {
  try {
    let userFilter = {};
    if (req.params.courseId && req.params.courseId !== 'undefined') {
      userFilter.courseId = req.params.courseId;
    }
    
    // Add date filtering based on completionDate or lastAccessedAt
    const { startDate, endDate } = req.query;
    if (startDate || endDate) {
      userFilter.$or = [];
      const dateQuery = {};
      if (startDate) dateQuery.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateQuery.$lte = end;
      }
      userFilter.$or.push({ completionDate: dateQuery });
      userFilter.$or.push({ lastAccessedAt: dateQuery });
    }
    
    // Role based filtering logic
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      if (req.user.role === 'instructor' || req.user.role === 'teacher') {
        // Instructors see their own courses AND global courses
        const Course = require('../models/Course');
        const allowedCourses = await Course.find({
          $or: [
            { createdBy: req.user.userId },
            { isGlobal: true }
          ]
        }).select('_id');
        const allowedCourseIds = allowedCourses.map(c => c._id);
        
        if (userFilter.courseId) {
          const requestedIdStr = String(userFilter.courseId);
          if (!allowedCourseIds.some(id => String(id) === requestedIdStr)) {
             userFilter.courseId = null; // Deny access
          }
        } else {
          userFilter.courseId = { $in: allowedCourseIds };
        }
      } else {
        // Employees/Managers: restrict to direct reports and self
        const directReports = await User.find({ managerId: req.user.userId }).select('_id');
        const teamIds = directReports.map(m => m._id);
        teamIds.push(req.user.userId); // Also include self
        userFilter.userId = { $in: teamIds };
      }
    }

    // 1. Auto-heal all pending invites globally first
    const CourseInvite = require('../models/CourseInvite');
    const pendingInvites = await CourseInvite.find({ status: 'pending' });
    for (const invite of pendingInvites) {
      if (invite && invite.email && invite.courseId) {
        const targetUser = await User.findOne({ email: new RegExp('^' + invite.email.trim() + '$', 'i') });
        if (targetUser) {
          const existingEnrollment = await Enrollment.findOne({ userId: targetUser._id, courseId: invite.courseId });
          if (!existingEnrollment) {
            const newEnrollment = new Enrollment({
              userId: targetUser._id,
              courseId: invite.courseId,
              status: 'Not Started',
              progress: 0,
              completedSections: [],
              dueDate: invite.dueDate ? new Date(invite.dueDate) : undefined
            });
            await newEnrollment.save();
          }
          invite.status = 'used';
          await invite.save();
        }
      }
    }

    const enrollments = await Enrollment.find(userFilter)
      .populate('userId', 'fullName email department sector project')
      .populate('courseId', 'title');

    // 2. Generate CSV Content
    let csvContent = 'Employee Name,Email,Department,Course,Status,Progress (%),Max Quiz Score,Quiz History,LNA Difficulties,Date Assigned,Completion Date,Due Date,Overdue\n';

    enrollments.filter(e => e.userId && e.courseId).forEach(e => {
      const name = e.userId.fullName || 'N/A';
      const email = e.userId.email || 'N/A';
      const dept = e.userId.department || 'N/A';
      const course = e.courseId.title || 'N/A';
      const status = e.status;
      const prog = e.progress;
      const maxScore = e.quizAttempts?.length > 0 ? Math.max(...e.quizAttempts.map(a => a.score)) : 0;
      
      const quizHistory = e.quizAttempts?.length > 0 
        ? e.quizAttempts.map((a, i) => `Att ${i+1}: ${a.score}% (${new Date(a.attemptDate).toLocaleDateString()})`).join(' | ') 
        : 'No attempts';

      let lnaDifficulties = 'None identified';
      if (e.userId.lnaCategoryScores && e.userId.lnaCategoryScores.length > 0) {
        const diffs = e.userId.lnaCategoryScores.filter(s => s.score < 70).map(s => `${s.category} (${s.score}/100)`);
        if (diffs.length > 0) {
          lnaDifficulties = diffs.join(', ');
        } else {
          lnaDifficulties = 'Performing well across categories';
        }
      }

      const assignedDate = e.createdAt ? new Date(e.createdAt).toLocaleDateString() : (e._id ? e._id.getTimestamp().toLocaleDateString() : 'N/A');
      const compDate = e.completionDate ? new Date(e.completionDate).toLocaleDateString() : 'N/A';
      const dueDate = e.dueDate ? new Date(e.dueDate).toLocaleDateString() : 'N/A';
      const overdue = e.dueDate && new Date() > new Date(e.dueDate) && e.status !== 'Completed' ? 'Yes' : 'No';

      // Clean comma characters to prevent breaking columns in CSV
      const clean = (val) => `"${String(val).replace(/"/g, '""')}"`;

      csvContent += `${clean(name)},${clean(email)},${clean(dept)},${clean(course)},${clean(status)},${prog},${maxScore},${clean(quizHistory)},${clean(lnaDifficulties)},${clean(assignedDate)},${clean(compDate)},${clean(dueDate)},${overdue}\n`;
    });

    // 3. Send as CSV file download
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=SkillUp_Employee_Progress_Report.csv');
    res.status(200).send(csvContent);

  } catch (err) {
    console.error("CSV Export Error:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.exportProgressExcel = async (req, res) => {
  try {
    let userFilter = {};
    if (req.params.courseId && req.params.courseId !== 'undefined') {
      userFilter.courseId = req.params.courseId;
    }

    // Add date filtering based on completionDate or lastAccessedAt
    const { startDate, endDate } = req.query;
    if (startDate || endDate) {
      userFilter.$or = [];
      const dateQuery = {};
      if (startDate) dateQuery.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateQuery.$lte = end;
      }
      userFilter.$or.push({ completionDate: dateQuery });
      userFilter.$or.push({ lastAccessedAt: dateQuery });
    }
    
    // Role based filtering logic
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      if (req.user.role === 'instructor' || req.user.role === 'teacher') {
        // Instructors see their own courses AND global courses
        const Course = require('../models/Course');
        const allowedCourses = await Course.find({
          $or: [
            { createdBy: req.user.userId },
            { isGlobal: true }
          ]
        }).select('_id');
        const allowedCourseIds = allowedCourses.map(c => c._id);
        
        if (userFilter.courseId) {
          // If a specific course was requested, verify they have access
          const requestedIdStr = String(userFilter.courseId);
          if (!allowedCourseIds.some(id => String(id) === requestedIdStr)) {
             userFilter.courseId = null; // Deny access
          }
        } else {
          userFilter.courseId = { $in: allowedCourseIds };
        }
      } else {
        // Employees/Managers: restrict to direct reports and self
        const directReports = await User.find({ managerId: req.user.userId }).select('_id');
        const teamIds = directReports.map(m => m._id);
        teamIds.push(req.user.userId); // Also include self
        userFilter.userId = { $in: teamIds };
      }
    }

    // Auto-heal all pending invites globally first
    const CourseInvite = require('../models/CourseInvite');
    const pendingInvites = await CourseInvite.find({ status: 'pending' });
    for (const invite of pendingInvites) {
      if (invite && invite.email && invite.courseId) {
        const targetUser = await User.findOne({ email: new RegExp('^' + invite.email.trim() + '$', 'i') });
        if (targetUser) {
          const existingEnrollment = await Enrollment.findOne({ userId: targetUser._id, courseId: invite.courseId });
          if (!existingEnrollment) {
            const newEnrollment = new Enrollment({
              userId: targetUser._id,
              courseId: invite.courseId,
              status: 'Not Started',
              progress: 0,
              completedSections: [],
              dueDate: invite.dueDate ? new Date(invite.dueDate) : undefined
            });
            await newEnrollment.save();
          }
          invite.status = 'used';
          await invite.save();
        }
      }
    }

    const enrollments = await Enrollment.find(userFilter)
      .populate('userId', 'fullName email department sector project lnaCategoryScores')
      .populate('courseId', 'title');

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Employee Progress');

    worksheet.columns = [
      { header: 'Employee Name', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Course Name', key: 'course', width: 35 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Progress', key: 'progress', width: 12 },
      { header: 'Max Quiz Score', key: 'maxScore', width: 15 },
      { header: 'Quiz History', key: 'quizHistory', width: 35 },
      { header: 'Identified Difficulties (LNA)', key: 'lnaDifficulties', width: 40 },
      { header: 'Date Assigned', key: 'assignedDate', width: 18 },
      { header: 'Completion Date', key: 'completionDate', width: 18 },
      { header: 'Due Date', key: 'dueDate', width: 18 },
      { header: 'Overdue', key: 'overdue', width: 12 }
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF0D1B2A' } // Sleek Dark Corporate Navy
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    headerRow.height = 25;

    enrollments.filter(e => e.userId && e.courseId).forEach(e => {
      const maxScore = e.quizAttempts?.length > 0 ? Math.max(...e.quizAttempts.map(a => a.score)) : 0;
      
      const quizHistory = e.quizAttempts?.length > 0 
        ? e.quizAttempts.map((a, i) => `Att ${i+1}: ${a.score}% (${new Date(a.attemptDate).toLocaleDateString()})`).join(' | ') 
        : 'No attempts';

      let lnaDifficulties = 'None identified';
      if (e.userId.lnaCategoryScores && e.userId.lnaCategoryScores.length > 0) {
        // Find categories where the score is less than 70 (high difficulty = low LNA score)
        const diffs = e.userId.lnaCategoryScores.filter(s => s.score < 70).map(s => `${s.category} (${s.score}/100)`);
        if (diffs.length > 0) {
          lnaDifficulties = diffs.join(', ');
        } else {
          lnaDifficulties = 'Performing well across categories';
        }
      }

      const assignedDate = e.createdAt ? new Date(e.createdAt).toLocaleDateString() : (e._id ? e._id.getTimestamp().toLocaleDateString() : 'N/A');
      const compDate = e.completionDate ? new Date(e.completionDate).toLocaleDateString() : 'N/A';
      const dueDate = e.dueDate ? new Date(e.dueDate).toLocaleDateString() : 'N/A';
      const overdue = e.dueDate && new Date() > new Date(e.dueDate) && e.status !== 'Completed' ? 'Yes' : 'No';

      const row = worksheet.addRow({
        name: e.userId.fullName || 'N/A',
        email: e.userId.email || 'N/A',
        department: e.userId.department || 'N/A',
        course: e.courseId.title || 'N/A',
        status: e.status,
        progress: e.progress / 100, // fraction for excel percent format
        maxScore: maxScore / 100,  // fraction for score percent format
        quizHistory: quizHistory,
        lnaDifficulties: lnaDifficulties,
        assignedDate: assignedDate,
        completionDate: compDate,
        dueDate: dueDate,
        overdue: overdue
      });

      // Highlight Status column cells
      const statusCell = row.getCell('status');
      if (e.status === 'Completed') {
        statusCell.font = { color: { argb: 'FF1B5E20' }, bold: true };
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F5E9' } };
      } else if (e.status === 'In Progress') {
        statusCell.font = { color: { argb: 'FFE65100' }, bold: true };
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF3E0' } };
      } else {
        // Not Started -> Grey
        statusCell.font = { color: { argb: 'FF424242' }, bold: true };
        statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
      }
      statusCell.alignment = { horizontal: 'center' };

      // Highlight Overdue column cells (Red for Yes)
      const overdueCell = row.getCell('overdue');
      if (overdue === 'Yes') {
        overdueCell.font = { color: { argb: 'FFC62828' }, bold: true };
        overdueCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFFEBEE' } // Soft Red/Pink background
        };
      } else {
        overdueCell.font = { color: { argb: 'FF4F5D75' } };
      }
      overdueCell.alignment = { horizontal: 'center' };

      // Set percentage formats
      const progressCell = row.getCell('progress');
      progressCell.numFmt = '0%';
      progressCell.alignment = { horizontal: 'right' };

      const scoreCell = row.getCell('maxScore');
      scoreCell.numFmt = '0%';
      scoreCell.alignment = { horizontal: 'right' };

      row.getCell('assignedDate').alignment = { horizontal: 'center' };
      row.getCell('completionDate').alignment = { horizontal: 'center' };
      row.getCell('dueDate').alignment = { horizontal: 'center' };
      
      row.getCell('quizHistory').alignment = { horizontal: 'left', wrapText: true };
      row.getCell('lnaDifficulties').alignment = { horizontal: 'left', wrapText: true };
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=SkillUp_Employee_Progress_Report.xlsx');

    await workbook.xlsx.write(res);
    res.end();

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getEngagementData = async (req, res) => {
  try {
    const { period = 'month' } = req.query; // 'day', 'week', 'month', 'year'
    const User = require('../models/User');
    const Enrollment = require('../models/Enrollment');
    const Course = require('../models/Course');
    
    let matchQuery = {};
    if (req.user && (req.user.role === 'instructor' || req.user.role === 'teacher')) {
      const teacherCourses = await Course.find({ teacher: req.user.fullName }).select('_id');
      const courseIds = teacherCourses.map(c => c._id);
      matchQuery.courseId = { $in: courseIds };
    }

    const enrollments = await Enrollment.find(matchQuery).select('_id status completionDate');
    
    let labels = [];
    let enrollData = [];
    let completeData = [];

    const now = new Date();

    if (period === 'year') {
      const currentYear = now.getFullYear();
      const years = [];
      for (let i = 5; i >= 0; i--) {
        years.push(currentYear - i);
      }
      labels = years.map(String);
      enrollData = Array(6).fill(0);
      completeData = Array(6).fill(0);

      enrollments.forEach(e => {
        const createdDate = e._id.getTimestamp();
        const createdYear = createdDate.getFullYear();
        const yearIdx = years.indexOf(createdYear);
        if (yearIdx !== -1) {
          enrollData[yearIdx]++;
        }
        if (e.status === 'Completed' && e.completionDate) {
          const compYear = new Date(e.completionDate).getFullYear();
          const compYearIdx = years.indexOf(compYear);
          if (compYearIdx !== -1) {
            completeData[compYearIdx]++;
          }
        }
      });
    } else if (period === 'month') {
      const currentYear = now.getFullYear();
      labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      enrollData = Array(12).fill(0);
      completeData = Array(12).fill(0);

      enrollments.forEach(e => {
        const createdDate = e._id.getTimestamp();
        if (createdDate.getFullYear() === currentYear) {
          const monthIdx = createdDate.getMonth();
          enrollData[monthIdx]++;
        }
        if (e.status === 'Completed' && e.completionDate) {
          const compDate = new Date(e.completionDate);
          if (compDate.getFullYear() === currentYear) {
            const compMonthIdx = compDate.getMonth();
            completeData[compMonthIdx]++;
          }
        }
      });
    } else if (period === 'week') {
      labels = ["Week 4", "Week 3", "Week 2", "This Week"];
      enrollData = Array(4).fill(0);
      completeData = Array(4).fill(0);

      const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
      const nowMs = Date.now();

      enrollments.forEach(e => {
        const createdDate = e._id.getTimestamp();
        const createdAgeMs = nowMs - createdDate.getTime();
        const weekIdx = Math.floor(createdAgeMs / oneWeekMs);
        if (weekIdx >= 0 && weekIdx < 4) {
          enrollData[3 - weekIdx]++;
        }
        if (e.status === 'Completed' && e.completionDate) {
          const compDate = new Date(e.completionDate);
          const compAgeMs = nowMs - compDate.getTime();
          const compWeekIdx = Math.floor(compAgeMs / oneWeekMs);
          if (compWeekIdx >= 0 && compWeekIdx < 4) {
            completeData[3 - compWeekIdx]++;
          }
        }
      });
    } else if (period === 'day') {
      labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      enrollData = Array(7).fill(0);
      completeData = Array(7).fill(0);

      const currentDay = now.getDay(); // 0 is Sunday, 1 is Monday, etc.
      const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() + distanceToMonday);
      startOfWeek.setHours(0, 0, 0, 0);

      enrollments.forEach(e => {
        const createdDate = e._id.getTimestamp();
        if (createdDate >= startOfWeek) {
          let dayIdx = createdDate.getDay() - 1; // 0 is Monday, 1 is Tuesday, etc.
          if (dayIdx === -1) dayIdx = 6; // Sunday is 6
          if (dayIdx >= 0 && dayIdx < 7) {
            enrollData[dayIdx]++;
          }
        }
        if (e.status === 'Completed' && e.completionDate) {
          const compDate = new Date(e.completionDate);
          if (compDate >= startOfWeek) {
            let compDayIdx = compDate.getDay() - 1;
            if (compDayIdx === -1) compDayIdx = 6;
            if (compDayIdx >= 0 && compDayIdx < 7) {
              completeData[compDayIdx]++;
            }
          }
        }
      });
    }

    res.status(200).json({
      labels,
      datasets: [
        {
          label: "New Enrollments",
          data: enrollData,
          backgroundColor: "rgba(139, 92, 246, 0.7)", // purple
          borderColor: "rgba(139, 92, 246, 1)",
          borderRadius: 8,
          borderWidth: 1,
        },
        {
          label: "Course Completions",
          data: completeData,
          backgroundColor: "rgba(249, 115, 22, 0.7)", // orange
          borderColor: "rgba(249, 115, 22, 1)",
          borderRadius: 8,
          borderWidth: 1,
        }
      ]
    });
  } catch (err) {
    console.error("Engagement Graph Data Error:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.getTeacherInsights = async (req, res) => {
  try {
    const User = require('../models/User');
    const Course = require('../models/Course');
    const Enrollment = require('../models/Enrollment');
    const LiveSession = require('../models/LiveSession');

    // 1. Get all teachers
    const teachers = await User.find({ role: { $in: ['instructor', 'teacher'] } }).select('fullName email department');
    
    const insights = [];

    for (const t of teachers) {
      // 2. Find their courses (robust check matches creator ID, teacher ID, or teacher full name)
      const courses = await Course.find({
        $or: [
          { createdBy: t._id },
          { teacherId: t._id },
          { teacher: t.fullName }
        ]
      }).select('_id title category isInviteOnly');
      
      const courseIds = courses.map(c => c._id);

      // 3. Find their live sessions (robust check matches host ID or host name)
      const sessions = await LiveSession.find({
        $or: [
          { hostId: t._id },
          { hostName: t.fullName }
        ]
      });

      // 4. Find all enrollments under their courses
      const enrollments = await Enrollment.find({ courseId: { $in: courseIds } })
        .populate('userId', 'fullName email')
        .populate('courseId', 'title');

      // Sort alphabetically by student name so that a single student's courses are grouped together sequentially
      enrollments.sort((a, b) => {
        const nameA = a.userId?.fullName || '';
        const nameB = b.userId?.fullName || '';
        return nameA.localeCompare(nameB);
      });

      // 5. Calculate compliance metrics — use UNIQUE students as the base
      // enrollments.length = students × courses (inflated), so we deduplicate by userId
      const uniqueStudentIds = [...new Set(
        enrollments.map(e => e.userId?._id?.toString()).filter(Boolean)
      )];
      const uniqueStudentCount = uniqueStudentIds.length;

      // Per-student compliance: a student is "compliant" only if ALL their enrollments are Completed
      const studentComplianceMap = {};
      for (const e of enrollments) {
        const uid = e.userId?._id?.toString();
        if (!uid) continue;
        if (!studentComplianceMap[uid]) {
          studentComplianceMap[uid] = { total: 0, completed: 0 };
        }
        studentComplianceMap[uid].total++;
        if (e.status === 'Completed') studentComplianceMap[uid].completed++;
      }

      const fullyCompliant = Object.values(studentComplianceMap).filter(
        s => s.total > 0 && s.completed === s.total
      ).length;

      const partiallyCompliant = Object.values(studentComplianceMap).filter(
        s => s.completed > 0 && s.completed < s.total
      ).length;

      // For backward-compat stats (used by other parts of the UI), keep flat counts too
      const completed = enrollments.filter(e => e.status === 'Completed').length;
      const inProgress = enrollments.filter(e => e.status === 'In Progress').length;
      const notStarted = enrollments.filter(e => e.status === 'Not Started').length;
      const overdue = enrollments.filter(e => e.dueDate && new Date() > new Date(e.dueDate) && e.status !== 'Completed').length;

      insights.push({
        teacherId: t._id,
        teacherName: t.fullName,
        teacherEmail: t.email,
        department: t.department,
        totalCourses: courses.length,
        courses: courses,
        activeLiveSessions: sessions.length,
        liveSessions: sessions,
        // Unique students enrolled in at least one of this instructor's courses
        studentsAssigned: uniqueStudentCount,
        compliance: {
          completed,
          inProgress,
          notStarted,
          overdue,
          fullyCompliant,
          partiallyCompliant,
          // Rate = % of unique students who finished ALL their courses
          completionRate: uniqueStudentCount > 0 ? Math.round((fullyCompliant / uniqueStudentCount) * 100) : 0
        },
        enrollmentDetails: enrollments
      });
    }

    res.status(200).json(insights);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.exportProgressPDF = async (req, res) => {
  try {
    const PDFDocument = require('pdfkit-table');

    let userFilter = {};
    if (req.params.courseId && req.params.courseId !== 'undefined') {
      userFilter.courseId = req.params.courseId;
    }

    const { startDate, endDate } = req.query;
    if (startDate || endDate) {
      userFilter.$or = [];
      const dateQuery = {};
      if (startDate) dateQuery.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateQuery.$lte = end;
      }
      userFilter.$or.push({ completionDate: dateQuery });
      userFilter.$or.push({ lastAccessedAt: dateQuery });
    }
    
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      if (req.user.role === 'instructor' || req.user.role === 'teacher') {
        const allowedCourses = await Course.find({
          $or: [ { createdBy: req.user.userId }, { isGlobal: true } ]
        }).select('_id');
        const allowedCourseIds = allowedCourses.map(c => c._id);
        if (userFilter.courseId) {
          const requestedIdStr = String(userFilter.courseId);
          if (!allowedCourseIds.some(id => String(id) === requestedIdStr)) {
             userFilter.courseId = null; 
          }
        } else {
          userFilter.courseId = { $in: allowedCourseIds };
        }
      } else {
        const directReports = await User.find({ managerId: req.user.userId }).select('_id');
        const teamIds = directReports.map(m => m._id);
        teamIds.push(req.user.userId);
        userFilter.userId = { $in: teamIds };
      }
    }

    const enrollments = await Enrollment.find(userFilter)
      .populate('userId', 'fullName email department sector project lnaCategoryScores')
      .populate('courseId', 'title');

    const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=SkillUp_Employee_Progress_Report.pdf');
    doc.pipe(res);

    try {
      const fs = require('fs');
      const path = require('path');
      const SVGtoPDF = require('svg-to-pdfkit');
      const logoPath = path.resolve(__dirname, '../../frontend/public/Workforce.svg');
      if (fs.existsSync(logoPath)) {
        const svgContent = fs.readFileSync(logoPath, 'utf8');
        SVGtoPDF(doc, svgContent, 30, 20, { width: 6 });
      }
    } catch(err) {
      console.log('PDF Logo rendering error:', err);
    }

    doc.y = 50;
    doc.fontSize(20).text('Eram LMS Progress Report', { align: 'center' });
    doc.moveDown(2);

    const table = {
      title: "Enrollment Statistics",
      headers: [
        { label: "Name", property: 'name', width: 100 },
        { label: "Course", property: 'course', width: 150 },
        { label: "Status", property: 'status', width: 70 },
        { label: "Prog %", property: 'progress', width: 40 },
        { label: "Score %", property: 'maxScore', width: 50 },
        { label: "Assigned", property: 'assignedDate', width: 60 },
        { label: "Completed", property: 'completionDate', width: 60 },
        { label: "Difficulties", property: 'lnaDifficulties', width: 200 }
      ],
      rows: []
    };

    enrollments.filter(e => e.userId && e.courseId).forEach(e => {
      const maxScore = e.quizAttempts?.length > 0 ? Math.max(...e.quizAttempts.map(a => a.score)) : 0;
      
      let lnaDifficulties = 'None identified';
      if (e.userId.lnaCategoryScores && e.userId.lnaCategoryScores.length > 0) {
        const diffs = e.userId.lnaCategoryScores.filter(s => s.score < 70).map(s => `${s.category} (${s.score})`);
        if (diffs.length > 0) lnaDifficulties = diffs.join(', ');
        else lnaDifficulties = 'Performing well';
      }

      const assignedDate = e.createdAt ? new Date(e.createdAt).toLocaleDateString() : (e._id ? e._id.getTimestamp().toLocaleDateString() : 'N/A');
      const compDate = e.completionDate ? new Date(e.completionDate).toLocaleDateString() : 'N/A';

      table.rows.push([
        e.userId.fullName || 'N/A',
        e.courseId.title || 'N/A',
        e.status,
        `${e.progress}%`,
        `${maxScore}%`,
        assignedDate,
        compDate,
        lnaDifficulties
      ]);
    });

    await doc.table(table, {
      prepareHeader: () => doc.font("Helvetica-Bold").fontSize(8),
      prepareRow: (row, indexColumn, indexRow, rectRow, rectCell) => {
        doc.font("Helvetica").fontSize(8);
      },
    });

    doc.end();
  } catch (err) {
    console.error("PDF Export Error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    }
  }
};
