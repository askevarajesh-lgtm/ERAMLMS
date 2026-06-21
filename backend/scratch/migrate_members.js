/**
 * One-time migration: converts ProjectGroup.members from the OLD format
 * (plain ObjectId strings: ["id1","id2"]) to the NEW format
 * ({ user: ObjectId, mentor: null }[]).
 *
 * Run once: node scratch/migrate_members.js
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');

require('../models/User');
require('../models/Course');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const ProjectGroup = require('../models/ProjectGroup');

  const groups = await ProjectGroup.find().lean();
  let migrated = 0;

  for (const g of groups) {
    if (!g.members || g.members.length === 0) continue;

    // Check if already in new format (has a `user` field inside)
    const firstMember = g.members[0];
    if (firstMember && typeof firstMember === 'object' && firstMember.user !== undefined) {
      console.log(`[OK] ${g.name} — already in new format, skipping`);
      continue;
    }

    // Convert: each element is a raw ObjectId string/object → wrap in { user, mentor: null }
    const newMembers = g.members.map(m => ({
      user: m._id || m,   // m might be ObjectId or plain string
      mentor: null
    }));

    await ProjectGroup.updateOne(
      { _id: g._id },
      { $set: { members: newMembers } }
    );

    console.log(`[MIGRATED] ${g.name} — ${newMembers.length} members converted`);
    migrated++;
  }

  console.log(`\nDone. ${migrated} group(s) migrated.`);
  mongoose.disconnect();
}).catch(e => { console.error(e.message); process.exit(1); });
