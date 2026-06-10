const CourseBundle = require('../models/CourseBundle');
const Course = require('../models/Course');
const CourseInvite = require('../models/CourseInvite');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const { sendMail } = require('../utils/mailer');

exports.createBundle = async (req, res) => {
  try {
    const { title, description, courses } = req.body;
    const userId = req.user.userId;

    if (!title) {
      return res.status(400).json({ message: 'Bundle title is required' });
    }
    if (!courses || !Array.isArray(courses) || courses.length === 0) {
      return res.status(400).json({ message: 'At least one course is required to create a bundle' });
    }

    const bundle = new CourseBundle({
      title,
      description,
      courses,
      createdBy: userId
    });

    await bundle.save();
    res.status(201).json({ message: 'Course Bundle created successfully', bundle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getBundles = async (req, res) => {
  try {
    const bundles = await CourseBundle.find()
      .populate('courses', 'title description thumbnail passingScore')
      .populate('createdBy', 'fullName email');
    res.status(200).json(bundles);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.inviteBundle = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const { email, dueDate } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Email address is required to invite a student.' });
    }

    const targetEmail = String(email).toLowerCase().trim();
    const bundle = await CourseBundle.findById(bundleId).populate('courses');
    if (!bundle) return res.status(404).json({ message: 'Course Bundle not found' });

    // Generate unified OTP code for the entire bundle
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Create course invites and auto-enrollments for each course in the bundle
    const inviteRecords = [];
    const courseTitles = [];

    for (const course of bundle.courses) {
      courseTitles.push(course.title);

      const invite = new CourseInvite({
        courseId: course._id,
        email: targetEmail,
        otp,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        bundleId: bundle._id
      });
      await invite.save();
      inviteRecords.push(invite);

      // Auto-enroll if the target user is already registered in the system
      const userTarget = await User.findOne({ email: targetEmail });
      if (userTarget) {
        const existingEnrollment = await Enrollment.findOne({ userId: userTarget._id, courseId: course._id });
        if (existingEnrollment) {
          existingEnrollment.bundleId = bundle._id;
          if (dueDate) {
            existingEnrollment.dueDate = new Date(dueDate);
          }
          await existingEnrollment.save();
        } else {
          const newEnrollment = new Enrollment({
            userId: userTarget._id,
            courseId: course._id,
            status: 'Not Started',
            progress: 0,
            completedSections: [],
            dueDate: dueDate ? new Date(dueDate) : undefined,
            bundleId: bundle._id
          });
          await newEnrollment.save();
        }
      }
    }

    // Build gorgeous unified email body detailing the complete Course Bundle
    const firstCourseId = bundle.courses && bundle.courses[0] ? (bundle.courses[0]._id || bundle.courses[0]) : '';
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const inviteUrl = `${frontendUrl}/course/${firstCourseId}?otp=${otp}`;
    const formattedDate = dueDate ? new Date(dueDate).toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    }) : 'No deadline';

    const courseListHtml = courseTitles.map(t => `
      <li style="font-size: 15px; margin-bottom: 8px; color: #4A5568; font-weight: 500;">📚 ${t}</li>
    `).join('');

    const mailBody = `
      <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A202C;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #6B46C1; font-weight: 800; font-size: 32px; letter-spacing: -1px; margin: 0;">SkillUp</h1>
          <p style="color: #718096; font-size: 14px; margin: 5px 0 0 0;">Internal Corporate Learning Platform</p>
        </div>
        <div style="background-color: #F7FAFC; border-radius: 16px; padding: 30px; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
          <h2 style="font-size: 20px; font-weight: 700; color: #2D3748; margin-top: 0; margin-bottom: 15px;">New Course Bundle Assigned</h2>
          <p style="font-size: 16px; line-height: 1.6; color: #4A5568; margin-bottom: 20px;">
            Hello, you have been invited to complete the following course bundle:
          </p>
          <div style="background-color: #EDF2F7; border-radius: 12px; padding: 20px; margin-bottom: 25px;">
            <h3 style="margin-top: 0; color: #2D3748; font-size: 16px; font-weight: 700;">📦 ${bundle.title}</h3>
            <p style="font-size: 14px; color: #4A5568; margin-bottom: 15px;">${bundle.description || ''}</p>
            <ul style="margin: 0; padding-left: 20px;">
              ${courseListHtml}
            </ul>
          </div>
          <div style="background-color: #EDF2F7; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 25px;">
            <span style="font-size: 12px; color: #718096; text-transform: uppercase; letter-spacing: 1px; display: block; margin-bottom: 5px;">Unified Access OTP</span>
            <span style="font-family: monospace; font-size: 36px; font-weight: 800; color: #2D3748; letter-spacing: 4px;">${otp}</span>
          </div>
          <div style="margin-bottom: 30px; border-left: 4px solid #E53E3E; padding-left: 15px;">
            <span style="font-size: 13px; color: #E53E3E; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Unified Due Date</span>
            <p style="font-size: 16px; font-weight: 700; color: #2D3748; margin: 4px 0 0 0;">${formattedDate}</p>
          </div>
          <div style="text-align: center;">
            <a href="${inviteUrl}" style="display: inline-block; background: linear-gradient(135deg, #6B46C1 0%, #4D2DB7 100%); color: #FFFFFF; font-weight: 700; font-size: 16px; padding: 16px 32px; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(107, 70, 193, 0.25);">Accept Bundle & Start Learning</a>
          </div>
        </div>
        <div style="text-align: center; margin-top: 30px;">
          <p style="font-size: 12px; color: #A0AEC0; margin: 0;">This email is a secure system notification generated by the SkillUp E-Learning platform.</p>
        </div>
      </div>
    `;

    const mailResult = await sendMail({
      to: targetEmail,
      subject: `[SkillUp] Bundle Invite: ${bundle.title}`,
      body: mailBody,
      type: 'course-invite',
      otp
    });

    res.status(201).json({
      message: mailResult.success
        ? `Bundle invite generated successfully for ${targetEmail}. OTP is: ${otp}`
        : `Bundle invite logged in simulated outbox (SMTP dispatch failed: ${mailResult.error})`,
      smtpSuccess: mailResult.success,
      otp,
      invites: inviteRecords
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteBundle = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const bundle = await CourseBundle.findById(bundleId);
    if (!bundle) {
      return res.status(404).json({ message: 'Course Bundle not found' });
    }
    await CourseBundle.findByIdAndDelete(bundleId);
    res.status(200).json({ message: 'Course Bundle deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateBundle = async (req, res) => {
  try {
    const { bundleId } = req.params;
    const { title, description, courses } = req.body;

    const bundle = await CourseBundle.findById(bundleId);
    if (!bundle) {
      return res.status(404).json({ message: 'Course Bundle not found' });
    }

    if (title !== undefined) bundle.title = title;
    if (description !== undefined) bundle.description = description;
    if (courses !== undefined) {
      if (!Array.isArray(courses) || courses.length === 0) {
        return res.status(400).json({ message: 'At least one course is required in the bundle' });
      }
      bundle.courses = courses;
    }

    await bundle.save();
    res.status(200).json({ message: 'Course Bundle updated successfully', bundle });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


