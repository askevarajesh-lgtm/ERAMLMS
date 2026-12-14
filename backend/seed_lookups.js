const mongoose = require('mongoose');
const Department = require('./models/Department');
const Nationality = require('./models/Nationality');
require('dotenv').config();

const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elearning';

const departments = [
  { name: 'IT' },
  { name: 'Finance' },
  { name: 'Human Resources' },
  { name: 'Operations' },
  { name: 'Engineering' },
  { name: 'Recruitment' },
  { name: 'Sales' },
];

const nationalities = [
  { code: 'AF', name: 'Afghan' },
  { code: 'AL', name: 'Albanian' },
  { code: 'DZ', name: 'Algerian' },
  { code: 'AR', name: 'Argentine' },
  { code: 'AU', name: 'Australian' },
  { code: 'AT', name: 'Austrian' },
  { code: 'BH', name: 'Bahraini' },
  { code: 'BD', name: 'Bangladeshi' },
  { code: 'BE', name: 'Belgian' },
  { code: 'BR', name: 'Brazilian' },
  { code: 'GB', name: 'British' },
  { code: 'CA', name: 'Canadian' },
  { code: 'CN', name: 'Chinese' },
  { code: 'CO', name: 'Colombian' },
  { code: 'HR', name: 'Croatian' },
  { code: 'CZ', name: 'Czech' },
  { code: 'DK', name: 'Danish' },
  { code: 'NL', name: 'Dutch' },
  { code: 'EG', name: 'Egyptian' },
  { code: 'AE', name: 'Emirati' },
  { code: 'ET', name: 'Ethiopian' },
  { code: 'FI', name: 'Finnish' },
  { code: 'FR', name: 'French' },
  { code: 'DE', name: 'German' },
  { code: 'GR', name: 'Greek' },
  { code: 'IN', name: 'Indian' },
  { code: 'ID', name: 'Indonesian' },
  { code: 'IR', name: 'Iranian' },
  { code: 'IQ', name: 'Iraqi' },
  { code: 'IE', name: 'Irish' },
  { code: 'IT', name: 'Italian' },
  { code: 'JP', name: 'Japanese' },
  { code: 'JO', name: 'Jordanian' },
  { code: 'KE', name: 'Kenyan' },
  { code: 'KR', name: 'Korean' },
  { code: 'KW', name: 'Kuwaiti' },
  { code: 'LB', name: 'Lebanese' },
  { code: 'MY', name: 'Malaysian' },
  { code: 'MX', name: 'Mexican' },
  { code: 'MA', name: 'Moroccan' },
  { code: 'NG', name: 'Nigerian' },
  { code: 'NO', name: 'Norwegian' },
  { code: 'OM', name: 'Omani' },
  { code: 'PK', name: 'Pakistani' },
  { code: 'PS', name: 'Palestinian' },
  { code: 'PH', name: 'Filipino' },
  { code: 'PL', name: 'Polish' },
  { code: 'PT', name: 'Portuguese' },
  { code: 'QA', name: 'Qatari' },
  { code: 'RO', name: 'Romanian' },
  { code: 'RU', name: 'Russian' },
  { code: 'SA', name: 'Saudi' },
  { code: 'SG', name: 'Singaporean' },
  { code: 'ZA', name: 'South African' },
  { code: 'ES', name: 'Spanish' },
  { code: 'LK', name: 'Sri Lankan' },
  { code: 'SE', name: 'Swedish' },
  { code: 'CH', name: 'Swiss' },
  { code: 'SY', name: 'Syrian' },
  { code: 'TW', name: 'Taiwanese' },
  { code: 'TH', name: 'Thai' },
  { code: 'TN', name: 'Tunisian' },
  { code: 'TR', name: 'Turkish' },
  { code: 'UA', name: 'Ukrainian' },
  { code: 'US', name: 'American' },
  { code: 'VN', name: 'Vietnamese' },
  { code: 'YE', name: 'Yemeni' },
];

const seedLookups = async () => {
  try {
    await mongoose.connect(mongoURI);
    console.log('Connected to DB for seeding departments & nationalities...');

    // Seed departments (upsert to avoid duplicates)
    for (const dept of departments) {
      await Department.findOneAndUpdate(
        { name: dept.name },
        dept,
        { upsert: true, new: true }
      );
    }
    console.log(`✅ Seeded ${departments.length} departments`);

    // Seed nationalities (upsert to avoid duplicates)
    for (const nat of nationalities) {
      await Nationality.findOneAndUpdate(
        { code: nat.code },
        nat,
        { upsert: true, new: true }
      );
    }
    console.log(`✅ Seeded ${nationalities.length} nationalities`);

    console.log('Seeding complete!');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedLookups();
