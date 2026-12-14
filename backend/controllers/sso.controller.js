/**
 * sso.controller.js
 *
 * Handles the Just-In-Time (JIT) SSO flow from the HCM system.
 *
 * Flow:
 * 1. HCM generates a short-lived JWT (60s) signed with a shared secret.
 * 2. HCM redirects the user's browser to: GET /api/auth/sso?token=<JWT>
 * 3. This controller validates the JWT, then upserts the user in MongoDB.
 * 4. Returns a local LMS session token.
 *
 * Security:
 * - Signature validated with HCM_SSO_SECRET env var.
 * - Clock drift handled with a 90-second leeway window.
 * - One-time-use: token is consumed immediately after validation (replay protection).
 * - Users with `status: "terminated"` in the JWT are immediately archived (soft-deleted).
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Branch = require('../models/Branch');

// ── Replay Attack Protection ──────────────────────────────────────────────────
// In-memory Set of consumed token signatures. Prevents the same token being
// used more than once (e.g., if user bookmarks the redirect URL).
// Cleared every 5 minutes since tokens expire in 60 seconds anyway.
const consumedTokens = new Set();
setInterval(() => {
  consumedTokens.clear();
}, 5 * 60 * 1000);

// ── The HCM SSO statuses that should cause the user to be blocked / archived ──
const TERMINATED_STATUSES = new Set(['terminated', 'suspended', 'inactive', 'deleted']);

exports.verifyToken = async (req, res) => {
  try {
    // Support both GET (redirect from HCM) and POST (manual API test)
    const token = req.query.token || req.body.token;

    if (!token) {
      return res.status(400).json({ message: 'SSO token is required' });
    }

    // ── Step 1: Replay Check ────────────────────────────────────────────────
    if (consumedTokens.has(token)) {
      return res.status(403).json({ 
        message: 'This SSO link has already been used. Please go back to HCM and click "Open LMS" again to get a fresh link.' 
      });
    }

    // ── Step 2: Cryptographic Signature Verification ─────────────────────────
    const secret = process.env.HCM_SSO_SECRET;
    if (!secret) {
      console.error('FATAL: HCM_SSO_SECRET environment variable is not set!');
      return res.status(500).json({ message: 'SSO not configured on this server.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, secret, {
        algorithms: ['HS256'],
        // Allow up to 90 seconds of clock drift between HCM and LMS servers.
        // This is the answer to the "Clock Drift" edge case from our architecture doc.
        clockTolerance: 90
      });
    } catch (verifyErr) {
      console.error('SSO JWT verification failed:', verifyErr.message);
      if (verifyErr.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          message: 'SSO link has expired. Please go back to HCM and click "Open LMS" again.' 
        });
      }
      return res.status(401).json({ 
        message: 'Invalid SSO token. The signature could not be verified.' 
      });
    }

    // ── Step 3: Consume the token (prevent replay) ───────────────────────────
    consumedTokens.add(token);

    // ── Step 4: Validate required payload fields ─────────────────────────────
    const { hcmId, name, fullName, email, branchCode, companyCode, department, gender, status } = decoded;
    
    const resolvedName = fullName || name;
    const resolvedEmail = email?.toLowerCase()?.trim();
    const resolvedBranchCode = branchCode?.trim() || companyCode?.trim();

    if (!hcmId || !resolvedEmail || !resolvedName || !resolvedBranchCode) {
      return res.status(400).json({ 
        message: 'Invalid SSO Token Payload. Missing required fields: hcmId, email, fullName, or companyCode/branchCode.' 
      });
    }

    // ── Step 4.5: Ensure Branch exists in LMS ─────────────────────────────────
    // We map branchCode to the Branch 'name' field in the LMS to preserve compatibility
    await Branch.findOneAndUpdate(
      { name: resolvedBranchCode },
      { $set: { name: resolvedBranchCode } },
      { upsert: true, new: true }
    );

    // ── Step 5: Handle terminated/suspended/inactive employees ────────────────
    // If HCM explicitly marks this user as terminated/inactive, set them as 'inactive'
    // in the LMS and block access. Their work and certificates remain intact.
    if (status && TERMINATED_STATUSES.has(status.toLowerCase())) {
      // Set to inactive if they exist in our DB
      await User.findOneAndUpdate(
        { $or: [{ hcmId }, { email: resolvedEmail }] },
        { lmsStatus: 'inactive' }
      );
      return res.status(403).json({ 
        message: 'Your HCM account is marked as inactive. Please contact HR if you believe this is an error.' 
      });
    }

    // ── Step 6: JIT Provisioning — Create or Update the user ─────────────────
    // We look up by `hcmId` first or `email`.
    // This allows us to "link" the HCM account to an existing LMS account that has the same email.
    const syncFields = {
      fullName: resolvedName,
      email: resolvedEmail,
      // Only update these HCM-owned fields. LMS role is NOT overwritten here.
      ...(hcmId && { hcmId }),
      companyId: resolvedBranchCode,        // The HCM branchCode is now the absolute truth for companyId and companyName
      companyName: resolvedBranchCode,
      ...(department && { department }),
      ...(gender && { gender }),
      lmsStatus: 'active',
      lastLoginAt: new Date()
    };

    const filterQuery = {
      $or: [
        { email: resolvedEmail },
        ...(hcmId ? [{ hcmId }] : [])
      ]
    };

    let user = await User.findOne(filterQuery);

    const bcrypt = require('bcrypt');

    if (user) {
      // If the user already existed but had no password (e.g. from an old import), give them the default
      if (!user.password) {
        user.password = await bcrypt.hash('123456', 10);
      }
      // Update the existing user with the fresh HCM data
      Object.assign(user, syncFields);
      await user.save();
    } else {
      // Create a brand new user
      const defaultPassword = await bcrypt.hash('123456', 10);
      user = new User({
        ...syncFields,
        role: 'employee',
        isSuperAdminBypass: false,
        password: defaultPassword
      });
      await user.save();
    }

    // ── Step 7: Auto-enroll any pending course invites for new users ──────────
    try {
      const CourseInvite = require('../models/CourseInvite');
      const Enrollment = require('../models/Enrollment');
      const invites = await CourseInvite.find({
        email: new RegExp('^' + resolvedEmail + '$', 'i'),
        status: 'pending'
      });
      for (const invite of invites) {
        const existing = await Enrollment.findOne({ userId: user._id, courseId: invite.courseId });
        if (!existing) {
          await new Enrollment({
            userId: user._id,
            courseId: invite.courseId,
            status: 'Not Started',
            progress: 0,
            completedSections: [],
            dueDate: invite.dueDate ? new Date(invite.dueDate) : undefined
          }).save();
        }
        invite.status = 'used';
        await invite.save();
      }
    } catch (inviteErr) {
      // Non-fatal — don't block login if invite auto-enroll fails
      console.error('Auto-enroll on SSO login failed (non-fatal):', inviteErr.message);
    }

    // ── Step 8: Issue a local LMS session token ──────────────────────────────
    // This is the token the LMS frontend will use for all subsequent API calls.
    // It includes companyId so the frontend can scope UI without extra API calls.
    const lmsToken = jwt.sign(
      {
        userId: user._id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        companyId: user.companyId,
        companyName: user.companyName,
        department: user.department,
        hasCompletedLna: user.hasCompletedLna
      },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    console.log(`SSO Login: [${user.role}] ${user.fullName} (${user.email}) | Company: ${user.companyId || 'N/A'}`);

    return res.status(200).json({
      success: true,
      token: lmsToken,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        companyName: user.companyName,
        department: user.department,
        hasCompletedLna: user.hasCompletedLna
      }
    });

  } catch (err) {
    console.error('SSO Controller Error:', err);
    return res.status(500).json({ 
      message: 'Internal authentication server error',
      error: err.message,
      stack: err.stack
    });
  }
};
