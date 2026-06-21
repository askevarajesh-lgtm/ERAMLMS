const express = require('express');
const router = express.Router();
const courseController = require('../controllers/course.controller');
const bundleController = require('../controllers/bundle.controller');
const auth = require('../middlewares/auth');
const softAuth = require('../middlewares/softAuth');
const companyIsolation = require('../middlewares/companyIsolation');
const rateLimit = require('express-rate-limit');
const settingsService = require('../services/settings.service');

// AI Role-Based Rate Limiter (24 hour window)
const aiRateLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000, 
  skip: (req, res) => {
    // Check if the route is a quiz generation or dashboard ask-ai route (which are strictly AI)
    if (req.path.includes('/generate-quiz') || req.path.includes('/generate-full-quiz') || req.path.includes('/dashboard/ask-ai')) {
      return false; // Do not skip rate limiting!
    }
    // For chat message and thread reply routes, only rate limit if askAi is explicitly true
    if (req.body && req.body.askAi === true) {
      return false; // Do not skip rate limiting!
    }
    return true; // Skip rate limiting for standard/non-AI requests
  },
  max: (req, res) => {
    if (!req.user) return 0;
    const role = req.user.role;
    if (role === 'admin' || role === 'super_admin') {
      return settingsService.getSetting('ai_limit_admin', 100);
    }
    if (role === 'instructor' || role === 'teacher') {
      return settingsService.getSetting('ai_limit_instructor', 20);
    }
    return settingsService.getSetting('ai_limit_employee', 5); // Standard employees
  },
  keyGenerator: (req) => {
    if (req.user) {
      return req.user.userId || req.user._id || req.ip;
    }
    return req.ip;
  },
  message: 'No more tokens left for today. Come back tomorrow for them. The tokens usage is refreshed every day.',
  validate: false
});

// Course Bundle routes (Must be placed ABOVE dynamic :id parameter routes to prevent routing intercepts)
router.post('/bundles/add', auth, bundleController.createBundle);
router.post('/bundles', auth, bundleController.createBundle);
router.get('/bundles', auth, bundleController.getBundles);
router.post('/bundles/:bundleId/invite', auth, bundleController.inviteBundle);
router.delete('/bundles/:bundleId', auth, bundleController.deleteBundle);
router.put('/bundles/:bundleId', auth, bundleController.updateBundle);

// Bulk Upload Routes
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });
router.get('/bulk-template', auth, courseController.downloadBulkTemplate);
router.post('/bulk-upload', auth, upload.single('file'), courseController.bulkUploadCourses);

router.get('/', softAuth, companyIsolation, courseController.getAllCourses);
router.get('/:id', softAuth, companyIsolation, courseController.getCourseById);

// Admin & Teacher routes
router.post('/', auth, companyIsolation, courseController.createCourse);
router.post('/dashboard/ask-ai', auth, companyIsolation, aiRateLimiter, courseController.askDashboardAI);
router.patch('/:id', auth, companyIsolation, courseController.updateCourse);
router.delete('/:id', auth, companyIsolation, courseController.deleteCourse);
router.post('/:id/toggle-status', auth, companyIsolation, courseController.toggleCourseStatus);

// Section Management
router.post('/:id/sections', auth, companyIsolation, courseController.addSection);
router.delete('/:id/sections/:sectionId', auth, companyIsolation, courseController.deleteSection);
router.post('/:id/sections/:sectionId/generate-quiz', auth, companyIsolation, aiRateLimiter, courseController.generateQuizForSection);
router.post('/:id/sections/:sectionId/toggle-status', auth, companyIsolation, courseController.toggleSectionStatus);
router.post('/:id/generate-full-quiz', auth, companyIsolation, aiRateLimiter, courseController.generateFullCourseQuiz);
router.post('/:id/invite', auth, companyIsolation, courseController.createCourseInvite);
router.post('/:id/toggle-invite-only', auth, companyIsolation, courseController.toggleInviteOnly);
router.post('/:id/chat', auth, companyIsolation, aiRateLimiter, courseController.postCourseChat);
router.post('/:id/chat/:threadId/reply', auth, companyIsolation, aiRateLimiter, courseController.replyToThread);
router.get('/teacher/my-courses', auth, companyIsolation, courseController.getTeacherCourses);
router.get('/teacher/:userId', auth, companyIsolation, courseController.getTeacherCourses);

module.exports = router;
