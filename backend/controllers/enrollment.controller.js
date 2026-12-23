const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Certificate = require('../models/Certificate');
const LnaLog = require('../models/LnaLog');
const { v4: uuidv4 } = require('uuid');

exports.enrollInCourse = async (req, res) => {
  try {
    const { courseId, otp } = req.body;
    const userId = req.user.userId;

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const User = require('../models/User');
    const user = await User.findById(userId);

    let dueDate = undefined;
    let invite = null;

    if (course.isInviteOnly) {
      if (!otp) {
        return res.status(400).json({ message: 'This course is locked. Please enter your 6-digit Invite OTP to enroll.' });
      }

      const CourseInvite = require('../models/CourseInvite');
      invite = await CourseInvite.findOne({
        courseId,
        email: user.email.toLowerCase().trim(),
        otp: String(otp || '').trim(),
        status: 'pending'
      }).sort({ createdAt: -1 });

      if (!invite) {
        return res.status(400).json({ message: 'Invalid Invite OTP code. Please check the code sent to your email.' });
      }

      if (invite.bundleId) {
        // Automatically enroll in all sibling bundle courses with the same bundleId and OTP
        const siblingInvites = await CourseInvite.find({
          email: user.email.toLowerCase().trim(),
          otp: String(otp || '').trim(),
          status: 'pending',
          bundleId: invite.bundleId
        });

        for (const sib of siblingInvites) {
          sib.status = 'used';
          await sib.save();

          const existingEnroll = await Enrollment.findOne({ userId, courseId: sib.courseId });
          if (existingEnroll) {
            existingEnroll.bundleId = invite.bundleId;
            await existingEnroll.save();
          } else {
            const newEnroll = new Enrollment({
              userId,
              courseId: sib.courseId,
              dueDate: sib.dueDate,
              bundleId: invite.bundleId
            });
            await newEnroll.save();
          }
        }
      } else {
        // Individual course invite! Only mark this single invite as used
        invite.status = 'used';
        await invite.save();
      }

      dueDate = invite.dueDate;
    }

    const existing = await Enrollment.findOne({ userId, courseId });
    let enrollment = existing;
    if (!existing) {
      enrollment = new Enrollment({ 
        userId, 
        courseId,
        dueDate,
        bundleId: invite?.bundleId || undefined
      });
      await enrollment.save();
    } else if (invite?.bundleId) {
      existing.bundleId = invite.bundleId;
      await existing.save();
      enrollment = existing;
    }

    res.status(201).json({ message: 'Enrolled successfully', enrollment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateProgress = async (req, res) => {
  try {
    const { courseId, sectionId } = req.body;
    const userId = req.user.userId;

    const enrollment = await Enrollment.findOne({ userId, courseId });
    if (!enrollment) return res.status(404).json({ message: 'Enrollment not found' });

    enrollment.lastAccessedSectionId = sectionId;
    enrollment.lastAccessedAt = new Date();

    if (!enrollment.completedSections.includes(sectionId)) {
      enrollment.completedSections.push(sectionId);
      
      const course = await Course.findById(courseId);
      enrollment.progress = Math.round((enrollment.completedSections.length / course.sections.length) * 100);
      
      if (enrollment.progress > 0 && enrollment.status === 'Not Started') {
        enrollment.status = 'In Progress';
      }
    }
    await enrollment.save();
    res.status(200).json(enrollment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.submitQuiz = async (req, res) => {
  try {
    const { courseId, answers, quizSeed } = req.body; // quizSeed tracks which 10 were served
    const userId = req.user.userId;

    const enrollment = await Enrollment.findOne({ userId, courseId });
    const course = await Course.findById(courseId);
    
    let bank = [];
    if (course.quizBank && course.quizBank.length > 0) {
      bank = course.quizBank;
    } else {
      const quizSection = course.sections.find(s => s.type === 'quiz');
      if (quizSection) bank = quizSection.content;
    }

    if (!bank || bank.length === 0) {
      return res.status(400).json({ message: 'No quiz found for this course' });
    }

    let correctCount = 0;
    let totalQuestions = 0;
    const detailedAnswers = [];

    const evaluateQuestion = (q, userAns) => {
      const options = Array.isArray(q.options) ? q.options : [];
      const userAnswerIndex = typeof userAns === 'number' ? userAns : options.indexOf(userAns);
      const userAnswer = typeof userAns === 'number' ? (options[userAns] ?? '') : (userAns || '');

      let correctAnswerIndex = -1;
      let correctAnswer = '';
      let isCorrect = false;

      if (typeof q.correctIndex === 'number') {
        correctAnswerIndex = q.correctIndex;
        correctAnswer = options[q.correctIndex] ?? '';
        isCorrect = userAnswerIndex === q.correctIndex;
      } else if (q.answer !== undefined) {
        correctAnswer = q.answer;
        correctAnswerIndex = options.indexOf(q.answer);
        isCorrect = userAnswer === q.answer;
      }

      if (isCorrect) correctCount++;

      detailedAnswers.push({
        questionText: q.question,
        options,
        userAnswerIndex,
        userAnswer,
        correctAnswerIndex,
        correctAnswer,
        explanation: q.explanation || '',
        isCorrect
      });
    };

    if (answers && answers.length > 0 && typeof answers[0] === 'object' && answers[0].questionText) {
      // Robust matching: frontend sends { questionText, answerIndex }
      totalQuestions = answers.length;
      answers.forEach(userAnsObj => {
        const q = bank.find(item => item.question === userAnsObj.questionText);
        if (q) {
          evaluateQuestion(q, userAnsObj.answerIndex);
        }
      });
    } else {
      // Legacy index-based array fallback
      let questions = bank;
      if (course.quizBank && course.quizBank.length > 0 && quizSeed !== undefined) {
        const seededRandom = (seed) => {
          let s = seed;
          return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
        };
        const rng = seededRandom(quizSeed);
        const shuffled = [...bank].sort(() => rng() - 0.5);
        questions = shuffled.slice(0, 10);
      }
      totalQuestions = questions.length;
      questions.forEach((q, idx) => {
        evaluateQuestion(q, answers[idx]);
      });
    }

    const score = Math.round((correctCount / totalQuestions) * 100);
    const passed = score >= (course.passingScore || 80);

    enrollment.quizAttempts.push({ score, passed, correctCount, totalQuestions, detailedAnswers });
    
    // Automatically log LNA event on quiz submission
    try {
      const quizDifficultyScore = passed ? Math.max(0, 50 - score) : (100 - score);
      await LnaLog.create({
        userId,
        companyId: req.user.companyId || null,
        source: 'QuizFailure',
        topic: course.category,
        score: quizDifficultyScore
      });

      // Recalculate LNA score for this category
      const { recalculateLNA } = require('./lna.controller');
      if (recalculateLNA) {
        await recalculateLNA(userId, course.category);
      }
    } catch (lnaErr) {
      console.warn("LNA Quiz Hook Error:", lnaErr.message);
    }
    
    if (passed) {
      // Ensure quiz section(s) are marked in completedSections so curriculum shows 100% (e.g. 4/4 Done)
      const quizSections = (course.sections || []).filter(s => s.type === 'quiz');
      quizSections.forEach(qs => {
        if (!enrollment.completedSections.some(sid => sid.toString() === qs._id.toString())) {
          enrollment.completedSections.push(qs._id);
        }
      });

      if (enrollment.status !== 'Completed') {
        enrollment.status = 'Completed';
        enrollment.progress = 100;
        enrollment.completionDate = new Date();
        
        // Generate Certificate Record
        const certId = `CERT-${uuidv4().slice(0, 8).toUpperCase()}`;
        const certificate = new Certificate({
          certificateId: certId,
          userId,
          courseId,
          issueDate: enrollment.completionDate
        });
        await certificate.save();
      }
    }

    await enrollment.save();
    res.status(200).json({
      score,
      passed,
      correctCount,
      totalQuestions,
      detailedAnswers,
      message: passed ? 'Congratulations! You passed.' : 'Keep trying!'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getUserEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ userId: req.user.userId })
      .populate('courseId')
      .populate('bundleId');
    res.status(200).json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.saveVideoProgress = async (req, res) => {
  try {
    const { courseId, sectionId, position, duration } = req.body;
    const userId = req.user.userId;
    const userRole = req.user.role;

    const enrollment = await Enrollment.findOne({ userId, courseId });
    if (!enrollment) {
      // Admins preview any course — no tracking needed
      if (['admin', 'super_admin'].includes(userRole)) {
        return res.status(200).json({ message: 'Preview mode — progress not tracked', progress: 0 });
      }
      // Instructors/teachers viewing their own course — no tracking needed
      if (['instructor', 'teacher'].includes(userRole)) {
        const course = await Course.findById(courseId, 'teacherId');
        if (course && course.teacherId && course.teacherId.toString() === userId.toString()) {
          return res.status(200).json({ message: 'Own course preview — progress not tracked', progress: 0 });
        }
      }
      return res.status(404).json({ message: 'Enrollment not found' });
    }

    enrollment.lastAccessedSectionId = sectionId;
    enrollment.lastAccessedAt = new Date();

    const existingIdx = enrollment.videoPositions.findIndex(
      vp => vp.sectionId.toString() === sectionId.toString()
    );
    if (existingIdx > -1) {
      enrollment.videoPositions[existingIdx].position = position;
      enrollment.videoPositions[existingIdx].duration = duration;
    } else {
      enrollment.videoPositions.push({ sectionId, position, duration });
    }

    // Auto-complete section only when at most 2 seconds remain
    if (duration > 0 && (duration <= 2 ? position >= duration : position >= duration - 2)) {
      if (!enrollment.completedSections.includes(sectionId)) {
        enrollment.completedSections.push(sectionId);
        const course = await Course.findById(courseId);
        enrollment.progress = Math.round((enrollment.completedSections.length / course.sections.length) * 100);
        if (enrollment.progress > 0 && enrollment.status === 'Not Started') {
          enrollment.status = 'In Progress';
        }
      }
    }

    await enrollment.save();
    res.status(200).json({ 
      message: 'Playback progress saved', 
      videoPositions: enrollment.videoPositions,
      progress: enrollment.progress,
      completedSections: enrollment.completedSections
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getLastActiveEnrollment = async (req, res) => {
  try {
    const userId = req.user.userId;
    const enrollment = await Enrollment.findOne({ userId })
      .sort({ lastAccessedAt: -1 })
      .populate('courseId');
      
    if (!enrollment) {
      return res.status(200).json(null);
    }
    res.status(200).json(enrollment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.bulkAssign = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'teacher' && req.user.role !== 'instructor' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { courseId, department, sector, userIds, dueDate } = req.body;
    if (!courseId) return res.status(400).json({ message: 'courseId is required' });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const User = require('../models/User');
    
    let query = { role: { $in: ['employee', 'student', 'user'] } };
    if (userIds && userIds.length > 0) {
      query._id = { $in: userIds };
    } else if (sector && sector !== 'Global' && sector !== 'All') {
      query.sector = sector;
    } else if (department && department !== 'All') {
      query.department = department;
    }

    // Company/Branch Isolation for bulk assign
    if (req.user.role === 'admin') {
      query.companyId = req.user.companyId; // Admins only assign to their branch
    } else if (req.body.companyId && req.body.companyId !== 'All') {
      query.companyId = req.body.companyId; // SuperAdmins assigning to specific branch
    }

    const users = await User.find(query);
    if (users.length === 0) {
      return res.status(400).json({ message: 'No matching users found in the selected target group.' });
    }

    let enrollCount = 0;
    let skipCount = 0;

    const { sendMail } = require('../utils/mailer');
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3010';
    const courseUrl = `${frontendUrl}/course/${course._id}`;

    for (const u of users) {
      const existing = await Enrollment.findOne({ userId: u._id, courseId });
      if (existing) {
        if (dueDate) {
          existing.dueDate = new Date(dueDate);
          await existing.save();
        }
        skipCount++;
      } else {
        const enrollment = new Enrollment({
          userId: u._id,
          courseId,
          dueDate: dueDate ? new Date(dueDate) : undefined,
          status: 'Not Started',
          progress: 0
        });
        await enrollment.save();
        enrollCount++;

        // Send In-Mail Notification to the assigned employee
        const mailBody = `
          <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A202C;">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #6B46C1; font-weight: 800; font-size: 32px; letter-spacing: -1px; margin: 0;">SkillUp</h1>
              <p style="color: #718096; font-size: 14px; margin: 5px 0 0 0;">Internal Corporate Learning Platform</p>
            </div>
            <div style="background-color: #F7FAFC; border-radius: 16px; padding: 30px; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
              <h2 style="font-size: 20px; font-weight: 700; color: #2D3748; margin-top: 0; margin-bottom: 15px;">New Course Assigned</h2>
              <p style="font-size: 16px; line-height: 1.6; color: #4A5568; margin-bottom: 20px;">
                Hello ${u.fullName || 'Employee'}, you have been assigned to the mandatory corporate training course: <strong style="color: #6B46C1;">${course.title}</strong>.
              </p>
              ${dueDate ? `<p style="font-size: 14px; color: #E53E3E; font-weight: 700; margin-bottom: 20px;">⏰ Deadline: ${new Date(dueDate).toLocaleDateString()}</p>` : ''}
              <div style="text-align: center;">
                <a href="${courseUrl}" style="display: inline-block; background: linear-gradient(135deg, #6B46C1 0%, #4D2DB7 100%); color: #FFFFFF; font-weight: 700; font-size: 16px; padding: 16px 32px; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(107, 70, 193, 0.25);">Start Training Now</a>
              </div>
            </div>
          </div>
        `;
        await sendMail({
          to: u.email,
          subject: `[SkillUp] Course Assigned: ${course.title}`,
          body: mailBody,
          type: 'course-invite'
        });
      }
    }

    res.status(200).json({
      message: `Successfully processed group assignment! Enrolled ${enrollCount} new employees. ${skipCount} already enrolled employees updated.`,
      enrolled: enrollCount,
      updated: skipCount
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getCourseEnrollments = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'teacher' && req.user.role !== 'instructor' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const { courseId } = req.params;

    // Auto-heal any pending invites for this course where user already exists
    const CourseInvite = require('../models/CourseInvite');
    const User = require('../models/User');
    const pendingInvites = await CourseInvite.find({ courseId, status: 'pending' });
    for (const invite of pendingInvites) {
      const targetUser = await User.findOne({ email: new RegExp('^' + invite.email.trim() + '$', 'i') });
      if (targetUser) {
        const existingEnrollment = await Enrollment.findOne({ userId: targetUser._id, courseId });
        if (!existingEnrollment) {
          const newEnrollment = new Enrollment({
            userId: targetUser._id,
            courseId,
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

    let enrollmentQuery = { courseId };
    
    // If not a SuperAdmin and not an instructor/teacher, restrict to users in the same company
    if (req.user.role !== 'super_admin' && req.user.role !== 'instructor' && req.user.role !== 'teacher') {
      if (req.companyFilter && req.companyFilter.companyId) {
         const usersInCompany = await User.find({ companyId: req.companyFilter.companyId }, '_id');
         const userIds = usersInCompany.map(u => u._id);
         enrollmentQuery.userId = { $in: userIds };
      }
    }

    const enrollments = await Enrollment.find(enrollmentQuery)
      .populate('userId', 'fullName email department sector companyId companyName');
    
    res.status(200).json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
