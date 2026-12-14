const express = require('express');
const router = express.Router();
const reportController = require('../controllers/report.controller');
const auth = require('../middlewares/auth');

router.get('/progress/csv', auth, reportController.exportProgressReport);
router.get('/progress/csv/:courseId', auth, reportController.exportProgressReport);
router.get('/progress/excel', auth, reportController.exportProgressExcel);
router.get('/progress/excel/:courseId', auth, reportController.exportProgressExcel);
router.get('/progress/pdf', auth, reportController.exportProgressPDF);
router.get('/progress/pdf/:courseId', auth, reportController.exportProgressPDF);
router.get('/progress', auth, reportController.exportProgressReport);
router.get('/progress-excel', auth, reportController.exportProgressExcel);
router.get('/stats', auth, reportController.getStatistics);
router.get('/engagement', auth, reportController.getEngagementData);
router.get('/teacher-insights', auth, reportController.getTeacherInsights);

module.exports = router;
