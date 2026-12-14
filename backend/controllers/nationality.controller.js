const Nationality = require('../models/Nationality');

exports.getAllNationalities = async (req, res) => {
  try {
    const list = await Nationality.find().sort({ name: 1 });
    res.json(list);
  } catch (err) {
    console.error('Failed to fetch nationalities', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new nationality (basic implementation)
exports.createNationality = async (req, res) => {
  try {
    const { code, name } = req.body;
    const newNat = await Nationality.create({ code, name });
    res.status(201).json(newNat);
  } catch (err) {
    console.error('Failed to create nationality', err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteNationality = async (req, res) => {
  try {
    const { id } = req.params;
    await Nationality.findByIdAndDelete(id);
    res.json({ message: 'Nationality deleted' });
  } catch (err) {
    console.error('Failed to delete nationality', err);
    res.status(500).json({ message: 'Server error' });
  }
};
