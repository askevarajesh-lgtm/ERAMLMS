const Department = require('../models/Department');

exports.getAllDepartments = async (req, res) => {
  try {
    const list = await Department.find().sort({ name: 1 });
    res.json(list);
  } catch (err) {
    console.error('Failed to fetch departments', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Simple create endpoint (could be expanded with validation)
exports.createDepartment = async (req, res) => {
  try {
    const { name, description } = req.body;
    const newDept = await Department.create({ name, description });
    res.status(201).json(newDept);
  } catch (err) {
    console.error('Failed to create department', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    await Department.findByIdAndDelete(id);
    res.json({ message: 'Department deleted' });
  } catch (err) {
    console.error('Failed to delete department', err);
    res.status(500).json({ message: 'Server error' });
  }
};
