const User = require('../models/User');
const LnaLog = require('../models/LnaLog');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const ExcelJS = require('exceljs');
const { Readable } = require('stream');
const { DEFAULT_COMPANY, BRANCHES } = require('../constants/branches');

const autoEnrollPendingInvites = async (userObj) => {
  try {
    const CourseInvite = require('../models/CourseInvite');
    const Enrollment = require('../models/Enrollment');
    const invites = await CourseInvite.find({
      email: new RegExp('^' + userObj.email.trim() + '$', 'i'),
      status: 'pending'
    });
    for (const invite of invites) {
      const existing = await Enrollment.findOne({ userId: userObj._id, courseId: invite.courseId });
      if (!existing) {
        const enrollment = new Enrollment({
          userId: userObj._id,
          courseId: invite.courseId,
          status: 'Not Started',
          progress: 0,
          completedSections: [],
          dueDate: invite.dueDate ? new Date(invite.dueDate) : undefined
        });
        await enrollment.save();
      }
      invite.status = 'used';
      await invite.save();
    }
  } catch (err) {
    console.error('Failed to auto-enroll pending invites:', err);
  }
};

exports.register = async (req, res) => {
  try {
    const { fullName, name, role, nationality, department, gender, branch } = req.body;
    const email = req.body.email ? String(req.body.email).trim() : undefined;
    const password = req.body.password ? String(req.body.password).trim() : undefined;

    if (!email) return res.status(400).json({ message: 'Email is required' });
    if (!password) return res.status(400).json({ message: 'Password is required' });
    
    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existingUser = await User.findOne({ email: new RegExp('^' + escapedEmail + '$', 'i') });
    if (existingUser && existingUser.lmsStatus !== 'inactive') {
      return res.status(400).json({ message: 'Email already exists' });
    }

    let creatorCompanyId = null;
    let creatorCompanyName = null;

    // Soft/optional decode of creator's branch/company details from JWT token in request headers
    const authHeader = req.headers.authorization || req.query.token;
    if (authHeader) {
      try {
        const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.userId) {
          const creator = await User.findById(decoded.userId);
          if (creator) {
            creatorCompanyId = creator.companyId;
            creatorCompanyName = creator.companyName;
          }
        }
      } catch (err) {
        console.error('Soft authentication token verification failed in register:', err.message);
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    let user;
    if (existingUser) {
      // Reactivate previously archived (inactive) user account with the new registration details
      existingUser.fullName = fullName || name;
      existingUser.email = email;
      existingUser.password = hashedPassword;
      existingUser.role = role || 'employee';
      existingUser.nationality = nationality || 'Global';
      existingUser.department = department || undefined;
      existingUser.gender = gender || '';
      existingUser.companyId = req.body.companyId || creatorCompanyId || null;
      existingUser.companyName = (req.body.companyName && String(req.body.companyName).trim()) || creatorCompanyName || DEFAULT_COMPANY;
      existingUser.branch = branch ? String(branch).trim() : null;
      existingUser.lmsStatus = 'active';
      user = await existingUser.save();
    } else {
      user = new User({ 
        fullName: fullName || name, 
        email, 
        password: hashedPassword, 
        role: role || 'employee',
        nationality: nationality || 'Global',
        department: department || undefined,
        gender: gender || '',
        companyId: req.body.companyId || creatorCompanyId || null,
        companyName: (req.body.companyName && String(req.body.companyName).trim()) || creatorCompanyName || DEFAULT_COMPANY,
        branch: branch ? String(branch).trim() : null
      });
      await user.save();
    }
    await autoEnrollPendingInvites(user);

    res.status(201).json({ message: 'User registered successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const userRole = req.user.role;
    if (userRole !== 'admin' && userRole !== 'super_admin' && userRole !== 'instructor' && userRole !== 'teacher') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    let query = { lmsStatus: { $ne: 'inactive' } };
    if (userRole === 'admin') {
      query.companyId = req.user.companyId; // Admins only see their own branch
    } else if (userRole === 'super_admin') {
      if (req.query.companyId && req.query.companyId !== 'All') {
        query.companyId = req.query.companyId; // SuperAdmin filtering by branch
      }
    } else if (userRole === 'instructor' || userRole === 'teacher') {
      // Instructors only see users assigned to their courses
      const Course = require('../models/Course');
      const Enrollment = require('../models/Enrollment');
      
      const instructorCourses = await Course.find({ teacherId: req.user.userId });
      const courseIds = instructorCourses.map(c => c._id);
      
      const enrollments = await Enrollment.find({ courseId: { $in: courseIds } });
      const studentIds = enrollments.map(e => e.userId);
      
      query._id = { $in: studentIds };
    }

    if (req.query.role && req.query.role !== 'All') {
      if (req.query.role === 'instructor') {
        query.role = { $in: ['instructor', 'teacher'] };
      } else if (req.query.role === 'employee') {
        query.role = { $in: ['employee', 'student'] };
      } else {
        query.role = req.query.role; // Filtering by role (admin, super_admin, etc.)
      }
    }

    if (req.query.branch && req.query.branch !== 'All') {
      query.branch = req.query.branch;
    }

    if (req.query.q) {
      const searchRegex = new RegExp(req.query.q, 'i');
      query.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { city: searchRegex },
        { role: searchRegex },
        { branch: searchRegex },
        { companyName: searchRegex }
      ];
    }
    const sortOrder = req.query.sortOrder === 'desc' ? -1 : (req.query.sortOrder === 'asc' ? 1 : 0);
    const sortOption = sortOrder ? { fullName: sortOrder } : {};
    
    let userQuery = User.find(query).sort(sortOption);
    if (sortOrder) {
      userQuery = userQuery.collation({ locale: 'en', strength: 2 });
    }
    const users = await userQuery;
    
    const Enrollment = require('../models/Enrollment');
    const usersWithCompletion = await Promise.all(users.map(async (u) => {
      const enrolls = await Enrollment.find({ userId: u._id }).populate('courseId', 'title');
      const progressList = enrolls.map(e => ({
        courseTitle: e.courseId?.title || 'Unknown Course',
        progress: e.progress || 0,
        status: e.status || 'Not Started'
      }));
      
      return {
        ...u.toObject(),
        progressList
      };
    }));

    res.status(200).json({ users: usersWithCompletion });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const Enrollment = require('../models/Enrollment');

exports.getUserCourses = async (req, res) => {
  try {
    const targetUserId = req.params.userId;
    // Prevent IDOR: Only allow users to view their own courses unless they are admins
    if (targetUserId && req.user.role !== 'admin' && req.user.role !== 'super_admin' && req.user.userId !== targetUserId) {
      return res.status(403).json({ message: "Access denied: You can only view your own courses" });
    }
    
    const userId = targetUserId || req.user.userId;
    const enrollments = await Enrollment.find({ userId }).populate('courseId');
    const courses = enrollments.map(en => en.courseId);
    res.status(200).json({ course: courses });
  } catch (err) {
    res.status(400).json({ message: "Something went wrong", error: err.message });
  }
};

exports.getUserStats = async (req, res) => {
  try {
    const users = await User.find({ role: 'student' }).countDocuments();
    const teachers = await User.find({ role: 'teacher' }).countDocuments();
    const Course = require('../models/Course');
    const courses = await Course.find().countDocuments();
    res.status(200).json({ users, teachers, courses });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch user stats', error: error.message });
  }
};

exports.getLnaResults = async (req, res) => {
  try {
    const { userId } = req.params;
    const LnaLog = require('../models/LnaLog');
    const logs = await LnaLog.find({ userId }).sort({ createdAt: -1 });
    res.status(200).json(logs);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch LNA results', error: error.message });
  }
};

exports.teachMe = async (req, res) => {
  try {
    const userId = req.params.userId;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.role = 'instructor';
    await user.save();
    res.status(200).json({ message: "User role updated to instructor" });
  } catch (err) {
    res.status(400).json({ message: "Something went wrong", error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const email = req.body.email ? String(req.body.email).trim() : undefined;
    const password = req.body.password ? String(req.body.password).trim() : undefined;
    console.log('Local login attempt for:', email);

    if (!email) return res.status(400).json({ message: 'Email is required' });
    if (!password) return res.status(400).json({ message: 'Password is required' });

    const user = await User.findOne({ email: new RegExp('^' + email + '$', 'i') });
    if (!user) return res.status(401).json({ message: 'User not found' });

    // ── SuperAdmin Bypass Guard ───────────────────────────────────────────────
    // In PRODUCTION: local login is only for SuperAdmin accounts.
    // In DEVELOPMENT: set DEV_ALLOW_PASSWORD_LOGIN=true in .env to let all users log in.
    const devMode = process.env.DEV_ALLOW_PASSWORD_LOGIN === 'true';
    if (!devMode && !user.isSuperAdminBypass && user.role !== 'super_admin') {
      return res.status(403).json({
        message: 'Direct login is not available for your account. Please log in through your company HCM portal.',
        loginMethod: 'sso_required'
      });
    }

    // ── Verify Password ───────────────────────────────────────────────────────
    if (!user.password) {
      return res.status(400).json({ message: 'This account has no password set. Please use HCM SSO to log in.' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    // ── Check account is not inactive or suspended ──────────────────────────
    if (user.lmsStatus === 'inactive' || user.lmsStatus === 'suspended') {
      return res.status(403).json({ message: `Account is ${user.lmsStatus}. Contact your administrator.` });
    }

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    const token = jwt.sign(
      { 
        userId: user._id, 
        role: user.role, 
        fullName: user.fullName,
        companyId: user.companyId || null,
        department: user.department 
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(200).json({ 
      token, 
      user: { 
        _id: user._id, 
        fullName: user.fullName, 
        name: user.fullName,
        role: user.role, 
        email: user.email,
        companyId: user.companyId,
        department: user.department,
        hasCompletedLna: user.hasCompletedLna
      },
      msg: 'Login Successful'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const targetUserId = req.params.id;
    // Prevent IDOR: Only allow users to update their own profile unless they are admins
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin' && req.user.userId !== targetUserId) {
      return res.status(403).json({ message: "Access denied: You can only update your own profile" });
    }

    const { name, fullName, role, password, nationality, department, gender, companyName, branch } = req.body;
    const updateData = {
      fullName: fullName || name
    };

    if (nationality) {
      updateData.nationality = nationality;
    }

    if (department) {
      updateData.department = department;
    }

    if (gender !== undefined) {
      updateData.gender = gender;
    }

    if (companyName !== undefined) {
      updateData.companyName = String(companyName).trim() || DEFAULT_COMPANY;
    }

    if (branch !== undefined) {
      updateData.branch = branch ? String(branch).trim() : null;
    }

    // Only admins can update roles
    if (role && (req.user.role === 'admin' || req.user.role === 'super_admin')) {
      updateData.role = role;
    }

    if (password) {
      updateData.password = await bcrypt.hash(password.trim(), 10);
    }

    const user = await User.findByIdAndUpdate(req.params.id, updateData, { new: true });
    
    // Generate new token with updated data
    const token = jwt.sign(
      { userId: user._id, role: user.role, fullName: user.fullName, sector: user.sector || user.department || 'Global', department: user.department },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(200).json({ 
      message: 'Profile updated',
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        name: user.fullName,
        role: user.role,
        email: user.email,
        sector: user.sector,
        department: user.department,
        nationality: user.nationality,
        companyName: user.companyName,
        branch: user.branch
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getTeachers = async (req, res) => {
  try {
    const query = { role: { $in: ['instructor', 'teacher'] } };
    if (req.user.role !== 'super_admin' && req.user.companyId) {
      query.companyId = req.user.companyId;
    }
    const teachers = await User.find(query, 'fullName email _id companyId');
    res.status(200).send(teachers);
  } catch (error) {
    res.status(400).send({ error: error.message });
  }
};

exports.getCompanies = async (req, res) => {
  try {
    const companies = await User.aggregate([
      { $match: { companyId: { $ne: null }, companyName: { $ne: null } } },
      { $group: { _id: "$companyId", companyName: { $first: "$companyName" } } },
      { $project: { companyId: "$_id", companyName: 1, _id: 0 } }
    ]);
    res.status(200).json(companies);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getDepartments = async (req, res) => {
  try {
    const { companyId } = req.query;
    const filter = {};
    if (companyId && companyId !== 'All') {
      filter.companyId = companyId;
    } else if (req.user.role === 'admin' && req.user.companyId) {
      filter.companyId = req.user.companyId;
    }
    
    const departments = await User.distinct('department', filter);
    const validDepartments = departments.filter(d => d && d.trim() !== '');
    
    // Fallback to Category models if no users have departments yet
    if (validDepartments.length === 0) {
      const Category = require('../models/Category');
      const cats = await Category.find();
      return res.status(200).json(cats.map(c => c.name));
    }
    
    res.status(200).json(validDepartments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.submitLnaSurvey = async (req, res) => {
  try {
    const { struggles } = req.body;
    if (!struggles || !Array.isArray(struggles)) {
      return res.status(400).json({ message: 'Invalid data' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Save logs for each struggle topic
    const logs = struggles.map(topic => ({
      userId: user._id,
      companyId: user.companyId,
      source: 'OnboardingSurvey',
      topic
    }));
    const LnaLog = require('../models/LnaLog');
    await LnaLog.insertMany(logs);

    // Auto-assignment Algorithm
    const Course = require('../models/Course');
    const Enrollment = require('../models/Enrollment');
    
    // Create an array of case-insensitive regex for each struggle
    const regexStruggles = struggles.map(s => new RegExp(`^${s}$`, 'i'));
    
    // Find courses where category perfectly matches one of their struggles
    const matchingCourses = await Course.find({ category: { $in: regexStruggles } });

    // Assign those courses by creating Enrollments if they aren't already enrolled
    const enrollmentsToCreate = [];
    for (const course of matchingCourses) {
      const existing = await Enrollment.findOne({ userId: user._id, courseId: course._id });
      if (!existing) {
        enrollmentsToCreate.push({
          userId: user._id,
          courseId: course._id,
          status: 'Not Started',
          progress: 0,
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days deadline
        });
      }
    }
    
    if (enrollmentsToCreate.length > 0) {
      await Enrollment.insertMany(enrollmentsToCreate);
    }

    // Update user
    user.hasCompletedLna = true;
    await user.save();

    res.status(200).json({ message: `Survey submitted successfully. Auto-assigned ${enrollmentsToCreate.length} targeted courses!` });
  } catch (error) {
    res.status(500).json({ message: 'Failed to submit LNA Survey', error: error.message });
  }
};

exports.sendSsoOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim()?.toLowerCase();
    if (!email) {
      return res.status(400).json({ message: 'Corporate email is required' });
    }

    let user = await User.findOne({ email });
    if (!user) {
      const defaultFullName = email.split('@')[0].replace(/[^a-zA-Z]/g, ' ');
      const fullName = defaultFullName.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const randomPassword = await bcrypt.hash(Math.random().toString(36), 10);
      
      user = new User({
        fullName,
        email,
        password: randomPassword,
        role: 'employee',
        sector: 'Global'
      });
      await user.save();
      await autoEnrollPendingInvites(user);
    }

    // Generate secure 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.ssoOtp = otp;
    user.ssoOtpExpires = Date.now() + 5 * 60 * 1000; // 5 minutes expiration
    await user.save();

    const { sendMail } = require('../utils/mailer');
    const mailBody = `
      <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A202C;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #6B46C1; font-weight: 800; font-size: 32px; letter-spacing: -1px; margin: 0;">SkillUp</h1>
          <p style="color: #718096; font-size: 14px; margin: 5px 0 0 0;">Internal Corporate Learning Platform</p>
        </div>
        <div style="background-color: #F7FAFC; border-radius: 16px; padding: 30px; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
          <h2 style="font-size: 20px; font-weight: 700; color: #2D3748; margin-top: 0; margin-bottom: 15px;">Your Secure SSO Login Code</h2>
          <p style="font-size: 16px; line-height: 1.6; color: #4A5568; margin-bottom: 20px;">
            Hello, please use the following one-time password (OTP) code to log in passwordlessly to your SkillUp account:
          </p>
          <div style="background-color: #EDF2F7; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 25px;">
            <span style="font-family: monospace; font-size: 36px; font-weight: 800; color: #2D3748; letter-spacing: 4px;">${otp}</span>
          </div>
          <p style="font-size: 14px; color: #718096; margin: 0;">This code is valid for 5 minutes. If you did not request this login code, you can safely ignore this email.</p>
        </div>
      </div>
    `;
    const mailResult = await sendMail({
      to: email,
      subject: `[SkillUp] Secure SSO Login Code: ${otp}`,
      body: mailBody,
      type: 'sso',
      otp
    });

    res.status(200).json({ 
      message: mailResult.success 
        ? 'Secure SSO code sent to your corporate email!' 
        : `SSO code logged in simulated outbox (SMTP dispatch failed: ${mailResult.error})`,
      smtpSuccess: mailResult.success,
      mockSentCode: otp,
      previewUrl: mailResult.previewUrl
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.verifySsoOtp = async (req, res) => {
  try {
    const email = req.body.email?.trim()?.toLowerCase();
    const otp = req.body.otp?.trim();

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP code are required' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (!user.ssoOtp || user.ssoOtp !== otp || Date.now() > user.ssoOtpExpires) {
      return res.status(400).json({ message: 'Invalid or expired secure SSO code' });
    }

    // Success! Clear OTP
    user.ssoOtp = undefined;
    user.ssoOtpExpires = undefined;
    await user.save();

    const token = jwt.sign(
      { userId: user._id, role: user.role, fullName: user.fullName, sector: user.sector || user.department || 'Global', department: user.department },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        name: user.fullName,
        role: user.role,
        email: user.email,
        sector: user.sector,
        department: user.department
      },
      msg: "SSO Login Successful"
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const crypto = require('crypto');
    const email = req.body.email?.trim()?.toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      // Return generic success to prevent email enumeration
      return res.status(200).json({
        message: 'If an account exists for this email, a verification reset code has been sent.',
        smtpSuccess: true
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    user.resetPasswordOtp = crypto.createHash('sha256').update(otp).digest('hex');
    user.resetPasswordExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
    user.resetPasswordAttempts = 0;
    await user.save();

    const { sendMail } = require('../utils/mailer');
    const mailBody = `
      <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A202C;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #6B46C1; font-weight: 800; font-size: 32px; letter-spacing: -1px; margin: 0;">SkillUp</h1>
          <p style="color: #718096; font-size: 14px; margin: 5px 0 0 0;">Internal Corporate Learning Platform</p>
        </div>
        <div style="background-color: #F7FAFC; border-radius: 16px; padding: 30px; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
          <h2 style="font-size: 20px; font-weight: 700; color: #2D3748; margin-top: 0; margin-bottom: 15px;">Reset Your Password</h2>
          <p style="font-size: 16px; line-height: 1.6; color: #4A5568; margin-bottom: 20px;">
            Hello${user.fullName ? ` ${user.fullName}` : ''}, please use the following secure 6-digit code to complete resetting your SkillUp account password:
          </p>
          <div style="background-color: #EDF2F7; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 25px;">
            <span style="font-family: monospace; font-size: 36px; font-weight: 800; color: #2D3748; letter-spacing: 4px;">${otp}</span>
          </div>
          <p style="font-size: 14px; color: #718096; margin: 0;">This code will expire in 10 minutes. If you did not request a password reset, please contact your security administrator.</p>
        </div>
      </div>
    `;
    const mailResult = await sendMail({
      to: email,
      subject: `[SkillUp] Password Reset Verification Code`,
      body: mailBody,
      type: 'forgot-password',
      otp
    });

    if (!mailResult.success) {
      return res.status(502).json({
        message: 'Unable to send verification email right now. Please try again later.',
        smtpSuccess: false
      });
    }

    res.status(200).json({
      message: 'Verification reset code sent to your email!',
      smtpSuccess: true
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const crypto = require('crypto');
    const email = req.body.email?.trim()?.toLowerCase();
    const otp = req.body.otp?.trim();
    const newPassword = req.body.newPassword?.trim();

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters long' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'Invalid or expired verification reset code' });

    if (!user.resetPasswordOtp || !user.resetPasswordExpires || Date.now() > user.resetPasswordExpires) {
      user.resetPasswordOtp = undefined;
      user.resetPasswordExpires = undefined;
      user.resetPasswordAttempts = 0;
      await user.save();
      return res.status(400).json({ message: 'Invalid or expired verification reset code' });
    }

    if ((user.resetPasswordAttempts || 0) >= 5) {
      user.resetPasswordOtp = undefined;
      user.resetPasswordExpires = undefined;
      user.resetPasswordAttempts = 0;
      await user.save();
      return res.status(429).json({ message: 'Too many invalid attempts. Please request a new verification code.' });
    }

    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    if (user.resetPasswordOtp !== otpHash) {
      user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;
      await user.save();
      return res.status(400).json({ message: 'Invalid or expired verification reset code' });
    }

    // Hash & update
    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordOtp = undefined;
    user.resetPasswordExpires = undefined;
    user.resetPasswordAttempts = 0;
    await user.save();

    const token = jwt.sign(
      { userId: user._id, role: user.role, fullName: user.fullName, sector: user.sector || user.department || 'Global', department: user.department },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        name: user.fullName,
        role: user.role,
        email: user.email,
        sector: user.sector,
        department: user.department
      },
      message: 'Password successfully updated!'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.userId || req.user._id;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Incorrect current password' });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({ message: 'Password updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { role } = req.user;
    if (role !== 'admin' && role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const userIdToDelete = req.params.id;

    const userToDelete = await User.findById(userIdToDelete);
    if (!userToDelete) {
      return res.status(404).json({ message: 'User not found' });
    }

    await User.findByIdAndDelete(userIdToDelete);

    res.status(200).json({ 
      message: 'User deleted permanently from database.'
    });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: err.message });
  }
};

// ── Bulk Upload Helpers & Endpoints ───────────────────────────────────────────

const BULK_ALLOWED_ROLES = ['employee', 'instructor', 'admin'];
const BULK_ALLOWED_GENDERS = ['male', 'female'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeCellText = (cellValue) => {
  if (cellValue === null || cellValue === undefined) return '';
  if (typeof cellValue === 'object') {
    if (cellValue.text !== undefined) return String(cellValue.text).trim();
    if (Array.isArray(cellValue.richText)) {
      return cellValue.richText.map((part) => part.text || '').join('').trim();
    }
    if (cellValue.result !== undefined) return String(cellValue.result).trim();
  }
  return String(cellValue).trim();
};

const normalizeHeaderKey = (header) =>
  String(header || '')
    .toLowerCase()
    .replace(/\(optional\)/g, '')
    .replace(/[^a-z0-9]/g, '');

const HEADER_FIELD_MAP = {
  fullname: 'fullName',
  name: 'fullName',
  employeename: 'fullName',
  employeefullname: 'fullName',
  email: 'email',
  emailaddress: 'email',
  corporateemail: 'email',
  password: 'password',
  role: 'role',
  corporaterole: 'role',
  company: 'companyName',
  companyname: 'companyName',
  branch: 'branch',
  department: 'department',
  sector: 'department',
  nationality: 'nationality',
  gender: 'gender',
};

const matchBranch = (rawBranch) => {
  if (!rawBranch) return null;
  const normalized = rawBranch.trim().toLowerCase();
  return BRANCHES.find((b) => b.toLowerCase() === normalized) || null;
};

exports.downloadBulkTemplate = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Eram LMS';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Users', {
      views: [{ state: 'frozen', ySplit: 1 }],
    });

    sheet.columns = [
      { header: 'Full Name *', key: 'fullName', width: 24 },
      { header: 'Email *', key: 'email', width: 30 },
      { header: 'Password (Optional)', key: 'password', width: 22 },
      { header: 'Role', key: 'role', width: 16 },
      { header: 'Company', key: 'companyName', width: 16 },
      { header: 'Branch', key: 'branch', width: 22 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Nationality', key: 'nationality', width: 18 },
      { header: 'Gender', key: 'gender', width: 14 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
    headerRow.height = 24;

    sheet.addRow({
      fullName: 'John Doe',
      email: 'john.doe@eramhcm.com',
      password: 'TempPass@123',
      role: 'employee',
      companyName: DEFAULT_COMPANY,
      branch: BRANCHES[0],
      department: 'IT',
      nationality: 'Global',
      gender: 'male',
    });

    sheet.addRow({
      fullName: 'Jane Smith',
      email: 'jane.smith@eramhcm.com',
      password: '',
      role: 'instructor',
      companyName: DEFAULT_COMPANY,
      branch: BRANCHES[1],
      department: 'Engineering',
      nationality: 'Global',
      gender: 'female',
    });

    // Add Excel data-validation dropdowns for rows 2..500
    const roleFormula = `"${BULK_ALLOWED_ROLES.join(',')}"`;
    const branchFormula = `"${BRANCHES.join(',')}"`;
    const genderFormula = `"${BULK_ALLOWED_GENDERS.join(',')}"`;

    for (let rowIdx = 2; rowIdx <= 500; rowIdx++) {
      sheet.getCell(`D${rowIdx}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [roleFormula],
      };
      sheet.getCell(`F${rowIdx}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [branchFormula],
      };
      sheet.getCell(`I${rowIdx}`).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [genderFormula],
      };
    }

    const instructions = workbook.addWorksheet('Instructions');
    instructions.columns = [
      { header: 'Column', key: 'column', width: 24 },
      { header: 'Required', key: 'required', width: 12 },
      { header: 'Allowed Values / Notes', key: 'notes', width: 65 },
    ];
    instructions.getRow(1).font = { bold: true };
    const guideRows = [
      { column: 'Full Name *', required: 'Yes', notes: 'Employee full name.' },
      { column: 'Email *', required: 'Yes', notes: 'Valid unique corporate email address.' },
      { column: 'Password (Optional)', required: 'No', notes: 'Leave blank if not known. Admins can set a password later via Edit Employee.' },
      { column: 'Role', required: 'No', notes: `Defaults to "employee". Allowed: ${BULK_ALLOWED_ROLES.join(', ')}.` },
      { column: 'Company', required: 'No', notes: `Defaults to "${DEFAULT_COMPANY}".` },
      { column: 'Branch', required: 'No', notes: `Allowed: ${BRANCHES.join(', ')}.` },
      { column: 'Department', required: 'No', notes: 'e.g. IT, Finance, Human Resources, Operations, Engineering, Recruitment, Sales. Defaults to General.' },
      { column: 'Nationality', required: 'No', notes: 'Defaults to Global.' },
      { column: 'Gender', required: 'No', notes: 'Allowed: male, female (or leave blank).' },
    ];
    guideRows.forEach((r) => instructions.addRow(r));

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="user_bulk_upload_template.xlsx"'
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error('Download bulk template error:', err);
    res.status(500).json({ message: 'Failed to generate template', error: err.message });
  }
};

const parseBulkWorkbook = async (file) => {
  const originalName = (file.originalname || '').toLowerCase();
  const workbook = new ExcelJS.Workbook();

  if (originalName.endsWith('.csv')) {
    const stream = Readable.from(file.buffer);
    await workbook.csv.read(stream);
  } else {
    await workbook.xlsx.load(file.buffer);
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet || worksheet.rowCount < 2) {
    const err = new Error('The uploaded file is empty or missing data rows.');
    err.status = 400;
    throw err;
  }

  const headerRow = worksheet.getRow(1);
  const colFieldMap = {};
  headerRow.eachCell((cell, colNumber) => {
    const key = normalizeHeaderKey(normalizeCellText(cell.value));
    if (HEADER_FIELD_MAP[key]) {
      colFieldMap[colNumber] = HEADER_FIELD_MAP[key];
    }
  });

  const mappedFields = new Set(Object.values(colFieldMap));
  if (!mappedFields.has('fullName') || !mappedFields.has('email')) {
    const err = new Error('Invalid template headers. "Full Name" and "Email" columns are required.');
    err.status = 400;
    throw err;
  }

  const parsedRows = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const record = {};
    let hasAnyValue = false;

    Object.entries(colFieldMap).forEach(([colIdx, field]) => {
      const val = normalizeCellText(row.getCell(Number(colIdx)).value);
      if (val !== '') hasAnyValue = true;
      record[field] = val;
    });

    if (hasAnyValue) {
      parsedRows.push({ rowNumber, ...record });
    }
  });

  if (parsedRows.length === 0) {
    const err = new Error('No valid data rows found in the uploaded file.');
    err.status = 400;
    throw err;
  }

  return parsedRows;
};

const validateBulkRow = (row) => {
  const fullName = (row.fullName || '').trim();
  const email = (row.email || '').trim().toLowerCase();
  const rawPassword = (row.password || '').trim();
  const rawRole = (row.role || 'employee').trim().toLowerCase();
  const companyName = (row.companyName || '').trim() || DEFAULT_COMPANY;
  const rawBranch = (row.branch || '').trim();
  const department = (row.department || '').trim() || 'General';
  const nationality = (row.nationality || '').trim() || 'Global';
  const rawGender = (row.gender || '').trim().toLowerCase();

  if (!fullName) {
    return { error: 'Full Name is required.', email: email || '—', fullName: '—' };
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return { error: 'Valid Email is required.', email: row.email || '—', fullName };
  }
  if (!BULK_ALLOWED_ROLES.includes(rawRole)) {
    return {
      error: `Invalid role "${row.role}". Allowed: ${BULK_ALLOWED_ROLES.join(', ')}.`,
      email,
      fullName,
    };
  }

  let resolvedBranch = null;
  if (rawBranch) {
    resolvedBranch = matchBranch(rawBranch);
    if (!resolvedBranch) {
      return {
        error: `Invalid branch "${rawBranch}". Allowed: ${BRANCHES.join(', ')}.`,
        email,
        fullName,
      };
    }
  }

  if (rawGender && !BULK_ALLOWED_GENDERS.includes(rawGender)) {
    return {
      error: `Invalid gender "${row.gender}". Allowed: male, female.`,
      email,
      fullName,
    };
  }

  return {
    data: {
      fullName,
      email,
      rawPassword,
      role: rawRole,
      companyName,
      branch: resolvedBranch,
      department,
      nationality,
      gender: rawGender,
    },
  };
};

exports.checkBulkUpload = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: 'Please select an .xlsx or .csv file.' });
    }

    const parsedRows = await parseBulkWorkbook(req.file);
    const candidateEmails = parsedRows
      .map((r) => (r.email || '').trim().toLowerCase())
      .filter((e) => EMAIL_REGEX.test(e));

    const existingUsers = await User.find({
      email: { $in: candidateEmails },
      lmsStatus: { $ne: 'inactive' },
    }).select('email fullName');

    const existingByEmail = new Map(
      existingUsers.map((u) => [u.email.toLowerCase(), u])
    );

    const seenInFile = new Set();
    const existingRecords = [];
    const invalidRecords = [];
    const newRecords = [];

    for (const row of parsedRows) {
      const validated = validateBulkRow(row);
      if (validated.error) {
        invalidRecords.push({
          row: row.rowNumber,
          fullName: validated.fullName,
          email: validated.email,
          reason: validated.error,
        });
        continue;
      }

      const { data } = validated;
      if (seenInFile.has(data.email)) {
        existingRecords.push({
          row: row.rowNumber,
          fullName: data.fullName,
          email: data.email,
          reason: 'Duplicate email in file',
        });
        continue;
      }
      seenInFile.add(data.email);

      if (existingByEmail.has(data.email)) {
        existingRecords.push({
          row: row.rowNumber,
          fullName: data.fullName,
          email: data.email,
          reason: 'Already exists in system',
        });
        continue;
      }

      newRecords.push({
        row: row.rowNumber,
        fullName: data.fullName,
        email: data.email,
        role: data.role,
        companyName: data.companyName,
        branch: data.branch,
        department: data.department,
      });
    }

    res.status(200).json({
      totalRows: parsedRows.length,
      newCount: newRecords.length,
      existingCount: existingRecords.length,
      invalidCount: invalidRecords.length,
      existingRecords,
      invalidRecords,
      newRecords,
    });
  } catch (err) {
    console.error('Check bulk upload error:', err);
    res.status(err.status || 500).json({ message: err.message || 'Failed to check file' });
  }
};

exports.bulkUploadUsers = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: 'Please upload an .xlsx or .csv file.' });
    }

    const parsedRows = await parseBulkWorkbook(req.file);

    const creator = req.user.userId ? await User.findById(req.user.userId).lean() : null;
    const creatorCompanyId = creator?.companyId || null;

    const candidateEmails = parsedRows
      .map((r) => (r.email || '').trim().toLowerCase())
      .filter((e) => EMAIL_REGEX.test(e));

    const existingUsers = await User.find({
      email: { $in: candidateEmails },
    });
    const existingByEmail = new Map(
      existingUsers.map((u) => [u.email.toLowerCase(), u])
    );

    const seenInFile = new Set();
    const errors = [];
    let createdCount = 0;
    let reactivatedCount = 0;
    let skippedCount = 0;

    for (const row of parsedRows) {
      const validated = validateBulkRow(row);
      if (validated.error) {
        errors.push({ row: row.rowNumber, email: validated.email, reason: validated.error });
        continue;
      }

      const { data } = validated;

      if (seenInFile.has(data.email)) {
        skippedCount++;
        continue;
      }
      seenInFile.add(data.email);

      const existing = existingByEmail.get(data.email);
      if (existing && existing.lmsStatus !== 'inactive') {
        skippedCount++;
        continue;
      }

      const hashedPassword = data.rawPassword ? await bcrypt.hash(data.rawPassword, 10) : undefined;
      const scopedCompanyId = req.user.role !== 'super_admin' ? creatorCompanyId : (creatorCompanyId || null);

      try {
        let savedUser;
        if (existing) {
          existing.fullName = data.fullName;
          existing.email = data.email;
          if (hashedPassword) existing.password = hashedPassword;
          existing.role = data.role;
          existing.companyName = data.companyName;
          existing.branch = data.branch;
          existing.department = data.department;
          existing.nationality = data.nationality;
          existing.gender = data.gender || '';
          existing.companyId = scopedCompanyId;
          existing.lmsStatus = 'active';
          savedUser = await existing.save();
          reactivatedCount++;
        } else {
          const newUser = new User({
            fullName: data.fullName,
            email: data.email,
            ...(hashedPassword ? { password: hashedPassword } : {}),
            role: data.role,
            companyName: data.companyName,
            branch: data.branch,
            department: data.department,
            nationality: data.nationality,
            gender: data.gender || '',
            companyId: scopedCompanyId,
          });
          savedUser = await newUser.save();
          createdCount++;
        }

        await autoEnrollPendingInvites(savedUser);
      } catch (saveErr) {
        errors.push({
          row: row.rowNumber,
          email: data.email,
          reason: saveErr.message || 'Failed to save user.',
        });
      }
    }

    res.status(200).json({
      message: 'Bulk upload processed',
      totalRows: parsedRows.length,
      createdCount,
      reactivatedCount,
      skippedCount,
      failedCount: errors.length,
      errors,
    });
  } catch (err) {
    console.error('Bulk upload users error:', err);
    res.status(err.status || 500).json({ message: err.message || 'Failed to process bulk upload', error: err.message });
  }
};
