const nodemailer = require('nodemailer');
const EmailLog = require('../models/EmailLog');

let transporter = null;

async function getTransporter() {
  if (transporter) return transporter;

  // Check if SMTP is configured in env
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: false
      }
    });
    return transporter;
  }

  // Fallback: Dynamically generate an Ethereal Account for instant email preview URLs!
  try {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    console.log(`[SMTP] Dynamically configured Ethereal Testing SMTP: ${testAccount.user}`);
    return transporter;
  } catch (err) {
    console.error('[SMTP] Ethereal config failed, using direct mock log transporter', err);
    // Return dummy transporter
    return {
      sendMail: async (options) => {
        console.log(`[SMTP MOCK] Sent email: ${options.to}`);
        return { messageId: 'mock-id' };
      }
    };
  }
}

async function sendMail({ to, subject, body, type, otp }) {
  try {
    const activeTransporter = await getTransporter();
    
    // Normalize email recipient to lower case and trim spaces to avoid DB case mismatch
    const recipient = String(to || '').toLowerCase().trim();

    const mailOptions = {
      from: process.env.SMTP_FROM || '"SkillUp Corporate LMS" <no-reply@skillup.com>',
      to: recipient,
      subject,
      html: body
    };

    const info = await activeTransporter.sendMail(mailOptions);
    
    // If it's Ethereal, log the preview URL
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`[SMTP PREVIEW] View simulated email at: ${previewUrl}`);
    }

    // Save Email Log to MongoDB
    const emailLog = new EmailLog({
      to: recipient,
      subject,
      body,
      type,
      otp
    });
    await emailLog.save();

    return { success: true, previewUrl, logId: emailLog._id };
  } catch (err) {
    console.error('[SMTP ERROR] Failed to send email', err);
    // Still save the log so that the user can see it in their Outbox Drawer!
    try {
      const recipient = String(to || '').toLowerCase().trim();
      const emailLog = new EmailLog({
        to: recipient,
        subject,
        body,
        type,
        otp
      });
      await emailLog.save();
      return { success: false, error: err.message, logId: emailLog._id };
    } catch (dbErr) {
      console.error('Failed to log email to DB', dbErr);
      return { success: false, error: err.message };
    }
  }
}

module.exports = { sendMail };
