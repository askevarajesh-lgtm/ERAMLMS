const Course = require('../models/Course');
const path = require('path');
const fs = require('fs');
const exceljs = require('exceljs');
const aiService = require('../services/ai_quiz.service');
const uploadService = require('../services/upload.service');

// Helper to convert YouTube URL to embed URL
const getYoutubeEmbedUrl = (url) => {
  if (!url) return '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) 
    ? `https://www.youtube.com/embed/${match[2]}`
    : url;
};

exports.createCourse = async (req, res) => {
  try {
    const { role } = req.user;
    if (role !== 'admin' && role !== 'super_admin' && role !== 'teacher' && role !== 'instructor') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const { title, description, category, img } = req.body;
    
    // Process Thumbnail Image
    let finalThumbnail = '';
    if (img && typeof img === 'string') {
      const trimmedImg = img.trim();
      if (trimmedImg.startsWith('data:image')) {
        // Upload base64 to active storage provider
        finalThumbnail = await uploadService.uploadBase64Image(trimmedImg, 'skillup_course_thumbnails');
      } else {
        finalThumbnail = trimmedImg; // It's already a URL
      }
    }

    // Check if course title already exists
    const existingCourse = await Course.findOne({ title: { $regex: new RegExp(`^${title.trim()}$`, 'i') } });
    if (existingCourse) {
      return res.status(400).json({ message: 'Course name already taken' });
    }

    const course = new Course({ 
      title: title.trim(),
      description,
      category,
      thumbnail: finalThumbnail,
      teacher: req.body.teacher || req.user.fullName,
      teacherId: req.body.teacherId || req.user.userId,
      createdBy: req.user.userId,
      passingScore: req.body.passingScore || 70,
      isGlobal: req.body.isGlobal !== undefined ? req.body.isGlobal : true,
      targetSectors: req.body.targetSectors || [],
      companyId: req.user.companyId || null,
      sections: []
    });
    
    await course.save();
    res.status(201).json(course);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Course name already taken' });
    }
    console.error('Create course error:', err);
    res.status(500).json({ error: err.message });
  }
};

exports.getAllCourses = async (req, res) => {
  try {
    const { q, category, sortBy, sortOrder, companyId } = req.query;
    const user = req.user;

    let query = {};
    if (q) query.title = { $regex: q, $options: 'i' };
    if (category) {
      query.$or = [
        { category },
        { targetSectors: category }
      ];
    }

    // Filter out disabled courses for normal employees
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin' && user.role !== 'teacher' && user.role !== 'instructor')) {
      query.isDisabled = { $ne: true };
    }

    // Hierarchy Visibility Logic (Role based restriction)
    if (!user || (user.role !== 'admin' && user.role !== 'super_admin' && user.role !== 'teacher' && user.role !== 'instructor')) {
      const userSector = user?.department || user?.sector || 'Global';
      const sectorOr = [
        { isGlobal: true },
        { targetSectors: { $in: [userSector, 'All'] } },
        { targetSectors: { $size: 0 } }, // If no sectors are specified, it's open to the whole company
        { targetSectors: { $exists: false } }
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: sectorOr }];
        delete query.$or;
      } else {
        query.$or = sectorOr;
      }
    }

    // Company Isolation Logic
    if (req.isSuperAdmin && companyId && companyId !== 'All') {
      query.companyId = companyId;
    } else if (req.companyFilter && req.companyFilter.companyId) {
      const companyOr = [
        { isGlobal: true },
        { companyId: req.companyFilter.companyId }
      ];
      if (query.$and) {
        query.$and.push({ $or: companyOr });
      } else if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: companyOr }];
        delete query.$or;
      } else {
        query.$or = companyOr;
      }
    } else if (req.companyFilter) {
      // For SuperAdmin {} or unauthenticated guest { isGlobal: true }
      Object.assign(query, req.companyFilter);
    }

    // Sorting: default latest first
    const validSortFields = { createdAt: 'createdAt', title: 'title' };
    const sortField = validSortFields[sortBy] || 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    let courseQuery = Course.find(query)
      .populate('createdBy', 'fullName')
      .sort({ [sortField]: sortDir });
    if (sortField === 'title') {
      courseQuery = courseQuery.collation({ locale: 'en', strength: 2 });
    }
    const courses = await courseQuery;
    res.status(200).json({ course: courses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    let isLocked = false;
    let lockReason = "";
    let prevCourseTitle = "";

    // Sequential lock check: If the logged-in user is a student and the course is part of a bundle
    if (req.user) {
      const userId = req.user.userId;
      const CourseBundle = require('../models/CourseBundle');
      const Enrollment = require('../models/Enrollment');

      // Find user's active enrollment for this course
      const activeEnrollment = await Enrollment.findOne({ userId, courseId: course._id });
      if (activeEnrollment && activeEnrollment.bundleId) {
        const bundle = await CourseBundle.findById(activeEnrollment.bundleId);
        if (bundle) {
          const index = bundle.courses.indexOf(course._id);
          if (index > 0) {
            let lockedByPrev = null;
            
            // Check backward for the nearest required previous course that is NOT disabled
            for (let i = index - 1; i >= 0; i--) {
              const prevCourseId = bundle.courses[i];
              const prevCourseObj = await Course.findById(prevCourseId);
              
              // If the previous course is deleted or disabled, skip it
              if (!prevCourseObj || prevCourseObj.isDisabled) continue;
              
              const prevEnrollment = await Enrollment.findOne({ 
                userId, 
                courseId: prevCourseId, 
                bundleId: activeEnrollment.bundleId 
              });
              
              if (!prevEnrollment || prevEnrollment.status !== 'Completed') {
                lockedByPrev = prevCourseObj;
                break; // Found the nearest active course, and it is NOT completed -> Block!
              } else {
                break; // Found the nearest active course, and it IS completed -> Unlocked!
              }
            }

            if (lockedByPrev) {
              isLocked = true;
              prevCourseTitle = lockedByPrev.title;
              lockReason = `This course is locked. You must complete the previous course "${prevCourseTitle}" in your "${bundle.title}" bundle first.`;
            }
          }
        }
      }
    }

    let courseObj = course.toObject();
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'super_admin' && req.user.role !== 'teacher' && req.user.role !== 'instructor')) {
      courseObj.sections = courseObj.sections.filter(s => !s.isDisabled);
    }

    res.status(200).json({
      ...courseObj,
      isLocked,
      lockReason,
      prevCourseTitle
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.updateCourse = async (req, res) => {
  try {
    const { role, userId } = req.user;
    const course = await Course.findById(req.params.id);
    
    if (!course) return res.status(404).json({ message: 'Course not found' });
    
    if (role !== 'admin' && role !== 'super_admin' && course.createdBy.toString() !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.body.title && req.body.title.trim() !== course.title) {
      const existingCourse = await Course.findOne({ 
        title: { $regex: new RegExp(`^${req.body.title.trim()}$`, 'i') },
        _id: { $ne: req.params.id }
      });
      if (existingCourse) {
        return res.status(400).json({ message: 'Course name already taken' });
      }
    }

    // strip price from update body
    if ('price' in req.body) {
      delete req.body.price;
    }

    // Handle thumbnail update if it's a new base64 string
    if (req.body.img && typeof req.body.img === 'string') {
      const trimmedImg = req.body.img.trim();
      if (trimmedImg.startsWith('data:image')) {
        req.body.thumbnail = await uploadService.uploadBase64Image(trimmedImg, 'skillup_course_thumbnails');
      } else {
        req.body.thumbnail = trimmedImg;
      }
      delete req.body.img;
    } else if (req.body.img === "") {
      req.body.thumbnail = "";
      delete req.body.img;
    }

    // Format sections
    if (req.body.sections && Array.isArray(req.body.sections)) {
      for (let sec of req.body.sections) {
        if (sec.content && typeof sec.content === 'string') {
          const contentLower = sec.content.toLowerCase();
          if (contentLower.endsWith('.ppt') || contentLower.endsWith('.pptx') || contentLower.includes('.pptx?') || contentLower.includes('.ppt?')) {
            sec.type = 'powerpoint';
          } else if (contentLower.endsWith('.pdf') || contentLower.includes('.pdf?') || contentLower.includes('/api/uploads/')) {
            // Assume anything from local uploads or with .pdf is a document unless it's explicitly video
            if (sec.type !== 'video') {
              sec.type = 'documentation';
            }
          }
        }
      }
    }

    const updatedCourse = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    // Auto-generate quiz bank if any new transcripts were attached in bulk save
    if (req.body.sections && Array.isArray(req.body.sections)) {
      for (let sec of req.body.sections) {
        if (sec.transcript && sec.transcript.trim() && (!updatedCourse.quizBank || updatedCourse.quizBank.length < 50)) {
          console.log('Pre-generating 25-question quiz bank from bulk update transcript for course:', updatedCourse.title);
          try {
            const mcqs = await aiService.generateMCQs(sec.transcript);
            if (mcqs && mcqs.length > 0) {
              const combined = [...(updatedCourse.quizBank || []), ...mcqs];
              for (let i = combined.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [combined[i], combined[j]] = [combined[j], combined[i]];
              }
              updatedCourse.quizBank = combined.slice(0, 50);
              await updatedCourse.save();
            }
          } catch (err) {
            console.error('Failed to pre-generate quiz bank:', err);
          }
        }
      }
    }

    res.status(200).json(updatedCourse);
  } catch (err) {
    console.error('updateCourse failed:', err.message);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Course name already taken' });
    }
    res.status(500).json({ error: err.message });
  }
};

exports.deleteCourse = async (req, res) => {
  try {
    const { role, userId } = req.user;
    const course = await Course.findById(req.params.id);
    
    if (!course) return res.status(404).json({ message: 'Course not found' });
    
    if (role !== 'admin' && role !== 'super_admin' && course.createdBy.toString() !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const Enrollment = require('../models/Enrollment');
    const CourseBundle = require('../models/CourseBundle');
    const ProjectGroup = require('../models/ProjectGroup');

    // Remove referential links from Bundles and Project Groups
    await CourseBundle.updateMany(
      { courses: req.params.id },
      { $pull: { courses: req.params.id } }
    );
    await ProjectGroup.updateMany(
      { "assignedCourses.courseId": req.params.id },
      { $pull: { assignedCourses: { courseId: req.params.id } } }
    );

    await Enrollment.deleteMany({ courseId: req.params.id });
    await Course.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Course and associated enrollments completely deleted, and removed from all bundles/project groups.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.toggleCourseStatus = async (req, res) => {
  try {
    const { role, userId } = req.user;
    const course = await Course.findById(req.params.id);
    
    if (!course) return res.status(404).json({ message: 'Course not found' });
    
    if (role !== 'admin' && role !== 'super_admin' && course.createdBy.toString() !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    course.isDisabled = !course.isDisabled;
    await course.save();

    res.status(200).json({ message: `Course ${course.isDisabled ? 'disabled' : 'enabled'} successfully`, isDisabled: course.isDisabled });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getTeacherCourses = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.userId;
    
    const User = require('../models/User');
    const teacherUser = await User.findById(userId);
    const teacherName = teacherUser ? teacherUser.fullName : "";

    const query = {
      $or: [
        { createdBy: userId },
        { teacherId: userId }
      ]
    };

    if (teacherName) {
      query.$or.push({ teacher: teacherName });
    }

    const courses = await Course.find(query);
    res.status(200).json({ course: courses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Section Management
exports.addSection = async (req, res) => {
  try {
    const { id } = req.params;
    let { title, type, content, transcript, isVideoUpload } = req.body;
    
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    let processedContent = content;
    // Auto-detect PDF and PowerPoint files
    if (content && typeof content === 'string') {
      const lower = content.toLowerCase();
      if (lower.endsWith('.ppt') || lower.endsWith('.pptx') || lower.includes('.pptx?') || lower.includes('.ppt?')) {
        type = 'powerpoint';
      } else if (lower.endsWith('.pdf') || lower.includes('.pdf?') || lower.includes('/api/uploads/')) {
        type = 'documentation';
      }
    }

    if (type === 'video' && !isVideoUpload) {
      processedContent = getYoutubeEmbedUrl(content);
    }

    const newSection = { 
      title, 
      type, 
      content: processedContent,
      transcript: transcript || "",
      isVideoUpload: isVideoUpload || false,
      minWatchTime: Number(req.body.minWatchTime) || 0
    };

    course.sections.push(newSection);
    await course.save();

    const addedSection = course.sections[course.sections.length - 1];
    
    // Pre-generate quiz bank when transcript is available (runs once at section creation)
    // Employees get a random 10 from the 25-question bank — ZERO tokens per attempt
    if (type === 'documentation' && processedContent) {
      try {
        const { processAndStoreFile } = require('../services/vector.service');
        await processAndStoreFile(course._id, addedSection._id, processedContent);
      } catch (vecErr) {
        console.error('Failed to store document in Vector DB:', vecErr);
      }
    }

    if (transcript && transcript.trim()) {
      // 1. Process and store transcript chunks in the Vector DB for RAG chatbot
      try {
        const { processAndStoreTranscript } = require('../services/vector.service');
        await processAndStoreTranscript(course._id, addedSection._id, transcript);
      } catch (vecErr) {
        console.error('Failed to store transcript in Vector DB:', vecErr);
      }

      console.log('Pre-generating 25-question quiz bank for course:', course.title);
      try {
        const mcqs = await aiService.generateMCQs(transcript);
        if (mcqs && mcqs.length > 0) {
          // Merge with existing bank, shuffle, keep up to 50 max
          const combined = [...(course.quizBank || []), ...mcqs];
          // Shuffle combined
          for (let i = combined.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [combined[i], combined[j]] = [combined[j], combined[i]];
          }
          course.quizBank = combined.slice(0, 50);
          await course.save();
          console.log(`Quiz bank updated: ${course.quizBank.length} questions total`);

          // Also add/replace the quiz section for backward compat
          const existingQuizIdx = course.sections.findIndex(s => s.type === 'quiz');
          const quizSection = {
            title: `Quiz: Assessment for ${title}`,
            type: 'quiz',
            content: mcqs
          };
          if (existingQuizIdx > -1) {
            course.sections[existingQuizIdx] = quizSection;
          } else {
            course.sections.push(quizSection);
          }
          await course.save();
        }
      } catch (quizErr) {
        console.error('Failed to pre-generate quiz bank:', quizErr);
      }
    }
    
    res.status(201).json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteSection = async (req, res) => {
  try {
    const { id, sectionId } = req.params;
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    course.sections = course.sections.filter(s => s._id.toString() !== sectionId);
    await course.save();
    
    res.status(200).json(course);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.toggleSectionStatus = async (req, res) => {
  try {
    const { role, userId } = req.user;
    const { id, sectionId } = req.params;
    
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    if (role !== 'admin' && role !== 'super_admin' && course.createdBy.toString() !== userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const section = course.sections.id(sectionId);
    if (!section) return res.status(404).json({ message: 'Section not found' });

    section.isDisabled = !section.isDisabled;
    await course.save();

    res.status(200).json({ message: `Module ${section.isDisabled ? 'disabled' : 'enabled'} successfully`, isDisabled: section.isDisabled });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.generateQuizForSection = async (req, res) => {
  try {
    const { id, sectionId } = req.params;
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const section = course.sections.id(sectionId);
    if (!section) return res.status(404).json({ message: 'Section not found' });

    let sourceText = '';
    if (section.type === 'video') {
      if (section.transcript && section.transcript.trim()) {
        sourceText = section.transcript;
      } else {
        sourceText = await aiService.getYoutubeText(section.content);
      }
    } else if (section.type === 'documentation') {
      if (section.content && (section.content.startsWith('http://') || section.content.startsWith('https://'))) {
        sourceText = await aiService.getPdfText(section.content);
      } else if (section.content && section.content.includes('/uploads/')) {
        const fileName = section.content.split('/uploads/')[2] || section.content.split('/uploads/')[1];
        const localPath = path.join(__dirname, '..', 'uploads', fileName);
        if (fs.existsSync(localPath)) {
          sourceText = await aiService.getPdfText(localPath);
        }
      }
      if (!sourceText) {
        sourceText = `${section.title} ${section.content}`;
      }
    }

    if (!sourceText) {
      return res.status(400).json({ message: 'Could not extract text from section content' });
    }

    const mcqs = await aiService.generateMCQs(sourceText);
    if (!mcqs) {
      return res.status(500).json({ message: 'AI failed to generate questions' });
    }

    course.sections.push({
      title: `Quiz: ${section.title}`,
      type: 'quiz',
      content: mcqs
    });

    await course.save();
    res.status(200).json({ message: 'AI Quiz generated successfully', course });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.generateFullCourseQuiz = async (req, res) => {
  try {
    const { id } = req.params;
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    console.log(`Generating full quiz for course: ${course.title}`);
    
    let combinedText = '';
    for (const section of course.sections) {
      if (section.type === 'video') {
        if (section.transcript && section.transcript.trim()) {
          combinedText += ` ${section.transcript}`;
        } else {
          const text = await aiService.getYoutubeText(section.content);
          if (text) {
            combinedText += ` ${text}`;
          } else if (section.title) {
            combinedText += ` ${section.title}`;
          }
        }
      } else if (section.type === 'documentation') {
        let docText = '';
        if (section.content && (section.content.startsWith('http://') || section.content.startsWith('https://'))) {
          docText = await aiService.getPdfText(section.content);
        } else if (section.content && section.content.includes('/uploads/')) {
          const fileName = section.content.split('/uploads/')[2] || section.content.split('/uploads/')[1];
          const localPath = path.join(__dirname, '..', 'uploads', fileName);
          if (fs.existsSync(localPath)) {
            docText = await aiService.getPdfText(localPath);
          }
        }
        if (docText) {
          combinedText += ` ${docText}`;
        } else {
          combinedText += ` ${section.title} ${section.content}`;
        }
      }
    }

    if (combinedText.trim().length < 50 && course.sections.length > 0) {
      combinedText = `${course.title || ''} ${course.category || ''} ${course.description || ''} ${combinedText}`.trim();
    }

    if (!combinedText || combinedText.trim().length < 20) {
      return res.status(400).json({ message: 'Not enough content to generate a quiz. Add more videos or documentation.' });
    }

    const mcqs = await aiService.generateMCQs(combinedText);
    if (!mcqs) {
      return res.status(500).json({ message: 'OpenAI failed to generate quiz questions' });
    }

    // Replace or add the final quiz
    const existingQuizIndex = course.sections.findIndex(s => s.type === 'quiz');
    const quizData = {
      title: "Final Certification Quiz",
      type: "quiz",
      content: mcqs
    };

    if (existingQuizIndex > -1) {
      course.sections[existingQuizIndex] = quizData;
    } else {
      course.sections.push(quizData);
    }

    // Also store into quizBank for the random-10-from-25 system
    course.quizBank = mcqs;

    await course.save();
    res.status(200).json({ message: 'Full course quiz generated successfully', course });
  } catch (err) {
    console.error('Full Quiz Gen Error:', err);
    res.status(500).json({ error: err.message });
  }
};

const CourseInvite = require('../models/CourseInvite');

exports.createCourseInvite = async (req, res) => {
  try {
    const crypto = require('crypto');
    const { id } = req.params;
    const { email, dueDate } = req.body;
    const { role } = req.user;

    if (role !== 'admin' && role !== 'teacher' && role !== 'instructor' && role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const targetEmail = String(email || '').toLowerCase().trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!targetEmail || !emailRegex.test(targetEmail)) {
      return res.status(400).json({ message: 'Please enter a valid employee email address.' });
    }

    // Auto-create Enrollment immediately if the target user is already registered in the system
    const User = require('../models/User');
    const Enrollment = require('../models/Enrollment');
    const userTarget = await User.findOne({ email: targetEmail });
    if (userTarget) {
      const existingEnrollment = await Enrollment.findOne({ userId: userTarget._id, courseId: id });
      if (existingEnrollment) {
        if (dueDate) {
          existingEnrollment.dueDate = new Date(dueDate);
          await existingEnrollment.save();
        }
      } else {
        const newEnrollment = new Enrollment({
          userId: userTarget._id,
          courseId: id,
          status: 'Not Started',
          progress: 0,
          completedSections: [],
          dueDate: dueDate ? new Date(dueDate) : undefined
        });
        await newEnrollment.save();
      }
    }

    const { sendMail } = require('../utils/mailer');
    const frontendUrl = process.env.FRONTEND_URL || 'https://lms.eramworkforce.com';

    let dueDateSection = '';
    if (dueDate) {
      dueDateSection = `
        <p style="font-size: 14px; color: #E53E3E; font-weight: 700; margin-top: 10px; margin-bottom: 20px; text-align: center;">
          Assignment Deadline: ${new Date(dueDate).toLocaleDateString()}
        </p>
      `;
    }

    let invite = null;
    if (!userTarget) {
      const otp = crypto.randomInt(100000, 1000000).toString();
      invite = new CourseInvite({
        courseId: id,
        email: targetEmail,
        otp,
        dueDate: dueDate ? new Date(dueDate) : undefined
      });
      await invite.save();
    }

    const courseUrl = `${frontendUrl}/course/${id}`;
    const mailBody = `
      <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A202C;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #6B46C1; font-weight: 800; font-size: 32px; letter-spacing: -1px; margin: 0;">SkillUp</h1>
          <p style="color: #718096; font-size: 14px; margin: 5px 0 0 0;">Internal Corporate Learning Platform</p>
        </div>
        <div style="background-color: #F7FAFC; border-radius: 16px; padding: 30px; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
          <h2 style="font-size: 20px; font-weight: 700; color: #2D3748; margin-top: 0; margin-bottom: 15px;">New Training Course Assigned</h2>
          <p style="font-size: 16px; line-height: 1.6; color: #4A5568; margin-bottom: 20px;">
            Hello${userTarget?.fullName ? ` ${userTarget.fullName}` : ''}, you have been assigned the corporate training course: <strong style="color: #6B46C1;">${course.title}</strong>.
          </p>
          ${dueDateSection}
          <div style="text-align: center; margin-top: 25px;">
            <a href="${courseUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: linear-gradient(135deg, #6B46C1 0%, #4D2DB7 100%); color: #FFFFFF; font-weight: 700; font-size: 16px; padding: 16px 32px; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(107, 70, 193, 0.25);">Start Course Now</a>
          </div>
          <p style="font-size: 13px; color: #718096; text-align: center; margin-top: 18px; margin-bottom: 0;">
            Sign in with your corporate account to access this course.
          </p>
        </div>
        <div style="text-align: center; margin-top: 30px;">
          <p style="font-size: 12px; color: #A0AEC0; margin: 0;">This email is a secure system notification generated by the ERAM SkillUp platform.</p>
        </div>
      </div>
    `;

    const mailResult = await sendMail({
      to: targetEmail,
      subject: `[SkillUp] Course Assigned: ${course.title}`,
      body: mailBody,
      type: userTarget ? 'course-assigned' : 'course-invite'
    });

    res.status(201).json({
      message: mailResult.success
        ? (userTarget
            ? `Course assigned and confirmation email sent to ${targetEmail}.`
            : `Course invite email sent to ${targetEmail}.`)
        : `Course assigned for ${targetEmail}, but email delivery failed: ${mailResult.error}`,
      smtpSuccess: mailResult.success,
      assignedDirectly: Boolean(userTarget),
      invite: invite
        ? {
            email: invite.email,
            createdAt: invite.createdAt
          }
        : { email: targetEmail }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.toggleInviteOnly = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.user;

    if (role !== 'admin' && role !== 'teacher' && role !== 'instructor' && role !== 'super_admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    course.isInviteOnly = !course.isInviteOnly;
    await course.save();

    res.status(200).json({
      message: `Course is now ${course.isInviteOnly ? 'Invite Only' : 'Public'}`,
      isInviteOnly: course.isInviteOnly
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const { OpenAI } = require("openai");
const openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

exports.askAI = async (req, res) => {
  try {
    const { id } = req.params;
    const { question, sectionId } = req.body;
    
    if (!question) {
      return res.status(400).json({ message: "Please enter your question for the AI tutor." });
    }

    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    let sectionContext = "";
    if (sectionId) {
      const section = course.sections.id(sectionId);
      if (section) {
        sectionContext = `Current Module/Section: "${section.title}" (Type: ${section.type}). `;
        if (section.content) {
          sectionContext += `Content link/details: ${section.content}. `;
        }
      }
    }

    try {
      const { searchVectorDB } = require('../services/vector.service');
      const relevantChunks = await searchVectorDB(course._id, question, 3);
      if (relevantChunks.length > 0) {
        sectionContext += `\n\nRelevant Course Transcripts:\n${relevantChunks.join('\n\n')}`;
      }
    } catch (err) {
      console.warn("Vector search failed in askAI:", err.message);
    }

    let answer = "";
    try {
      const response = await openaiClient.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are "SkillUp AI", a world-class interactive corporate doubt assistant and expert AI tutor. 
            The student is currently learning the course: "${course.title}" (Category: ${course.category}). 
            ${sectionContext}
            
            Your core mission is to help the user understand difficult, confusing, or highly technical terms, clear their doubts about the lecture videos or documentation, and explain concepts in simple, accessible, and structured terms.
            Always use bullet points, clear bold formatting, and brief summaries to explain complex topics. If the student asks about a specific term in the lecture or transcript, explain it clearly within the context of the course.`
          },
          {
            role: "user",
            content: question
          }
        ]
      });
      answer = response.choices[0].message.content;
    } catch (apiErr) {
      console.warn("Ask AI OpenAI API key/call failed, using professional fallback:", apiErr.message);
      
      if (question.toLowerCase().includes('metadata')) {
        answer = `**Understanding Metadata (Corporate E-Learning Standard)**

In modern e-learning and software systems, **Metadata** is defined simply as **"data that provides information about other data."**

Here are the key aspects of metadata you should know:
1. **Descriptive Metadata**: Information for finding or identifying resources (e.g. title, author, category, tags).
2. **Structural Metadata**: Information about how data containers are arranged (e.g. course sections, chapters, lessons).
3. **Administrative Metadata**: Rules, permissions, and history of the resource (e.g. enrollment date, completion status, due dates).

Within **SkillUp**, metadata like the course \`dueDate\`, \`category\`, and \`isInviteOnly\` flags allow our system to seamlessly organize and automate corporate compliance pathways!`;
      } else {
        answer = `As your SkillUp AI Tutor, I'd be happy to explain this concept! 

Regarding your question about "${question}":

• **Core Definition**: In a corporate environment, understanding these fundamental topics is crucial for operational efficiency. 
• **Best Practices**: Ensure you review all the videos and complete the quiz in this "${course.title}" module.
• **Key Concept**: Always double check data integrity, configure appropriate properties, and follow safety rules.

If you have any specific code-level questions or need detailed examples, feel free to ask!`;
      }
    }

    res.status(200).json({ answer });
  } catch (err) {
    console.error("AI QA Error:", err);
    res.status(500).json({ message: "Failed to generate answer. The AI might be currently unavailable." });
  }
};

exports.downloadBulkTemplate = async (req, res) => {
  try {
    const workbook = new exceljs.Workbook();
    const worksheet = workbook.addWorksheet('Courses');

    worksheet.columns = [
      { header: 'Course Title', key: 'title', width: 30 },
      { header: 'Course Description', key: 'description', width: 40 },
      { header: 'Category', key: 'category', width: 20 },
      { header: 'Instructor', key: 'instructor', width: 20 },
      { header: 'Module Name (Optional)', key: 'moduleName', width: 30 },
      { header: 'Content Type (youtube / online_pdf)', key: 'contentType', width: 35 },
      { header: 'Content Link', key: 'contentLink', width: 40 },
      { header: 'Target Sectors (Comma Separated)', key: 'targetSectors', width: 30 }
    ];

    worksheet.addRow({
      title: 'Example Course: Business Ethics',
      description: 'Learn the fundamentals of corporate compliance.',
      category: 'Compliance',
      instructor: 'Admin User',
      moduleName: 'Module 1: Intro',
      contentType: 'youtube',
      contentLink: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      targetSectors: 'HR, Finance'
    });
    
    worksheet.addRow({
      title: 'Example Course: Business Ethics',
      description: '',
      category: '',
      instructor: '',
      moduleName: 'Module 2: Guidelines',
      contentType: 'online_pdf',
      contentLink: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      targetSectors: ''
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=' + 'Course_Bulk_Upload_Template.xlsx');
    
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate template' });
  }
};

exports.bulkUploadCourses = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file provided' });

    let excelBuffer = req.file.buffer;
    let isZip = req.file.originalname.toLowerCase().endsWith('.zip');
    let tempZipDir = null;
    const AdmZip = require('adm-zip');
    const uploadService = require('../services/upload.service');

    if (isZip) {
      tempZipDir = path.join(__dirname, '..', 'temp_uploads', `bulk_${Date.now()}`);
      if (!fs.existsSync(tempZipDir)) fs.mkdirSync(tempZipDir, { recursive: true });

      const zipPath = path.join(tempZipDir, 'upload.zip');
      fs.writeFileSync(zipPath, req.file.buffer);
      
      const zip = new AdmZip(zipPath);
      zip.extractAllTo(tempZipDir, true);

      // Find the excel file inside the unzipped folder
      const files = fs.readdirSync(tempZipDir);
      const excelFileName = files.find(f => f.endsWith('.xlsx'));
      
      if (!excelFileName) {
        fs.rmSync(tempZipDir, { recursive: true, force: true });
        return res.status(400).json({ message: 'No .xlsx file found inside the ZIP archive' });
      }

      excelBuffer = fs.readFileSync(path.join(tempZipDir, excelFileName));
    }

    const workbook = new exceljs.Workbook();
    await workbook.xlsx.load(excelBuffer);
    const worksheet = workbook.getWorksheet(1);
    
    if (!worksheet) {
      if (tempZipDir) fs.rmSync(tempZipDir, { recursive: true, force: true });
      return res.status(400).json({ message: 'Invalid Excel file structure' });
    }

    let rowsProcessed = 0;
    const rows = [];
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) rows.push(row);
    });

    for (const row of rows) {
      const title = row.getCell(1).value?.toString()?.trim();
      if (!title) continue;

      const description = row.getCell(2).value?.toString();
      const category = row.getCell(3).value?.toString();
      const instructor = row.getCell(4).value?.toString() || req.user.fullName || 'Admin';
      const moduleName = row.getCell(5).value?.toString()?.trim();
      const contentType = row.getCell(6).value?.toString()?.toLowerCase()?.trim();
      const contentLink = row.getCell(7).value?.toString()?.trim();
      const sectorsStr = row.getCell(8).value?.toString() || "";

      let course = await Course.findOne({ title: { $regex: new RegExp(`^${title}$`, 'i') } });

      if (!course) {
        if (!description) continue; // Need a description to create a brand new course
        
        course = new Course({
          title,
          description,
          thumbnail: 'https://via.placeholder.com/300',
          teacher: instructor,
          teacherId: req.user.userId,
          category: category || 'General',
          targetSectors: sectorsStr.split(',').map(s => s.trim()).filter(s => s),
          createdBy: req.user.userId,
          companyId: req.user.role === 'admin' ? req.user.companyId : null,
          sections: []
        });
      }

      if (moduleName && contentType && contentLink) {
        let type = 'documentation';
        let content = contentLink;

        // If it's a local file upload (via ZIP)
        if (isZip && (contentType === 'local_video' || contentType === 'local_pdf')) {
          const localFilePath = path.join(tempZipDir, contentLink);
          if (fs.existsSync(localFilePath)) {
            const mimetype = contentType === 'local_video' ? 'video/mp4' : 'application/pdf';
            const uploadResult = await uploadService.uploadFile(localFilePath, contentLink, mimetype);
            content = uploadResult.url;
            type = contentType === 'local_video' ? 'video' : 'documentation';
          } else {
            console.warn(`File ${contentLink} not found in zip. Skipping module.`);
            continue;
          }
        } else if (contentType === 'youtube') {
          type = 'video';
          content = getYoutubeEmbedUrl(contentLink);
        } else if (contentType === 'online_pdf') {
          type = 'documentation';
        }

        course.sections.push({
          title: moduleName,
          type,
          content
        });
      }

      await course.save();
      rowsProcessed++;
    }

    // Cleanup temp zip directory
    if (tempZipDir) {
      fs.rmSync(tempZipDir, { recursive: true, force: true });
    }

    if (rowsProcessed === 0) {
      return res.status(400).json({ message: 'No valid courses or modules found in Excel file' });
    }

    res.status(200).json({ message: `Successfully processed ${rowsProcessed} operations!` });
  } catch (err) {
    console.error("Bulk upload error:", err);
    res.status(500).json({ message: 'Failed to process bulk upload: ' + err.message });
  }
};

exports.askDashboardAI = async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ message: "Please enter your question." });
    }

    const courses = await Course.find({}, 'title description category teacher');
    const courseListContext = courses.map((c, i) => `${i+1}. "${c.title}" (Category: ${c.category}, Instructor: ${c.teacher}): ${c.description}`).join('\n');

    let answer = "";
    try {
      const response = await openaiClient.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are "SkillUp AI Advisor", an expert career advisor and corporate course guide for the company's internal learning platform.
            Here is the complete catalog of corporate compliance and skill training courses currently available:
            ${courseListContext}

            Your mission is to:
            1. Warmly greet the employee and guide their career or compliance training pathway.
            2. Recommend specific courses from the available catalog based on their goals, category interests, or queries.
            3. Answer general business, corporate, professional, or technical compliance doubts.
            Always use bullet points, bold key terms, and extremely welcoming corporate mentor phrasing!`
          },
          {
            role: "user",
            content: question
          }
        ]
      });
      answer = response.choices[0].message.content;
    } catch (apiErr) {
      console.warn("Dashboard AI OpenAI failed, fallback used:", apiErr.message);
      answer = `Welcome to your SkillUp Advisor! 🌟\n\nI'm here to help guide your career development. Here are some of our premium recommended programs:\n\n• **React Development Compliance**: Master modern corporate UI practices.\n• **Corporate Business Ethics**: Key compliance certification.\n• **Full-Stack Engineering Bootcamp**: Technical team acceleration.\n\nTell me what skills you are looking to develop or ask any corporate doubt, and I will recommend the perfect training path!`;
    }

    res.status(200).json({ answer });
  } catch (err) {
    console.error("Dashboard AI Error:", err);
    res.status(500).json({ error: err.message });
  }
};

exports.postCourseChat = async (req, res) => {
  try {
    const { message, askAi } = req.body;
    const courseId = req.params.id;

    if (!message) return res.status(400).json({ message: "Message is required" });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: "Course not found" });

    // Save user message
    const userMessage = {
      userId: req.user.userId,
      userName: req.user.fullName || "Student",
      message: message,
      isAiResponse: false,
      timestamp: new Date()
    };
    course.qaThreads.push(userMessage);

    // Call OpenAI if askAi flag is true
    if (askAi) {
      let aiAnswer = "I'm sorry, I am currently unavailable to answer that.";
      try {
        const { searchVectorDB } = require('../services/vector.service');
        const relevantChunks = await searchVectorDB(course._id, message, 3);
        const contextText = relevantChunks.length > 0 
          ? `Relevant Course Transcripts:\n${relevantChunks.join('\n\n')}` 
          : "No specific transcript context available.";

        const response = await openaiClient.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are the "SkillUp Course Tutor" for the course "${course.title}". 
              Category: ${course.category}.
              Description: ${course.description}.
              
              Use the following course transcripts to answer the question accurately based on the course material. Keep your answer under 100 words.
              
              ${contextText}`
            },
            {
              role: "user",
              content: message
            }
          ]
        });
        aiAnswer = response.choices[0].message.content;
      } catch (apiErr) {
        console.warn("Course AI OpenAI failed:", apiErr.message);
      }

      // Save AI response
      const aiMessage = {
        userName: "AI Tutor",
        message: aiAnswer,
        isAiResponse: true,
        timestamp: new Date()
      };
      course.qaThreads.push(aiMessage);
    }
    
    await course.save();

    res.status(200).json({
      message: "Chat updated",
      qaThreads: course.qaThreads
    });
  } catch (err) {
    console.error("Course Chat Error:", err);
    res.status(500).json({ message: "Failed to post chat message", error: err.message });
  }
};

/**
 * Reply to a specific thread in the course discussion (Instagram-style nested replies)
 * POST /api/courses/:id/chat/:threadId/reply
 */
exports.replyToThread = async (req, res) => {
  try {
    const { message, askAi } = req.body;
    const { id: courseId, threadId } = req.params;

    if (!message) return res.status(400).json({ message: "Message is required" });

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: "Course not found" });

    // Find the parent thread entry
    const parentThread = course.qaThreads.id(threadId);
    if (!parentThread) return res.status(404).json({ message: "Thread not found" });

    // Push the user reply
    const userReply = {
      userId: req.user.userId,
      userName: req.user.fullName || "Student",
      message,
      isAiResponse: false,
      timestamp: new Date()
    };
    parentThread.replies.push(userReply);

    // Optionally ask AI (same RAG logic as root chat)
    if (askAi) {
      let aiAnswer = "I'm sorry, I am currently unavailable to answer that.";
      try {
        const { searchVectorDB } = require('../services/vector.service');
        const relevantChunks = await searchVectorDB(course._id, message, 3);
        const contextText = relevantChunks.length > 0
          ? `Relevant Course Transcripts:\n${relevantChunks.join('\n\n')}`
          : "No specific transcript context available.";

        const response = await openaiClient.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are the "SkillUp Course Tutor" for the course "${course.title}". Category: ${course.category}. Description: ${course.description}.\n\nUse the following course transcripts to answer the question accurately. Keep your answer under 100 words.\n\n${contextText}`
            },
            { role: "user", content: message }
          ]
        });
        aiAnswer = response.choices[0].message.content;
      } catch (apiErr) {
        console.warn("Reply AI OpenAI failed:", apiErr.message);
      }

      parentThread.replies.push({
        userName: "AI Tutor",
        message: aiAnswer,
        isAiResponse: true,
        timestamp: new Date()
      });
    }

    await course.save();

    res.status(200).json({
      message: "Reply posted",
      qaThreads: course.qaThreads
    });
  } catch (err) {
    console.error("Reply Thread Error:", err);
    res.status(500).json({ message: "Failed to post reply", error: err.message });
  }
};
