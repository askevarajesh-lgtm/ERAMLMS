const mongoose = require('mongoose'); 
require('dotenv').config({path: './.env'}); 

mongoose.connect(process.env.MONGODB_URI).then(async () => { 
  const Course = require('./models/Course'); 
  const existingCourse = await Course.findOne(); 
  const id = existingCourse._id.toString(); 
  
  try { 
    console.log('1. CourseBundle'); 
    const CourseBundle = require('./models/CourseBundle'); 
    await CourseBundle.updateMany({ courses: id }, { $pull: { courses: id } }); 
    
    console.log('2. ProjectGroup'); 
    const ProjectGroup = require('./models/ProjectGroup'); 
    await ProjectGroup.updateMany({ assignedCourses: id }, { $pull: { assignedCourses: id } }); 
    
    console.log('3. Enrollment'); 
    const Enrollment = require('./models/Enrollment'); 
    await Enrollment.deleteMany({ courseId: id }); 
    
    console.log('4. Course'); 
    // Commenting out the actual course deletion so we don't accidentally ruin the database
    // await Course.findByIdAndDelete(id); 
    
    console.log('Success'); 
  } catch(e) { 
    console.error('Caught exactly at:', e.stack); 
  } 
  process.exit(); 
}).catch(e => console.error(e));
