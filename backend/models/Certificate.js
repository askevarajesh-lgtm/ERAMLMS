const mongoose = require('mongoose');

/**
 * Certificate Schema
 *
 * Each record represents a certificate earned by a user for completing a course.
 *
 * CRITICAL: These records must NEVER be deleted, even if the user is archived
 * (left the company). The `publicVerifyUrl` is what gets posted to LinkedIn
 * and must remain accessible forever.
 *
 * Public verification URL pattern:
 *   https://lms.company.com/verify-certificate/<certificateId>
 *
 * This URL is public (no auth required) and returns:
 *   - Recipient's full name
 *   - Course title
 *   - Issue date
 *   - Expiry date (if applicable)
 */
const certificateSchema = new mongoose.Schema({
  // ── The public-facing ID ───────────────────────────────────────────────────
  // Short, URL-safe, human-readable code, e.g. "CERT-A1B2C3D4".
  // This is what goes in the LinkedIn URL.
  certificateId: {
    type: String,
    required: true,
    unique: true
  },

  // ── References ─────────────────────────────────────────────────────────────
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },

  // ── Dates ──────────────────────────────────────────────────────────────────
  issueDate: {
    type: Date,
    default: Date.now
  },
  // Optional expiry for time-sensitive certifications (e.g., security courses
  // that must be renewed annually). Null means it never expires.
  expiryDate: {
    type: Date,
    default: null
  },

  // ── Public Metadata (denormalized for fast public verification) ────────────
  // We store a snapshot of the user's name and course title at the time
  // of issuance. This means even if the course is renamed or the user
  // changes their name, the certificate still shows the correct info.
  recipientName: {
    type: String,
    default: null // Populated on creation if not provided
  },
  courseTitle: {
    type: String,
    default: null // Populated on creation if not provided
  },
  companyName: {
    type: String,
    default: null // Which company this was issued under
  }

}, {
  timestamps: true
});

// ── Indexes ────────────────────────────────────────────────────────────────────
// Fast lookup by userId (for "my certificates" page)
certificateSchema.index({ userId: 1 });
// Fast lookup for the public verification page
certificateSchema.index({ certificateId: 1 });

const Certificate = mongoose.model('Certificate', certificateSchema);
module.exports = Certificate;
