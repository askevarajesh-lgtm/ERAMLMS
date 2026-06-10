const { connection } = require('./db');
const Course = require('./models/Course');
const User = require('./models/User');
require('dotenv').config();

const seedCourses = async () => {
  try {
    await connection;
    console.log('Connected to Database for Course Seeding');
    
    // Find the teacher/admin to assign as creator
    const admin = await User.findOne({ role: 'admin' });
    const teacher = await User.findOne({ role: 'teacher' });
    
    if (!admin) {
        console.error('No admin found. Run sync first.');
        process.exit(1);
    }

    const courses = [
      {
        title: "Company Welcome & Orientation",
        description: "A complete guide to our company culture, values, and policies. Mandatory for all sectors.",
        category: "Corporate",
        teacher: admin.fullName,
        createdBy: admin._id,
        isGlobal: true,
        targetSectors: [],
        thumbnail: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&q=80&w=500",
        img: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&q=80&w=500",
        sections: [
          {
            title: "Welcome Message from the CEO",
            type: "video",
            content: "https://www.youtube.com/embed/dQw4w9WgXcQ"
          },
          {
            title: "Employee Handbook",
            type: "documentation",
            content: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf"
          }
        ]
      },
      {
        title: "Advanced Financial Reporting",
        description: "Deep dive into our internal finance systems and reporting standards.",
        category: "Finance",
        teacher: teacher ? teacher.fullName : admin.fullName,
        createdBy: admin._id,
        isGlobal: false,
        targetSectors: ["Finance"],
        thumbnail: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=500",
        img: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=500",
        sections: [
          {
            title: "Q4 Reporting Standards",
            type: "video",
            content: "https://www.youtube.com/embed/dQw4w9WgXcQ"
          }
        ]
      },
      {
        title: "IT Security & Cyber Awareness",
        description: "Protecting our corporate infrastructure from phishing and cyber threats.",
        category: "IT",
        teacher: admin.fullName,
        createdBy: admin._id,
        isGlobal: false,
        targetSectors: ["IT"],
        thumbnail: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=500",
        img: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=500",
        sections: [
          {
            title: "Phishing Prevention",
            type: "video",
            content: "https://www.youtube.com/embed/dQw4w9WgXcQ"
          }
        ]
      }
    ];

    await Course.deleteMany({}); // Clear old courses
    await Course.insertMany(courses);
    console.log('Test Courses Seeded Successfully!');
    
    process.exit(0);
  } catch (error) {
    console.error('Seeding Error:', error);
    process.exit(1);
  }
};

seedCourses();
