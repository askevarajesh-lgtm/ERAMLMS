const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/livesession.controller');
const auth = require('../middlewares/auth');

router.use(auth);

router.post('/', sessionController.createSession);
router.get('/', sessionController.getSessions);
router.patch('/:id', sessionController.updateSession);
router.delete('/:id', sessionController.deleteSession);

module.exports = router;
