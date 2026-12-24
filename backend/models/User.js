const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // ── HCM Integration ──────────────────────────────────────────────────────────
  // The unique employee ID from the HCM system. This is the primary sync key.
  // `sparse: true` allows null (for the SuperAdmin bypass account which has no HCM ID).
  hcmId: {
    type: String,
    unique: true,
    sparse: true
  },

  // ── Personal Identity ─────────────────────────────────────────────────────────
  fullName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },

  // ── Organizational Context (synced from HCM JWT on every login) ───────────────
  // Mapped directly from `branchId` in the HCM JWT payload.
  // This is the primary company scoping key used by companyIsolation middleware.
  companyId: {
    type: String,
    default: null
  },
  // Human-readable company name (defaults to ERAMHCM)
  companyName: {
    type: String,
    default: 'ERAMHCM'
  },
  // Fixed organizational branch
  branch: {
    type: String,
    default: null
  },
  linkedin: { type: String, default: "" },
  portfolio: { type: String, default: "" },

  hasCompletedLna: {
    type: Boolean,
    default: false
  },

  points: { type: Number, default: 0 },
  department: {
    type: String,
    default: 'General'
  },
  designation: {
    type: String,
    default: null
  },

  // ── LMS Role (managed INSIDE the LMS only — never set from HCM payload) ───────
  // All SSO users start as 'employee'. Admins promote users to instructor/admin.
  // `isSuperAdminBypass` accounts can use local password login.
  role: {
    type: String,
    required: true,
    enum: ['super_admin', 'admin', 'instructor', 'employee'],
    default: 'employee'
  },

  // ── Account Status ────────────────────────────────────────────────────────────
  // `active`   — Normal, can log in via SSO
  // `inactive` — Frozen account. Hidden from some dashboards but certificates and work remain.
  //              Set automatically by HCM status: "terminated" or "inactive".
  // `suspended` — Manually suspended by Admin. Blocked from login.
  lmsStatus: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },

  // ── Auth ──────────────────────────────────────────────────────────────────────
  // Only set for the SuperAdmin bypass account. SSO users have no password.
  password: {
    type: String,
    required: false
  },
  // Flag: if true, this account is allowed to use local email/password login.
  // All SSO employees are blocked from local login (redirected to HCM).
  isSuperAdminBypass: {
    type: Boolean,
    default: false
  },

  // ── Misc / Legacy fields ──────────────────────────────────────────────────────
  gender: {
    type: String,
    enum: ['male', 'female', ''],
    default: ''
  },
  nationality: {
    type: String,
    default: 'Global'
  },
  project: {
    type: String,
    default: null
  },
  managerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },

  // ── OTP fields (used by email SSO fallback) ───────────────────────────────────
  ssoOtp: { type: String },
  ssoOtpExpires: { type: Date },
  resetPasswordOtp: { type: String },
  resetPasswordExpires: { type: Date },
  resetPasswordAttempts: { type: Number, default: 0 },

  // ── Tracking ──────────────────────────────────────────────────────────────────
  // Updated on every successful SSO login. Used by the cleanup cron to find
  // genuinely inactive accounts (archived if > 12 months since last login).
  lastLoginAt: {
    type: Date,
    default: null
  },

  // ── LNA Tracking ──────────────────────────────────────────────────────────────
  lastLnaMonthlySurvey: {
    type: Date,
    default: null
  },
  lnaCategoryScores: [
    {
      category: String,
      score: { type: Number, default: 0 },
      lastUpdated: { type: Date, default: Date.now },
      breakdown: {
        timePercent: { type: Number, default: 0 },
        surveyPercent: { type: Number, default: 0 },
        quizPercent: { type: Number, default: 0 }
      },
      history: [
        {
          score: { type: Number, default: 0 },
          date: { type: Date, default: Date.now }
        }
      ]
    }
  ]

}, {
  timestamps: true // createdAt, updatedAt
});

module.exports = mongoose.model('User', userSchema);
