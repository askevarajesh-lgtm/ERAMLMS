const Course = require('../models/Course');

// This controller now acts as a view for videos stored within courses
exports.getAllVideos = async (req, res) => {
  try {
    let query = {};
    if (req.user && (req.user.role === 'teacher' || req.user.role === 'instructor')) {
      query = {
        $or: [
          { createdBy: req.user.userId },
          { teacherId: req.user.userId },
          { teacher: req.user.fullName }
        ]
      };
    }

    // Find courses and extract sections of type 'video' or 'documentation' (PDF)
    const courses = await Course.find(query);
    let allModules = [];
    
    courses.forEach(course => {
      course.sections.forEach(section => {
        if (section.type === 'video' || section.type === 'documentation') {
          allModules.push({
            ...section.toObject(),
            link: section.content, // Map content to link for frontend compatibility
            courseId: course._id,
            courseTitle: course.title,
            teacher: course.teacher
          });
        }
      });
    });
    
    res.status(200).json(allModules);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getCourseVideos = async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    
    const videos = course.sections.filter(s => s.type === 'video');
    res.status(200).json({ course: { ...course.toObject(), videos } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// addVideo is now mostly handled by Course.addSection, but keeping this as a bridge if needed
exports.addVideo = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { title, link, description } = req.body;
    
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    course.sections.push({
      title,
      type: 'video',
      content: link, // The addSection in course.controller handles embedding
      description
    });
    
    await course.save();
    res.status(201).json({ message: 'Video added to sections' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
