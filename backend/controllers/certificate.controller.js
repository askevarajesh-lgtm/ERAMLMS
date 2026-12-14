const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const Certificate = require('../models/Certificate');
const User = require('../models/User');
const Course = require('../models/Course');
const mongoose = require('mongoose');

exports.getCertificate = async (req, res) => {
  try {
    const { id } = req.params; // certificate record ID or enrollment ID
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid ID format' });
    }

    let cert = await Certificate.findById(id).populate('userId').populate('courseId');
    
    if (!cert) {
      // Check if this is an Enrollment ID instead
      const Enrollment = require('../models/Enrollment');
      const enrollment = await Enrollment.findById(id);
      if (enrollment) {
        cert = await Certificate.findOne({ userId: enrollment.userId, courseId: enrollment.courseId }).populate('userId').populate('courseId');
        
        // If course is completed but certificate record doesn't exist, create it dynamically!
        if (!cert && enrollment.status === 'Completed') {
          const { v4: uuidv4 } = require('uuid');
          const certId = `CERT-${uuidv4().slice(0, 8).toUpperCase()}`;
          const newCert = new Certificate({
            certificateId: certId,
            userId: enrollment.userId,
            courseId: enrollment.courseId,
            issueDate: enrollment.completionDate || new Date()
          });
          await newCert.save();
          cert = await Certificate.findById(newCert._id).populate('userId').populate('courseId');
        }
      }
    }

    if (!cert) return res.status(404).json({ message: 'Certificate not found' });

    // Create a new PDF document in Landscape mode
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([800, 600]);
    const { width, height } = page.getSize();
    
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // 1. Solid Elegant Cream Background
    page.drawRectangle({
      x: 0,
      y: 0,
      width: width,
      height: height,
      color: rgb(0.99, 0.98, 0.95),
    });

    // 2. Thick Outer Navy Border
    page.drawRectangle({
      x: 20,
      y: 20,
      width: width - 40,
      height: height - 40,
      borderColor: rgb(0.04, 0.12, 0.26),
      borderWidth: 8,
    });

    // 3. Thin Inner Gold Border
    page.drawRectangle({
      x: 32,
      y: 32,
      width: width - 64,
      height: height - 64,
      borderColor: rgb(0.78, 0.62, 0.18),
      borderWidth: 2,
    });

    // 4. Accent Corner Flourishes
    const corners = [
      { x: 30, y: 30 },
      { x: width - 36, y: 30 },
      { x: 30, y: height - 36 },
      { x: width - 36, y: height - 36 },
    ];
    corners.forEach(c => {
      page.drawRectangle({
        x: c.x - 4,
        y: c.y - 4,
        width: 12,
        height: 12,
        color: rgb(0.78, 0.62, 0.18),
      });
    });

    // 5. Header: "SKILLUP CORPORATE ACADEMY"
    const headerText = "SKILLUP CORPORATE ACADEMY";
    const headerWidth = fontBold.widthOfTextAtSize(headerText, 14);
    page.drawText(headerText, {
      x: (width - headerWidth) / 2,
      y: 510,
      size: 14,
      font: fontBold,
      color: rgb(0.78, 0.62, 0.18),
    });

    // Decorative Header Divider Line
    page.drawLine({
      start: { x: width / 2 - 100, y: 495 },
      end: { x: width / 2 + 100, y: 495 },
      color: rgb(0.78, 0.62, 0.18),
      thickness: 1,
    });

    // 6. Main Document Title
    const titleText = "CERTIFICATE OF COMPLETION";
    const titleWidth = fontBold.widthOfTextAtSize(titleText, 28);
    page.drawText(titleText, {
      x: (width - titleWidth) / 2,
      y: 440,
      size: 28,
      font: fontBold,
      color: rgb(0.04, 0.12, 0.26),
    });

    // 7. Subtitle text
    const subtitleText = "This is proudly presented to";
    const subtitleWidth = fontRegular.widthOfTextAtSize(subtitleText, 14);
    page.drawText(subtitleText, {
      x: (width - subtitleWidth) / 2,
      y: 380,
      size: 14,
      font: fontRegular,
      color: rgb(0.3, 0.3, 0.3),
    });

    // 8. User's Full Name (Large and elegant)
    const userName = cert.userId?.fullName || "Valued Employee";
    const nameWidth = fontBold.widthOfTextAtSize(userName, 32);
    page.drawText(userName, {
      x: (width - nameWidth) / 2,
      y: 320,
      size: 32,
      font: fontBold,
      color: rgb(0.04, 0.12, 0.26),
    });

    // Bottom name underline
    page.drawLine({
      start: { x: width / 2 - 150, y: 310 },
      end: { x: width / 2 + 150, y: 310 },
      color: rgb(0.78, 0.62, 0.18),
      thickness: 2,
    });

    // 9. Completion statement
    const completionText = "for successfully mastering the curriculum and meeting all performance standards for";
    const completionWidth = fontRegular.widthOfTextAtSize(completionText, 12);
    page.drawText(completionText, {
      x: (width - completionWidth) / 2,
      y: 270,
      size: 12,
      font: fontRegular,
      color: rgb(0.3, 0.3, 0.3),
    });

    // 10. Course Title
    const courseTitle = cert.courseId?.title || "Corporate Training Module";
    const courseWidth = fontBold.widthOfTextAtSize(courseTitle, 20);
    page.drawText(courseTitle, {
      x: (width - courseWidth) / 2,
      y: 220,
      size: 20,
      font: fontBold,
      color: rgb(0.78, 0.62, 0.18),
    });

    // 11. Platform Logo / Verification Seal at the Center Bottom
    page.drawCircle({
      x: width / 2,
      y: 125,
      radius: 30,
      color: rgb(0.78, 0.62, 0.18),
    });
    page.drawCircle({
      x: width / 2,
      y: 125,
      radius: 25,
      color: rgb(0.99, 0.98, 0.95),
    });
    page.drawCircle({
      x: width / 2,
      y: 125,
      radius: 22,
      color: rgb(0.04, 0.12, 0.26),
    });
    
    // Draw seal star emblem text
    const sealText = "SEAL";
    const sealWidth = fontBold.widthOfTextAtSize(sealText, 8);
    page.drawText(sealText, {
      x: width / 2 - sealWidth / 2,
      y: 121,
      size: 8,
      font: fontBold,
      color: rgb(0.78, 0.62, 0.18),
    });

    // 12. Instructor Signature (Left Side)
    page.drawLine({
      start: { x: 100, y: 130 },
      end: { x: 250, y: 130 },
      color: rgb(0.5, 0.5, 0.5),
      thickness: 1,
    });
    const sign1Text = "Lead Course Instructor";
    const sign1Width = fontRegular.widthOfTextAtSize(sign1Text, 10);
    page.drawText(sign1Text, {
      x: 100 + (150 - sign1Width) / 2,
      y: 112,
      size: 10,
      font: fontRegular,
      color: rgb(0.4, 0.4, 0.4),
    });

    // 13. Platform Admin Signature (Right Side)
    page.drawLine({
      start: { x: width - 250, y: 130 },
      end: { x: width - 100, y: 130 },
      color: rgb(0.5, 0.5, 0.5),
      thickness: 1,
    });
    const sign2Text = "HCM Platform Director";
    const sign2Width = fontRegular.widthOfTextAtSize(sign2Text, 10);
    page.drawText(sign2Text, {
      x: (width - 250) + (150 - sign2Width) / 2,
      y: 112,
      size: 10,
      font: fontRegular,
      color: rgb(0.4, 0.4, 0.4),
    });

    // 14. Verification Details & Date (Bottom bar)
    const dateStr = cert.issueDate ? new Date(cert.issueDate).toLocaleDateString() : new Date().toLocaleDateString();
    page.drawText(`Date of Issue: ${dateStr}`, {
      x: 50,
      y: 55,
      size: 10,
      font: fontRegular,
      color: rgb(0.4, 0.4, 0.4),
    });

    const certId = cert.certificateId || "N/A";
    const verificationText = `Verification Code: ${certId}`;
    const verWidth = fontRegular.widthOfTextAtSize(verificationText, 10);
    page.drawText(verificationText, {
      x: width - 50 - verWidth,
      y: 55,
      size: 10,
      font: fontRegular,
      color: rgb(0.4, 0.4, 0.4),
    });

    const secureText = "This official corporate record is verified securely by SkillUp LMS Human Capital Management systems.";
    const secureWidth = fontRegular.widthOfTextAtSize(secureText, 8);
    page.drawText(secureText, {
      x: (width - secureWidth) / 2,
      y: 35,
      size: 8,
      font: fontRegular,
      color: rgb(0.6, 0.6, 0.6),
    });

    const pdfBytes = await pdfDoc.save();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=Certificate_${cert.certificateId}.pdf`);
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

/**
 * PUBLIC: verifyCertificate
 * 
 * GET /api/certificates/verify/:certificateId
 * 
 * This route requires NO authentication. It is the public-facing endpoint
 * that powers LinkedIn and Coursera-style certificate verification.
 *
 * When a user posts their LinkedIn certificate badge with a URL like:
 *   https://lms.company.com/verify-certificate/CERT-A1B2C3D4
 *
 * The frontend reads this endpoint to display a beautiful verification page
 * showing: Recipient Name, Course Title, Issue Date, and Expiry (if any).
 *
 * This works even if:
 *   - The user has left the company (archived)
 *   - The course has been renamed or deleted (we use the denormalized snapshot)
 *   - 2+ years have passed
 */
exports.verifyCertificate = async (req, res) => {
  try {
    const { certificateId } = req.params;

    if (!certificateId) {
      return res.status(400).json({ message: 'Certificate ID is required' });
    }

    // Look up by the short public ID (e.g. "CERT-A1B2C3D4")
    let cert = await Certificate.findOne({ certificateId })
      .populate('userId', 'fullName email')
      .populate('courseId', 'title description');

    if (!cert) {
      return res.status(404).json({ 
        valid: false,
        message: 'Certificate not found. This certificate ID does not exist in our records.' 
      });
    }

    // Check expiry (for time-sensitive certs like annual compliance training)
    const isExpired = cert.expiryDate && new Date() > new Date(cert.expiryDate);

    // Use denormalized snapshot fields first, then fall back to live populated data
    const recipientName = cert.recipientName || cert.userId?.fullName || 'Unknown Recipient';
    const courseTitle = cert.courseTitle || cert.courseId?.title || 'Unknown Course';

    return res.status(200).json({
      valid: !isExpired,
      expired: isExpired,
      certificate: {
        certificateId: cert.certificateId,
        recipientName,
        courseTitle,
        companyName: cert.companyName || null,
        issueDate: cert.issueDate,
        expiryDate: cert.expiryDate || null,
        issuedAt: cert.issueDate
          ? new Date(cert.issueDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
          : null
      }
    });
  } catch (err) {
    console.error('Certificate verification error:', err);
    res.status(500).json({ error: err.message });
  }
};
