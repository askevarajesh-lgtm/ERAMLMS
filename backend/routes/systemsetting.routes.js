const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const settingsService = require('../services/settings.service');

// Middleware to restrict access to admins only
const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
    return res.status(403).json({ message: 'Access denied. Administrator privileges required.' });
  }
  next();
};

// GET /api/settings/ai-limits
router.get('/ai-limits', auth, adminOnly, (req, res) => {
  try {
    const adminLimit = settingsService.getSetting('ai_limit_admin', 100);
    const instructorLimit = settingsService.getSetting('ai_limit_instructor', 20);
    const employeeLimit = settingsService.getSetting('ai_limit_employee', 5);
    res.status(200).json({
      admin: adminLimit,
      instructor: instructorLimit,
      employee: employeeLimit
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/settings/ai-limits
router.put('/ai-limits', auth, adminOnly, async (req, res) => {
  try {
    const { admin, instructor, employee } = req.body;
    
    if (admin !== undefined) await settingsService.setSetting('ai_limit_admin', Number(admin));
    if (instructor !== undefined) await settingsService.setSetting('ai_limit_instructor', Number(instructor));
    if (employee !== undefined) await settingsService.setSetting('ai_limit_employee', Number(employee));

    res.status(200).json({
      message: 'AI Token limits updated successfully',
      limits: {
        admin: settingsService.getSetting('ai_limit_admin', 100),
        instructor: settingsService.getSetting('ai_limit_instructor', 20),
        employee: settingsService.getSetting('ai_limit_employee', 5)
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
