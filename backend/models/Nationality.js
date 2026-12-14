const mongoose = require('mongoose');

const nationalitySchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true }, // e.g., 'AF'
  name: { type: String, required: true } // full country name
}, { timestamps: true });

module.exports = mongoose.model('Nationality', nationalitySchema);
