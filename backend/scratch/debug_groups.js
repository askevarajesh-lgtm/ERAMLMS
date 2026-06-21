const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');

require('../models/User');
require('../models/Course');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const ProjectGroup = require('../models/ProjectGroup');
  const Enrollment = require('../models/Enrollment');

  const groups = await ProjectGroup.find()
    .populate('members.user', 'fullName email')
    .populate('assignedCourses.courseId', 'title');

  for (const g of groups) {
    console.log('\n--- GROUP:', g.name);
    const memberIds = g.members.map(m => m.user?._id).filter(Boolean);
    const courseIds = g.assignedCourses.map(c => c.courseId?._id).filter(Boolean);
    console.log('  uniqueMembers:', memberIds.length, '| courses:', courseIds.length);

    if (memberIds.length === 0 || courseIds.length === 0) {
      console.log('  SKIP — no members or courses');
      continue;
    }

    const enrollments = await Enrollment.find({
      userId: { $in: memberIds },
      courseId: { $in: courseIds }
    }).populate('userId', 'fullName').populate('courseId', 'title');

    console.log('  enrollments found:', enrollments.length);
    for (const e of enrollments) {
      console.log('    -', e.userId?.fullName, '|', e.courseId?.title, '| status:', e.status, '| progress:', e.progress);
    }
  }

  mongoose.disconnect();
}).catch(e => { console.error(e.message); process.exit(1); });
