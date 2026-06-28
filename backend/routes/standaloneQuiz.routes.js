const express = require('express');
const router = express.Router();

const standaloneQuizController = require('../controllers/standaloneQuiz.controller');
const auth = require('../middlewares/auth');
const companyIsolation = require('../middlewares/companyIsolation');

// Employee Routes
router.get('/', auth, companyIsolation, standaloneQuizController.getAvailableQuizzes);
router.get('/leaderboard', auth, companyIsolation, standaloneQuizController.getLeaderboard);
router.get('/:id', auth, companyIsolation, standaloneQuizController.getQuizById);
router.post('/submit', auth, companyIsolation, standaloneQuizController.submitQuizResult);

// Admin Routes
router.post('/upload', auth, companyIsolation, standaloneQuizController.uploadQuiz);
router.get('/admin/all', auth, companyIsolation, standaloneQuizController.getAllQuizzesForAdmin);
router.delete('/:id', auth, companyIsolation, standaloneQuizController.deleteQuiz);

module.exports = router;
