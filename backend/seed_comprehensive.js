const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Course = require('./models/Course');
const CourseBundle = require('./models/CourseBundle');
const ProjectGroup = require('./models/ProjectGroup');
const Enrollment = require('./models/Enrollment');
const Department = require('./models/Department');
const Category = require('./models/Category');
require('dotenv').config();

const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elearning';

const seed = async () => {
  try {
    await mongoose.connect(mongoURI);
    console.log('Connected to DB for comprehensive seeding...\n');

    // ============ CLEANUP ============
    await Course.deleteMany({});
    await CourseBundle.deleteMany({});
    await ProjectGroup.deleteMany({});
    await Enrollment.deleteMany({});
    console.log('🗑️  Cleared all courses, bundles, projects, and enrollments.');

    // ============ ENSURE USERS ============
    const pw = await bcrypt.hash('password123', 10);

    // Admin
    let admin = await User.findOne({ email: 'admin@test.com' });
    if (!admin) {
      admin = await User.create({ fullName: 'Platform Admin', email: 'admin@test.com', password: pw, role: 'admin', department: 'Global' });
    }

    // Instructors (3 instructors)
    const instructorData = [
      { fullName: 'Sarah Mitchell', email: 'sarah@company.com', department: 'HR' },
      { fullName: 'David Chen', email: 'david@company.com', department: 'Engineering' },
      { fullName: 'Fatima Al-Rashid', email: 'fatima@company.com', department: 'IT' },
    ];

    const instructors = [];
    for (const d of instructorData) {
      let user = await User.findOne({ email: d.email });
      if (!user) {
        user = await User.create({ ...d, password: pw, role: 'instructor' });
      } else {
        user.role = 'instructor';
        user.department = d.department;
        user.fullName = d.fullName;
        await user.save();
      }
      instructors.push(user);
    }

    // Employees (4 employees across departments)
    const empData = [
      { fullName: 'John Employee', email: 'user@test.com', department: 'Operations' },
      { fullName: 'Aisha Khan', email: 'aisha@company.com', department: 'Finance' },
      { fullName: 'Marco Rossi', email: 'marco@company.com', department: 'Sales' },
      { fullName: 'Priya Sharma', email: 'priya@company.com', department: 'Engineering' },
    ];

    const employees = [];
    for (const d of empData) {
      let user = await User.findOne({ email: d.email });
      if (!user) {
        user = await User.create({ ...d, password: pw, role: 'employee' });
      } else {
        user.department = d.department;
        user.fullName = d.fullName;
        await user.save();
      }
      employees.push(user);
    }

    console.log(`👤 Admin: admin@test.com / password123`);
    console.log(`👨‍🏫 Instructors: ${instructors.map(i => i.email).join(', ')}`);
    console.log(`👷 Employees: ${employees.map(e => e.email).join(', ')}\n`);

    // ============ ENSURE CATEGORIES ============
    const catNames = ['HR', 'Engineering', 'Compliance', 'Sales', 'Finance', 'IT'];
    for (const name of catNames) {
      await Category.findOneAndUpdate({ name }, { name }, { upsert: true });
    }
    console.log('📂 Categories seeded.');

    // ============ CREATE 9 COURSES ============
    // 7 department-specific courses (spread across 3 instructors) + 2 global intro courses

    const courses = [];

    // --- Instructor 1 (Sarah Mitchell - HR) - 3 courses ---
    const c1 = await Course.create({
      title: 'Workplace Ethics & Compliance',
      description: 'A comprehensive module on workplace ethics, anti-harassment policies, and corporate compliance requirements for all employees.',
      thumbnail: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800',
      category: 'HR',
      teacher: instructors[0].fullName,
      teacherId: instructors[0]._id,
      createdBy: instructors[0]._id,
      isGlobal: false,
      targetSectors: ['HR', 'Compliance'],
      sections: [
        {
          title: 'Introduction to Workplace Ethics',
          type: 'video',
          content: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        },
        {
          title: 'Anti-Harassment Policy Guide',
          type: 'documentation',
          content: '<h1>Anti-Harassment Policy</h1><h2>Overview</h2><p>This comprehensive guide covers our zero-tolerance policy on workplace harassment. Every employee must understand their rights and responsibilities.</p><h3>Key Principles</h3><ul><li>Respect for all individuals regardless of background</li><li>Zero tolerance for discrimination</li><li>Clear reporting channels for any incidents</li></ul><h3>Reporting Process</h3><p>If you witness or experience harassment, immediately report to HR through the confidential portal or contact your department head directly.</p>',
        },
        {
          title: 'Ethics Assessment',
          type: 'quiz',
          content: [
            { question: 'What should you do if you witness workplace harassment?', options: ['Ignore it', 'Report to HR immediately', 'Confront the harasser physically'], correctIndex: 1 },
            { question: 'Is it acceptable to share confidential employee data?', options: ['Yes, with close colleagues', 'No, never without authorization', 'Only during meetings'], correctIndex: 1 },
          ],
        },
      ],
    });
    courses.push(c1);

    const c2 = await Course.create({
      title: 'Employee Onboarding Excellence',
      description: 'Best practices for onboarding new employees, setting up their first 90 days for success.',
      thumbnail: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800',
      category: 'HR',
      teacher: instructors[0].fullName,
      teacherId: instructors[0]._id,
      createdBy: instructors[0]._id,
      isGlobal: false,
      targetSectors: ['HR'],
      sections: [
        {
          title: 'The Onboarding Framework',
          type: 'video',
          content: 'https://www.youtube.com/embed/w7ejDZ8SWv8',
        },
        {
          title: 'First 90 Days Checklist',
          type: 'documentation',
          content: '<h1>First 90 Days Onboarding Checklist</h1><h2>Week 1</h2><ul><li>Complete HR paperwork and benefits enrollment</li><li>IT setup: laptop, email, access credentials</li><li>Meet team members and key stakeholders</li></ul><h2>Month 1</h2><ul><li>Complete all mandatory training modules</li><li>Shadow senior team members</li><li>Set initial performance goals</li></ul><h2>Month 2-3</h2><ul><li>Begin independent project work</li><li>First performance check-in</li><li>Provide feedback on onboarding experience</li></ul>',
        },
      ],
    });
    courses.push(c2);

    const c3 = await Course.create({
      title: 'Performance Review Mastery',
      description: 'Learn how to conduct effective and fair performance reviews that drive employee growth.',
      thumbnail: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=800',
      category: 'HR',
      teacher: instructors[0].fullName,
      teacherId: instructors[0]._id,
      createdBy: instructors[0]._id,
      isGlobal: false,
      targetSectors: ['HR'],
      sections: [
        {
          title: 'Effective Review Techniques',
          type: 'video',
          content: 'https://www.youtube.com/embed/jNQXAC9IVRw',
        },
        {
          title: 'Performance Review Quiz',
          type: 'quiz',
          content: [
            { question: 'How often should formal performance reviews occur?', options: ['Weekly', 'Monthly', 'Quarterly or annually'], correctIndex: 2 },
            { question: 'What is the best approach for delivering constructive feedback?', options: ['Be vague to avoid hurt feelings', 'Use specific examples and suggest improvements', 'Only focus on negatives'], correctIndex: 1 },
          ],
        },
      ],
    });
    courses.push(c3);

    // --- Instructor 2 (David Chen - Engineering) - 2 courses ---
    const c4 = await Course.create({
      title: 'Modern Web Development with React',
      description: 'Master React.js fundamentals including hooks, state management, and building production-ready applications.',
      thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800',
      category: 'Engineering',
      teacher: instructors[1].fullName,
      teacherId: instructors[1]._id,
      createdBy: instructors[1]._id,
      isGlobal: false,
      targetSectors: ['Engineering', 'IT'],
      sections: [
        {
          title: 'React Fundamentals',
          type: 'video',
          content: 'https://www.youtube.com/embed/SqcY0GlETPk',
        },
        {
          title: 'Understanding Components & Hooks',
          type: 'documentation',
          content: '<h1>React Components & Hooks</h1><h2>Functional Components</h2><p>Modern React uses functional components as the building blocks of applications.</p><pre><code>function Greeting({ name }) {\n  return &lt;h1&gt;Hello, {name}!&lt;/h1&gt;;\n}</code></pre><h2>Key Hooks</h2><ul><li><strong>useState</strong> - Manage local component state</li><li><strong>useEffect</strong> - Handle side effects (API calls, subscriptions)</li><li><strong>useContext</strong> - Access shared state without prop drilling</li></ul>',
        },
        {
          title: 'React Assessment',
          type: 'quiz',
          content: [
            { question: 'What is JSX?', options: ['A CSS framework', 'A syntax extension for JavaScript', 'A database engine'], correctIndex: 1 },
            { question: 'Which hook is used for side effects?', options: ['useState', 'useContext', 'useEffect'], correctIndex: 2 },
            { question: 'What is the virtual DOM?', options: ['A physical hardware component', 'A lightweight copy of the real DOM for efficient updates', 'A CSS preprocessor'], correctIndex: 1 },
          ],
        },
      ],
    });
    courses.push(c4);

    const c5 = await Course.create({
      title: 'Cloud Infrastructure & DevOps',
      description: 'Learn cloud deployment, CI/CD pipelines, Docker containers, and Kubernetes orchestration.',
      thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800',
      category: 'Engineering',
      teacher: instructors[1].fullName,
      teacherId: instructors[1]._id,
      createdBy: instructors[1]._id,
      isGlobal: false,
      targetSectors: ['Engineering'],
      sections: [
        {
          title: 'Introduction to Cloud Computing',
          type: 'video',
          content: 'https://www.youtube.com/embed/M988_fsOSWo',
        },
        {
          title: 'Docker & Kubernetes Cheat Sheet',
          type: 'documentation',
          content: '<h1>Docker & Kubernetes Quick Reference</h1><h2>Docker Commands</h2><pre><code>docker build -t myapp .\ndocker run -p 3000:3000 myapp\ndocker-compose up -d</code></pre><h2>Kubernetes Basics</h2><pre><code>kubectl get pods\nkubectl apply -f deployment.yaml\nkubectl scale deployment myapp --replicas=3</code></pre><h2>CI/CD Pipeline Steps</h2><ol><li>Code commit triggers build</li><li>Automated tests run</li><li>Docker image is built</li><li>Image pushed to registry</li><li>Kubernetes deployment updated</li></ol>',
        },
      ],
    });
    courses.push(c5);

    // --- Instructor 3 (Fatima Al-Rashid - IT) - 2 courses ---
    const c6 = await Course.create({
      title: 'Cybersecurity Fundamentals',
      description: 'Essential cybersecurity practices for protecting corporate data, recognizing threats, and maintaining security protocols.',
      thumbnail: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800',
      category: 'IT',
      teacher: instructors[2].fullName,
      teacherId: instructors[2]._id,
      createdBy: instructors[2]._id,
      isGlobal: false,
      targetSectors: ['IT'],
      sections: [
        {
          title: 'Cybersecurity Awareness Training',
          type: 'video',
          content: 'https://www.youtube.com/embed/inWWhr5tnEA',
        },
        {
          title: 'Security Best Practices',
          type: 'documentation',
          content: '<h1>Corporate Security Best Practices</h1><h2>Password Policy</h2><ul><li>Minimum 12 characters with mixed case, numbers, and symbols</li><li>Never reuse passwords across services</li><li>Use a corporate-approved password manager</li></ul><h2>Phishing Prevention</h2><ul><li>Always verify sender email addresses</li><li>Never click suspicious links</li><li>Report phishing attempts to IT Security immediately</li></ul><h2>Data Classification</h2><p>All corporate data is classified into: <strong>Public</strong>, <strong>Internal</strong>, <strong>Confidential</strong>, and <strong>Restricted</strong>.</p>',
        },
        {
          title: 'Security Quiz',
          type: 'quiz',
          content: [
            { question: 'What is phishing?', options: ['A type of firewall', 'A social engineering attack via fake emails/messages', 'A database backup method'], correctIndex: 1 },
            { question: 'What is 2FA?', options: ['Two-factor authentication', 'Two-file archiving', 'Two-firewall architecture'], correctIndex: 0 },
          ],
        },
      ],
    });
    courses.push(c6);

    const c7 = await Course.create({
      title: 'Data Privacy & GDPR Compliance',
      description: 'Understanding data privacy regulations, GDPR requirements, and how to handle personal data responsibly.',
      thumbnail: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=800',
      category: 'Compliance',
      teacher: instructors[2].fullName,
      teacherId: instructors[2]._id,
      createdBy: instructors[2]._id,
      isGlobal: false,
      targetSectors: ['IT', 'Compliance'],
      sections: [
        {
          title: 'GDPR Overview',
          type: 'video',
          content: 'https://www.youtube.com/embed/acijNEErf-c',
        },
        {
          title: 'Data Handling Guidelines',
          type: 'documentation',
          content: '<h1>GDPR Data Handling Guidelines</h1><h2>Core Principles</h2><ol><li><strong>Lawfulness</strong> - Process data with a valid legal basis</li><li><strong>Purpose Limitation</strong> - Only collect data for specified purposes</li><li><strong>Data Minimization</strong> - Collect only what is necessary</li><li><strong>Accuracy</strong> - Keep data up-to-date</li><li><strong>Storage Limitation</strong> - Don\'t keep data longer than needed</li><li><strong>Security</strong> - Protect data with appropriate measures</li></ol><h2>Employee Responsibilities</h2><p>Every employee who handles personal data is responsible for ensuring compliance with these principles.</p>',
        },
      ],
    });
    courses.push(c7);

    // --- 2 Global Intro Courses (created by admin) ---
    const c8 = await Course.create({
      title: 'Welcome to the Company',
      description: 'An introductory course for all new hires covering company history, values, mission, and organizational structure.',
      thumbnail: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800',
      category: 'HR',
      teacher: 'Platform Admin',
      createdBy: admin._id,
      isGlobal: true,
      targetSectors: [],
      sections: [
        {
          title: 'Our Company Story',
          type: 'video',
          content: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        },
        {
          title: 'Company Handbook',
          type: 'documentation',
          content: '<h1>Welcome to Our Company!</h1><h2>Our Mission</h2><p>To empower organizations through innovative technology solutions that drive meaningful change.</p><h2>Our Values</h2><ul><li>🌟 <strong>Excellence</strong> - We strive for the highest standards</li><li>🤝 <strong>Collaboration</strong> - We achieve more together</li><li>💡 <strong>Innovation</strong> - We embrace creative solutions</li><li>🔒 <strong>Integrity</strong> - We do the right thing, always</li></ul><h2>Organizational Structure</h2><p>Our company is organized into 6 key departments: HR, Engineering, IT, Finance, Operations, and Sales. Each department plays a critical role in our success.</p>',
        },
        {
          title: 'Company Knowledge Check',
          type: 'quiz',
          content: [
            { question: 'What is our company\'s first core value?', options: ['Profit', 'Excellence', 'Speed'], correctIndex: 1 },
            { question: 'How many departments does the company have?', options: ['3', '6', '10'], correctIndex: 1 },
          ],
        },
      ],
    });
    courses.push(c8);

    const c9 = await Course.create({
      title: 'Corporate Communication Standards',
      description: 'Learn the standards for professional communication across email, meetings, and presentations within the company.',
      thumbnail: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=800',
      category: 'HR',
      teacher: 'Platform Admin',
      createdBy: admin._id,
      isGlobal: true,
      targetSectors: [],
      sections: [
        {
          title: 'Email & Slack Etiquette',
          type: 'video',
          content: 'https://www.youtube.com/embed/jNQXAC9IVRw',
        },
        {
          title: 'Communication Guidelines',
          type: 'documentation',
          content: '<h1>Corporate Communication Standards</h1><h2>Email Best Practices</h2><ul><li>Use clear, descriptive subject lines</li><li>Keep emails concise and action-oriented</li><li>Use CC sparingly - only include necessary parties</li><li>Respond within 24 business hours</li></ul><h2>Meeting Protocols</h2><ul><li>Always have a clear agenda</li><li>Start and end on time</li><li>Designate a note-taker</li><li>Follow up with action items within 24 hours</li></ul>',
        },
      ],
    });
    courses.push(c9);

    console.log(`\n📚 Created ${courses.length} courses:`);
    courses.forEach((c, i) => console.log(`   ${i + 1}. ${c.title} (${c.isGlobal ? 'GLOBAL' : c.targetSectors.join(', ')})`));

    // ============ CREATE 3 COURSE BUNDLES ============
    const bundle1 = await CourseBundle.create({
      title: 'New Hire Essentials Bundle',
      description: 'Mandatory training package for all new employees covering company intro, communication, and compliance.',
      courses: [c8._id, c9._id, c1._id],
      createdBy: admin._id,
    });

    const bundle2 = await CourseBundle.create({
      title: 'Engineering Onboarding Track',
      description: 'Technical training path for all engineering department new hires.',
      courses: [c4._id, c5._id, c6._id],
      createdBy: admin._id,
    });

    const bundle3 = await CourseBundle.create({
      title: 'HR Professional Certification',
      description: 'Complete HR training bundle covering ethics, onboarding, and performance management.',
      courses: [c1._id, c2._id, c3._id],
      createdBy: admin._id,
    });

    console.log(`\n📦 Created 3 course bundles:`);
    console.log(`   1. ${bundle1.title} (${bundle1.courses.length} courses)`);
    console.log(`   2. ${bundle2.title} (${bundle2.courses.length} courses)`);
    console.log(`   3. ${bundle3.title} (${bundle3.courses.length} courses)`);

    // ============ CREATE 3 PROJECT GROUPS ============
    const proj1 = await ProjectGroup.create({
      name: 'HR Innovation Project',
      description: 'Cross-functional project to redesign the employee onboarding process using digital tools.',
      members: [employees[0]._id, employees[1]._id],
      mentors: [instructors[0]._id],
      assignedCourses: [
        { courseId: c2._id },
        { courseId: c3._id },
      ],
      createdBy: admin._id,
    });

    const proj2 = await ProjectGroup.create({
      name: 'Platform Modernization Sprint',
      description: 'Engineering project to modernize legacy systems with React and cloud-native architecture.',
      members: [employees[2]._id, employees[3]._id],
      mentors: [instructors[1]._id],
      assignedCourses: [
        { courseId: c4._id },
        { courseId: c5._id },
      ],
      createdBy: admin._id,
    });

    const proj3 = await ProjectGroup.create({
      name: 'Security Compliance Audit',
      description: 'IT security project to audit and improve corporate cybersecurity posture.',
      members: [employees[0]._id, employees[3]._id],
      mentors: [instructors[2]._id],
      assignedCourses: [
        { courseId: c6._id },
        { courseId: c7._id },
      ],
      createdBy: admin._id,
    });

    console.log(`\n🏗️  Created 3 project groups:`);
    console.log(`   1. ${proj1.name} (Mentor: ${instructors[0].fullName})`);
    console.log(`   2. ${proj2.name} (Mentor: ${instructors[1].fullName})`);
    console.log(`   3. ${proj3.name} (Mentor: ${instructors[2].fullName})`);

    // ============ ENROLL SOME USERS ============
    // Enroll all employees in global courses
    for (const emp of employees) {
      for (const globalCourse of [c8, c9]) {
        await Enrollment.create({
          userId: emp._id,
          courseId: globalCourse._id,
          status: 'In Progress',
          progress: Math.floor(Math.random() * 80) + 10,
          completedSections: [],
        });
      }
    }

    // Enroll some employees in department courses
    await Enrollment.create({ userId: employees[3]._id, courseId: c4._id, status: 'In Progress', progress: 65, completedSections: [] });
    await Enrollment.create({ userId: employees[3]._id, courseId: c5._id, status: 'Not Started', progress: 0, completedSections: [] });
    await Enrollment.create({ userId: employees[0]._id, courseId: c1._id, status: 'Completed', progress: 100, completedSections: [] });
    await Enrollment.create({ userId: employees[1]._id, courseId: c1._id, status: 'In Progress', progress: 50, completedSections: [] });

    console.log(`\n📊 Created sample enrollments for demo data.`);

    console.log('\n' + '='.repeat(60));
    console.log('✅ COMPREHENSIVE SEEDING COMPLETE!');
    console.log('='.repeat(60));
    console.log('\nLogin credentials (all use password: password123):');
    console.log(`  Admin:       admin@test.com`);
    console.log(`  Instructor1: sarah@company.com (HR)`);
    console.log(`  Instructor2: david@company.com (Engineering)`);
    console.log(`  Instructor3: fatima@company.com (IT)`);
    console.log(`  Employee1:   user@test.com (Operations)`);
    console.log(`  Employee2:   aisha@company.com (Finance)`);
    console.log(`  Employee3:   marco@company.com (Sales)`);
    console.log(`  Employee4:   priya@company.com (Engineering)`);

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
};

seed();
