const express = require('express');
const router = express.Router();
const certificateController = require('../controllers/certificate.controller');
const auth = require('../middlewares/auth');

// PUBLIC route — No auth required. This is the LinkedIn/Coursera verification link.
// URL pattern: https://lms.company.com/verify-certificate/CERT-A1B2C3D4
// The frontend reads this to render the public verification page.
router.get('/verify/:certificateId', certificateController.verifyCertificate);

// Private — requires login to download the actual PDF certificate
router.get('/:id', auth, certificateController.getCertificate);

module.exports = router;
