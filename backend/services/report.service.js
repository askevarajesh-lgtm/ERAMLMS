const cron = require('node-cron');
const nodemailer = require('nodemailer');
const exceljs = require('exceljs');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
require('dotenv').config();

// Dummy configuration (User will update .env later)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.example.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'admin@example.com',
    pass: process.env.SMTP_PASS || 'password123'
  }
});

const generateAndSendReport = async (manager) => {
  try {
    const workbook = new exceljs.Workbook();
    workbook.creator = 'ERAM LMS System';
    
    const worksheet = workbook.addWorksheet('Monthly Progress Report');
    worksheet.columns = [
      { header: 'Employee Name', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Company/Branch', key: 'company', width: 20 },
      { header: 'Course Title', key: 'course', width: 30 },
      { header: 'Progress (%)', key: 'progress', width: 15 },
      { header: 'Status', key: 'status', width: 15 }
    ];

    worksheet.getRow(1).font = { bold: true };

    // Filter logic based on RBAC
    let filter = { role: 'employee' };
    if (manager.role === 'admin') {
      filter.companyId = manager.companyId; // Admin sees only their branch
    }

    const employees = await User.find(filter);
    
    for (const emp of employees) {
      const enrollments = await Enrollment.find({ userId: emp._id }).populate('courseId', 'title');
      
      for (const en of enrollments) {
        if (!en.courseId) continue;
        
        // If manager is instructor, they only see stats for courses they teach
        if (manager.role === 'instructor') {
          const course = await Course.findById(en.courseId._id);
          if (course.teacher !== manager.fullName) continue;
        }

        worksheet.addRow({
          name: emp.fullName || emp.name,
          email: emp.email,
          department: emp.department || 'N/A',
          company: emp.companyName || 'Global',
          course: en.courseId.title,
          progress: en.progress,
          status: en.status
        });
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();

    const mailOptions = {
      from: `"LMS Automated Reporting" <${process.env.SMTP_USER || 'admin@example.com'}>`,
      to: manager.email,
      subject: `Monthly LMS Progress Report - ${new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}`,
      text: `Hello ${manager.fullName},\n\nPlease find attached the monthly employee learning progress report for your scope of supervision.\n\nBest Regards,\nERAM LMS System`,
      attachments: [
        {
          filename: `Monthly_Report_${manager.fullName.replace(/\s+/g, '_')}.xlsx`,
          content: buffer,
          contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        }
      ]
    };

    await transporter.sendMail(mailOptions);
    console.log(`[CRON] Successfully emailed report to ${manager.email} (${manager.role})`);
  } catch (err) {
    console.error(`[CRON] Failed to send report to ${manager.email}:`, err.message);
  }
};

const startMonthlyReports = () => {
  // Runs on the 1st of every month at midnight
  cron.schedule('0 0 1 * *', async () => {
    console.log("[CRON] Executing Automated Monthly Reports...");
    try {
      // Find all managers who should receive reports
      const managers = await User.find({ role: { $in: ['super_admin', 'admin', 'instructor'] } });
      
      for (const manager of managers) {
        if (manager.email) {
          await generateAndSendReport(manager);
        }
      }
      console.log("[CRON] Finished generating all monthly reports.");
    } catch (err) {
      console.error("[CRON] Critical error during monthly report generation:", err);
    }
  });
  console.log("[CRON] Monthly Reporting Service initialized.");
};

module.exports = { startMonthlyReports };
