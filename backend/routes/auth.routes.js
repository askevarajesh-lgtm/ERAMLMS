const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const ssoController = require('../controllers/sso.controller');
const auth = require('../middlewares/auth');
const rateLimit = require('express-rate-limit');
const multer = require('multer');

const bulkUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(xlsx|xls|csv)$/i.test(file.originalname || '');
    if (allowed) {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx, .xls, and .csv files are allowed'));
    }
  }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Limit each IP to 20 requests per windowMs for auth routes
  message: 'Too many authentication attempts from this IP, please try again after 15 minutes'
});

router.get('/', auth, authController.getAllUsers);
router.get('/bulk-upload/template', auth, authController.downloadBulkTemplate);
router.post('/bulk-upload/check', auth, bulkUpload.single('file'), authController.checkBulkUpload);
router.post('/bulk-upload', auth, bulkUpload.single('file'), authController.bulkUploadUsers);
router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, (req, res, next) => {
  console.log('Login route hit');
  next();
}, authController.login);
router.post('/sso/send-otp', authLimiter, authController.sendSsoOtp);
router.post('/sso/verify-otp', authLimiter, authController.verifySsoOtp);
router.post('/sso/verify', authLimiter, ssoController.verifyToken); // Programmatic / test use
router.get('/sso', authLimiter, ssoController.verifyToken);         // Browser redirect from HCM: GET /api/auth/sso?token=<JWT>
router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.post('/reset-password', authLimiter, authController.resetPassword);
router.post('/change-password', auth, authLimiter, authController.changePassword);
router.get('/userCourse/:userId', auth, authController.getUserCourses);
router.get('/Teachme/:userId', auth, authController.teachMe);
router.get('/teachers', auth, authController.getTeachers);
router.get('/companies', auth, authController.getCompanies);
router.get('/departments', auth, authController.getDepartments);
router.post('/lna-survey', auth, authController.submitLnaSurvey);
router.get('/lna-results/:userId', auth, authController.getLnaResults);
router.patch('/update/:id', auth, authController.updateUser);
router.delete('/delete/:id', auth, authController.deleteUser);
router.post('/logout', (req, res) => res.status(200).json({ message: 'Logged out successfully' }));

module.exports = router;
