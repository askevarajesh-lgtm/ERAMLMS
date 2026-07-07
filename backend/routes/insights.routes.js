const express = require('express');
const router = express.Router();
const insightsController = require('../controllers/insights.controller');
const auth = require('../middlewares/auth');
const companyIsolation = require('../middlewares/companyIsolation');

router.get('/me', auth, companyIsolation, insightsController.getMyInsights);
router.get('/me/summary', auth, companyIsolation, insightsController.getMyInsightSummary);
router.get('/all', auth, companyIsolation, insightsController.getAllEmployeeInsights);
router.get('/summary/:userId', auth, companyIsolation, insightsController.getEmployeeInsightSummary);

module.exports = router;