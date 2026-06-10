const express = require('express');
const router = express.Router();
const videoController = require('../controllers/video.controller');
const auth = require('../middlewares/auth');

router.use(auth);

router.get('/', videoController.getAllVideos);
router.post('/add/:courseId', videoController.addVideo);
router.get('/courseVideos/:courseId', videoController.getCourseVideos);

module.exports = router;
