const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true, // Unique branch name
  }
}, { timestamps: true });

module.exports = mongoose.model('Branch', branchSchema);
