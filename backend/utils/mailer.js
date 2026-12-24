const nodemailer = require('nodemailer');
const axios = require('axios');
const EmailLog = require('../models/EmailLog');

let transporter = null;
let sendPulseTokenCache = {
  accessToken: null,
  expiresAt: 0
};

/**
 * Strip HTML tags to create a clean plain-text fallback for email clients & spam filters.
 */
function htmlToPlainText(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Fetch and cache a SendPulse OAuth2 Bearer token.
 */
async function getSendPulseToken() {
  const now = Date.now();
  if (sendPulseTokenCache.accessToken && now < sendPulseTokenCache.expiresAt - 60000) {
    return sendPulseTokenCache.accessToken;
  }

  const clientId = process.env.SENDPULSE_CLIENT_ID;
  const clientSecret = process.env.SENDPULSE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('SendPulse credentials (SENDPULSE_CLIENT_ID / SENDPULSE_CLIENT_SECRET) are missing');
  }

  const res = await axios.post(
    'https://api.sendpulse.com/oauth/access_token',
    {
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret
    },
    { timeout: 10000 }
  );

  const { access_token: accessToken, expires_in: expiresIn } = res.data || {};
  if (!accessToken) {
    throw new Error('Failed to obtain SendPulse access token');
  }

  sendPulseTokenCache = {
    accessToken,
    expiresAt: now + (Number(expiresIn) || 3600) * 1000
  };
  return accessToken;
}

/**
 * Send an email via SendPulse HTTPS REST API.
 */
async function sendViaSendPulse({ to, subject, body, text }) {
  const token = await getSendPulseToken();
  const fromEmail = process.env.SENDPULSE_FROM_EMAIL || 'noreply@eramengineering.com';
  const fromName = (process.env.SENDPULSE_FROM_NAME || 'ERAM SkillUp').replace(/^["']|["']$/g, '');

  const payload = {
    email: {
      html: Buffer.from(String(body || ''), 'utf8').toString('base64'),
      text: text || htmlToPlainText(body),
      subject,
      from: {
        name: fromName,
        email: fromEmail
      },
      to: [{ email: to }]
    }
  };

  const res = await axios.post('https://api.sendpulse.com/smtp/emails', payload, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    timeout: 15000
  });

  return res.data;
}

async function getTransporter() {
  if (transporter) return transporter;

  // Check if SMTP is configured in env
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      pool: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: process.env.NODE_ENV === 'production'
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
    return {
      sendMail: async (options) => {
        console.log(`[SMTP MOCK] Sent email: ${options.to}`);
        return { messageId: 'mock-id' };
      }
    };
  }
}

async function sendMail({ to, subject, body, text, type, otp }) {
  const recipient = String(to || '').toLowerCase().trim();
  const plainText = text || htmlToPlainText(body);

  try {
    let previewUrl = null;
    let providerId = null;

    if (process.env.SENDPULSE_ENABLED === 'true') {
      const spResult = await sendViaSendPulse({
        to: recipient,
        subject,
        body,
        text: plainText
      });
      providerId = spResult?.id || 'sendpulse';
    } else {
      const activeTransporter = await getTransporter();
      const mailOptions = {
        from: process.env.SMTP_FROM || '"ERAM SkillUp" <noreply@eramengineering.com>',
        to: recipient,
        subject,
        text: plainText,
        html: body
      };

      const info = await activeTransporter.sendMail(mailOptions);
      previewUrl = nodemailer.getTestMessageUrl(info) || null;
      providerId = info?.messageId || null;
      if (previewUrl) {
        console.log(`[SMTP PREVIEW] View simulated email at: ${previewUrl}`);
      }
    }

    const emailLog = new EmailLog({
      to: recipient,
      subject,
      body,
      type,
      otp: otp ? '[REDACTED]' : undefined
    });
    await emailLog.save();

    return { success: true, providerId, previewUrl, logId: emailLog._id };
  } catch (err) {
    const errMsg = err.response?.data?.message || err.message;
    console.error('[MAIL ERROR] Failed to send email:', errMsg);
    try {
      const emailLog = new EmailLog({
        to: recipient,
        subject,
        body,
        type,
        otp: otp ? '[REDACTED]' : undefined
      });
      await emailLog.save();
      return { success: false, error: errMsg, logId: emailLog._id };
    } catch (dbErr) {
      console.error('Failed to log email to DB', dbErr);
      return { success: false, error: errMsg };
    }
  }
}

module.exports = { sendMail };
