const express = require('express');
const router = express.Router();
const lnaController = require('../controllers/lna.controller');
const auth = require('../middlewares/auth');

// Employee Routes
router.post('/post-course', auth, lnaController.submitPostCourseSurvey);
router.post('/monthly', auth, lnaController.submitMonthlySurvey);
router.get('/my-analysis', auth, lnaController.getMyLnaAnalysis);

// Admin / Instructor Routes
// Note: Role check is handled in the controller or we just require auth here
router.get('/telemetry', auth, lnaController.getGlobalLnaTelemetry);

module.exports = router;
