const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/department.controller');

// Get all departments
router.get('/', departmentController.getAllDepartments);

// Create a new department
router.post('/', departmentController.createDepartment);

// Delete a department
router.delete('/:id', departmentController.deleteDepartment);

module.exports = router;
