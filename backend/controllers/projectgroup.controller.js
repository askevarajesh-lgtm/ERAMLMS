const ProjectGroup = require('../models/ProjectGroup');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const Course = require('../models/Course');

exports.createGroup = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Project Group name is required' });

    const group = new ProjectGroup({
      name,
      description,
      members: [],
      assignedCourses: [],
      createdBy: req.user.userId
    });

    await group.save();
    res.status(201).json({ message: 'Project Group created successfully', group });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getGroups = async (req, res) => {
  try {
    const groups = await ProjectGroup.find()
      .populate('members.user', 'fullName email department sector role')
      .populate('members.mentor', 'fullName email department sector role')
      .populate('mentors', 'fullName email department sector role')
      .populate('assignedCourses.courseId', 'title category teacher')
      .populate('createdBy', 'fullName email')
      .sort({ createdAt: -1 });
      
    // Enforce real-time telemetry populate
    const groupsWithProgress = await Promise.all(groups.map(async (group) => {
      const groupObj = group.toObject();
      
      // Filter out any orphaned or deleted courses from the payload
      groupObj.assignedCourses = groupObj.assignedCourses.filter(c => c.courseId);

      // Load all enrollment logs for the group members in the assigned courses
      const memberIds = group.members.map(m => m.user?._id || m.user || m);
      const assignedCourseIds = groupObj.assignedCourses.map(c => typeof c.courseId === 'object' ? c.courseId._id : c.courseId);
      
      const enrollments = await Enrollment.find({ 
        userId: { $in: memberIds },
        courseId: { $in: assignedCourseIds }
      })
        .populate('userId', 'fullName email department')
        .populate('courseId', 'title teacher');
        
      groupObj.enrollments = enrollments.map(e => ({
        _id: e._id,
        userId: e.userId?._id,
        userEmail: e.userId?.email,
        userName: e.userId?.fullName,
        userDepartment: e.userId?.department || 'Operations',
        courseId: e.courseId?._id,
        courseTitle: e.courseId?.title || 'Unknown Course',
        teacherName: e.courseId?.teacher || 'Senior Trainer',
        progress: e.progress || 0,
        status: e.status || 'Not Started'
      }));
      
      return groupObj;
    }));

    res.status(200).json(groupsWithProgress);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.addMembers = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userIds, mentorIds, memberPairs } = req.body; 
    
    const group = await ProjectGroup.findById(groupId);
    if (!group) return res.status(404).json({ message: 'Project Group not found' });

    let finalMembers = [];
    let newMemberIds = [];

    if (memberPairs && Array.isArray(memberPairs)) {
      const currentMemberStrings = group.members.map(m => (m.user ? m.user.toString() : m.toString()));
      
      finalMembers = memberPairs.map(p => ({
        user: p.userId,
        mentor: p.mentorId && p.mentorId !== "" ? p.mentorId : null
      }));

      newMemberIds = memberPairs
        .map(p => p.userId)
        .filter(id => id && !currentMemberStrings.includes(id.toString()));
    } else if (Array.isArray(userIds)) {
      const currentMemberStrings = group.members.map(m => (m.user ? m.user.toString() : m.toString()));
      
      finalMembers = userIds.map((id, index) => ({
        user: id,
        mentor: (mentorIds && mentorIds[index] && mentorIds[index] !== "") ? mentorIds[index] : null
      }));

      newMemberIds = userIds.filter(id => !currentMemberStrings.includes(id.toString()));
    }

    if (finalMembers.length > 0 || Array.isArray(userIds) || Array.isArray(memberPairs)) {
      group.members = finalMembers;

      // Auto-enroll new members into all already assigned courses
      for (const memberId of newMemberIds) {
        for (const assignment of group.assignedCourses) {
          const existingEnrollment = await Enrollment.findOne({ userId: memberId, courseId: assignment.courseId });
          if (!existingEnrollment) {
            const enrollment = new Enrollment({
              userId: memberId,
              courseId: assignment.courseId,
              projectGroupId: group._id,
              dueDate: assignment.dueDate,
              status: 'Not Started',
              progress: 0
            });
            await enrollment.save();
          } else if (!existingEnrollment.projectGroupId) {
            existingEnrollment.projectGroupId = group._id;
            await existingEnrollment.save();
          }
        }
      }
    }

    if (Array.isArray(mentorIds)) {
      group.mentors = mentorIds;
    }

    await group.save();

    res.status(200).json({ message: 'Group roster updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.assignCourse = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { courseId, courseIds, dueDate } = req.body;

    const group = await ProjectGroup.findById(groupId);
    if (!group) return res.status(404).json({ message: 'Project Group not found' });

    const coursesToAssign = courseIds || (courseId ? [courseId] : []);
    
    // Sync the assigned courses list (allows unchecking)
    const newAssignedCourses = [];
    
    for (const id of coursesToAssign) {
      // Check if course already assigned to preserve its original due date if no new one provided
      const alreadyAssigned = group.assignedCourses.find(c => c.courseId.toString() === id);
      
      newAssignedCourses.push({
        courseId: id,
        dueDate: dueDate ? new Date(dueDate) : (alreadyAssigned ? alreadyAssigned.dueDate : undefined)
      });

      // Bulk enroll all current members
      const User = require('../models/User');
      const Course = require('../models/Course');
      const { sendMail } = require('../utils/mailer');
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3010';

      const targetCourse = await Course.findById(id);

      for (const member of group.members) {
        const memberId = member.user || member;
        if (!memberId) continue;
        
        const existingEnrollment = await Enrollment.findOne({ userId: memberId, courseId: id });
        if (!existingEnrollment) {
          const enrollment = new Enrollment({
            userId: memberId,
            courseId: id,
            projectGroupId: group._id,
            dueDate: dueDate ? new Date(dueDate) : undefined,
            status: 'Not Started',
            progress: 0
          });
          await enrollment.save();

          // Send Email to the newly assigned member
          if (targetCourse) {
            const u = await User.findById(memberId);
            if (u && u.email) {
              const courseUrl = `${frontendUrl}/course/${targetCourse._id}`;
              const mailBody = `
                <div style="font-family: 'Inter', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px; color: #1A202C;">
                  <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #6B46C1; font-weight: 800; font-size: 32px; letter-spacing: -1px; margin: 0;">SkillUp</h1>
                    <p style="color: #718096; font-size: 14px; margin: 5px 0 0 0;">Internal Corporate Learning Platform</p>
                  </div>
                  <div style="background-color: #F7FAFC; border-radius: 16px; padding: 30px; border: 1px solid #E2E8F0; box-shadow: 0 4px 6px rgba(0,0,0,0.02);">
                    <h2 style="font-size: 20px; font-weight: 700; color: #2D3748; margin-top: 0; margin-bottom: 15px;">New Course Assigned</h2>
                    <p style="font-size: 16px; line-height: 1.6; color: #4A5568; margin-bottom: 20px;">
                      Hello ${u.fullName || 'Employee'}, you have been assigned to the mandatory corporate training course via your group: <strong style="color: #6B46C1;">${targetCourse.title}</strong>.
                    </p>
                    ${dueDate ? `<p style="font-size: 14px; color: #E53E3E; font-weight: 700; margin-bottom: 20px;">⏰ Deadline: ${new Date(dueDate).toLocaleDateString()}</p>` : ''}
                    <div style="text-align: center;">
                      <a href="${courseUrl}" style="display: inline-block; background: linear-gradient(135deg, #6B46C1 0%, #4D2DB7 100%); color: #FFFFFF; font-weight: 700; font-size: 16px; padding: 16px 32px; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 12px rgba(107, 70, 193, 0.25);">Start Training Now</a>
                    </div>
                  </div>
                </div>
              `;
              await sendMail({
                to: u.email,
                subject: `[SkillUp] Course Assigned: ${targetCourse.title}`,
                body: mailBody,
                type: 'course-invite'
              });
            }
          }
        } else if (!existingEnrollment.projectGroupId) {
           existingEnrollment.projectGroupId = group._id;
           await existingEnrollment.save();
        }
      }
    }
    
    group.assignedCourses = newAssignedCourses;
    await group.save();

    res.status(200).json({ message: 'Courses assigned to group and enrollments generated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.deleteGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    await ProjectGroup.findByIdAndDelete(groupId);
    // Optionally: We could remove enrollments, but usually we keep them for audit trails
    res.status(200).json({ message: 'Project Group deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
