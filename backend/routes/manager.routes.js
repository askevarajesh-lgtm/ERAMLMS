const express = require('express');
const router = express.Router();
const managerController = require('../controllers/manager.controller');
const auth = require('../middlewares/auth');

router.get('/team-progress', auth, managerController.getTeamProgress);

module.exports = router;
