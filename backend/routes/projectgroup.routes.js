const express = require('express');
const router = express.Router();
const groupController = require('../controllers/projectgroup.controller');
const auth = require('../middlewares/auth');

// Note: Ensure that these routes are protected appropriately. Usually, only admins should manage groups.
const isAdmin = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'super_admin')) {
    next();
  } else {
    res.status(403).json({ message: 'Access denied. Admins only.' });
  }
};

router.post('/', auth, isAdmin, groupController.createGroup);
router.get('/', auth, groupController.getGroups); // Open to employees/teachers to fetch their groups if needed, but we return all for admin
router.post('/:groupId/members', auth, isAdmin, groupController.addMembers);
router.post('/:groupId/courses', auth, isAdmin, groupController.assignCourse);
router.delete('/:groupId', auth, isAdmin, groupController.deleteGroup);

module.exports = router;
