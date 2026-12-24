const express = require('express');
const router = express.Router();
const EmailLog = require('../models/EmailLog');
const auth = require('../middlewares/auth');

router.use(auth);

function canAccessEmailLogs(reqUser, targetEmail) {
  const role = reqUser?.role;
  if (role === 'admin' || role === 'super_admin') return true;
  return String(reqUser?.email || '').toLowerCase().trim() === targetEmail;
}

// Get email logs filtered securely by email recipient (newest first)
router.get('/', async (req, res) => {
  try {
    const { email } = req.query;

    if (!email || !email.trim()) {
      return res.status(200).json([]);
    }

    const targetEmail = email.toLowerCase().trim();
    if (!canAccessEmailLogs(req.user, targetEmail)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const logs = await EmailLog.find({ to: targetEmail }).select('-body').sort({ createdAt: -1 }).limit(10);
    res.status(200).json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear all logs for a specific email address
router.delete('/clear', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Email query parameter is required' });
    }

    const targetEmail = email.toLowerCase().trim();
    if (!canAccessEmailLogs(req.user, targetEmail)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await EmailLog.deleteMany({ to: targetEmail });
    res.status(200).json({ message: 'Email logs cleared successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
