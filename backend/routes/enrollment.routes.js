const express = require('express');
const router = express.Router();
const enrollmentController = require('../controllers/enrollment.controller');
const auth = require('../middlewares/auth');
const companyIsolation = require('../middlewares/companyIsolation');

router.use(auth); // All enrollment routes require authentication
router.use(companyIsolation); // Ensure all queries are scoped to the user's company

router.post('/enroll', enrollmentController.enrollInCourse);
router.post('/progress', enrollmentController.updateProgress);
router.post('/video-progress', enrollmentController.saveVideoProgress);
router.post('/submit-quiz', enrollmentController.submitQuiz);
router.get('/my-courses', enrollmentController.getUserEnrollments);
router.get('/last-active', enrollmentController.getLastActiveEnrollment);
router.post('/bulk-assign', enrollmentController.bulkAssign);
router.get('/course/:courseId', enrollmentController.getCourseEnrollments);

module.exports = router;
