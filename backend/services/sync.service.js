const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const bcrypt = require('bcrypt');

/**
 * Simulates pulling data from the HCM.
 * In production, this would be an axios.get call to the HCM API.
 */
const syncWithHCM = async () => {
  try {
    console.log('--- Starting HCM Synchronization ---');
    
    // 1. Read mock data (Source of Truth)
    const mockDataPath = path.join(__dirname, '../mock_hcm_data.json');
    const hcmUsers = JSON.parse(fs.readFileSync(mockDataPath, 'utf8'));
    
    const hcmIdsInSource = hcmUsers.map(u => u.hcmId);

    // 2. Process each user from HCM
    for (const hcmUser of hcmUsers) {
      let user = await User.findOne({ hcmId: hcmUser.hcmId });

      if (!user) {
        // New Employee - Create in LMS
        console.log(`[NEW] Creating employee: ${hcmUser.fullName}`);
        const defaultPassword = await bcrypt.hash('SkillUp2026!', 10);
        
        user = new User({
          hcmId: hcmUser.hcmId,
          fullName: hcmUser.fullName,
          email: hcmUser.email,
          password: defaultPassword, // Temporary, will use SSO eventually
          role: hcmUser.role,
          project: hcmUser.sector || "Corporate",
          department: hcmUser.department,
          nationality: hcmUser.nationality || "Global",
          status: 'active'
        });
      } else {
        // Existing Employee - Update details
        console.log(`[UPDATE] Refreshing data for: ${hcmUser.fullName}`);
        user.fullName = hcmUser.fullName;
        user.email = hcmUser.email;
        user.role = hcmUser.role;
        user.project = hcmUser.sector || "Corporate";
        user.department = hcmUser.department;
        user.nationality = hcmUser.nationality || "Global";
        user.status = 'active'; // Reactivate if they were deactivated
      }

      await user.save();
    }

    // 3. Hierarchy Mapping (Linking managers)
    console.log('--- Mapping Hierarchy ---');
    for (const hcmUser of hcmUsers) {
      if (hcmUser.managerEmail) {
        const manager = await User.findOne({ email: hcmUser.managerEmail });
        if (manager) {
          await User.findOneAndUpdate(
            { hcmId: hcmUser.hcmId },
            { managerId: manager._id }
          );
        }
      }
    }

    // 4. Deactivation Logic
    const lmsUsersWithHcmId = await User.find({ hcmId: { $exists: true } });
    const { sendEmail } = require('../utils/mailer');
    for (const lmsUser of lmsUsersWithHcmId) {
      if (!hcmIdsInSource.includes(lmsUser.hcmId)) {
        console.log(`[DEACTIVATE] Revoking access for: ${lmsUser.fullName}`);
        lmsUser.status = 'deactivated';
        await lmsUser.save();

        if (lmsUser.role === 'instructor' || lmsUser.role === 'teacher') {
          // Alert Admin
          const adminEmails = ['admin@skillup.com']; // Replace with actual admin email fetching if needed
          const subject = `ACTION REQUIRED: Instructor ${lmsUser.fullName} Deactivated from HCM`;
          const text = `The instructor ${lmsUser.fullName} (${lmsUser.email}) has been removed from the HCM. They have been deactivated in the LMS. Please review their active courses and decide whether to keep or delete them via the Admin User Management panel.`;
          
          await sendEmail(adminEmails[0], subject, text).catch(err => console.error("Failed to send instructor deactivation alert email", err));
        }
      }
    }

    console.log('--- HCM Synchronization Complete ---');
    return { success: true, message: 'Sync completed successfully' };

  } catch (error) {
    console.error('HCM Sync Error:', error);
    return { success: false, error: error.message };
  }
};

module.exports = { syncWithHCM };
