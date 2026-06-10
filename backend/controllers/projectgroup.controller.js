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
      .populate('members', 'fullName email department sector role')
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
      const memberIds = group.members.map(m => m._id || m);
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
    const { userIds, mentorIds } = req.body; 
    
    const group = await ProjectGroup.findById(groupId);
    if (!group) return res.status(404).json({ message: 'Project Group not found' });

    if (Array.isArray(userIds)) {
      // Find new members to enroll
      const currentMemberStrings = group.members.map(m => m.toString());
      const newMembers = userIds.filter(id => !currentMemberStrings.includes(id.toString()));
      group.members = userIds;

      // Auto-enroll new members into all already assigned courses
      for (const memberId of newMembers) {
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
      for (const memberId of group.members) {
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
