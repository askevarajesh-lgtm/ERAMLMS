const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Course = require('./models/Course');
require('dotenv').config();

const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elearning';

const seed = async () => {
  try {
    await mongoose.connect(mongoURI);
    console.log('Connected to DB for seeding V2...');

    // Clear existing data
    await User.deleteMany({});
    await Course.deleteMany({});

    // Create Admin
    const adminPassword = await bcrypt.hash('password123', 10);
    const admin = new User({
      fullName: 'Platform Admin',
      email: 'admin@test.com',
      password: adminPassword,
      role: 'admin'
    });
    await admin.save();

    // Create Employee
    const employeePassword = await bcrypt.hash('password123', 10);
    const employee = new User({
      fullName: 'John Employee',
      email: 'user@test.com',
      password: employeePassword,
      role: 'employee'
    });
    await employee.save();

    // Create Sample Course
    const sampleCourse = new Course({
      title: 'Modern Web Development',
      description: 'Learn the fundamentals of MERN stack development.',
      thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085',
      createdBy: admin._id,
      passingScore: 70,
      sections: [
        {
          title: 'Introduction to React',
          type: 'video',
          content: 'https://www.youtube.com/embed/w7ejDZ8SWv8'
        },
        {
          title: 'Understanding Components',
          type: 'documentation',
          content: '<h1>React Components</h1><p>Components are the building blocks of React applications.</p>'
        },
        {
          title: 'Final Assessment',
          type: 'quiz',
          content: [
            {
              question: 'What is JSX?',
              options: ['A CSS framework', 'A syntax extension for JavaScript', 'A database engine'],
              correctIndex: 1
            },
            {
              question: 'Which hook is used for side effects?',
              options: ['useState', 'useContext', 'useEffect'],
              correctIndex: 2
            }
          ]
        }
      ]
    });
    await sampleCourse.save();

    console.log('Seeding complete!');
    console.log('Admin: admin@test.com / password123');
    console.log('Employee: user@test.com / password123');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seed();
