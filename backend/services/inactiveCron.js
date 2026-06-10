/**
 * inactiveCron.js
 *
 * Monthly cleanup service that freezes inactive users.
 *
 * What it does:
 *   - Finds all `employee` / `instructor` accounts with lmsStatus = 'active'
 *     that haven't logged in for 12+ months (lastLoginAt is old or null)
 *   - Sets their lmsStatus to 'inactive'
 *   - Does NOT delete any records — certificates and progress remain permanently accessible
 *
 * How to use:
 *   Import this in your backend index.js to start it:
 *   require('./services/inactiveCron');
 */

const cron = require('node-cron');
const User = require('../models/User');

const INACTIVE_MONTHS = 12;

const runInactiveCleanup = async () => {
  console.log('[InactiveCron] Running monthly user cleanup...');
  
  try {
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - INACTIVE_MONTHS);

    // Freeze users who:
    //   a) Have not logged in for 12+ months, OR
    //   b) Were created 12+ months ago and have NEVER logged in (lastLoginAt is null)
    // Excludes: super_admin and admin accounts
    const result = await User.updateMany(
      {
        lmsStatus: 'active',
        role: { $in: ['employee', 'instructor'] },
        $or: [
          { lastLoginAt: { $lt: cutoffDate } },
          { lastLoginAt: null, createdAt: { $lt: cutoffDate } }
        ]
      },
      {
        $set: { lmsStatus: 'inactive' }
      }
    );

    console.log(`[InactiveCron] Complete. Froze ${result.modifiedCount} inactive users.`);
  } catch (err) {
    console.error('[InactiveCron] Error during cleanup:', err.message);
  }
};

// Run on the 1st of every month at 2:00 AM server time
// Cron syntax: minute hour day-of-month month day-of-week
cron.schedule('0 2 1 * *', runInactiveCleanup, {
  scheduled: true,
  timezone: 'UTC'
});

console.log('[InactiveCron] Monthly user inactive cron scheduled (1st of month, 02:00 UTC)');

module.exports = { runInactiveCleanup }; // Exported so you can trigger it manually for testing
