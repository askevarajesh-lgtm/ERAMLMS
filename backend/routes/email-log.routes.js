const express = require('express');
const router = express.Router();
const EmailLog = require('../models/EmailLog');

// Get email logs filtered securely by email recipient (newest first)
router.get('/', async (req, res) => {
  try {
    const { email } = req.query;
    
    if (!email || !email.trim()) {
      return res.status(200).json([]);
    }

    const targetEmail = email.toLowerCase().trim();
    
    // Retrieve only emails sent to the specific target email to ensure absolute privacy
    const logs = await EmailLog.find({ to: targetEmail }).sort({ createdAt: -1 }).limit(10);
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
    
    await EmailLog.deleteMany({ to: email.toLowerCase().trim() });
    res.status(200).json({ message: 'Email logs cleared successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
