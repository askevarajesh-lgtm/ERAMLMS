const express = require('express');
const router = express.Router();
const nationalityController = require('../controllers/nationality.controller');

// Get all nationalities
router.get('/', nationalityController.getAllNationalities);

// Create a new nationality
router.post('/', nationalityController.createNationality);

// Delete a nationality
router.delete('/:id', nationalityController.deleteNationality);

module.exports = router;
