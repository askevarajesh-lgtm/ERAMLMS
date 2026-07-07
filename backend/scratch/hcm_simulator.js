const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const jwt = require('jsonwebtoken');

// 1. Define the dummy user data exactly as it would come from the HCM database
const dummyHcmUser = {
  hcmId: "5090T",
  email: "sreeshmsa@eramgroup.com",
  fullName: "Sreeshma test user",
  gender:"female",
  branchCode: "ERAMHCM",
  department: "Marketing",
  status: "active"
};

// 2. Grab the shared secret from your .env
const SHARED_SECRET = process.env.HCM_SSO_SECRET || 'REPLACE_WITH_SHARED_SECRET_FROM_HCM_TEAM';

console.log("=================================================");
console.log("🏢 HCM SIMULATOR: Generating SSO Token");
console.log("=================================================");
console.log("Dummy User Data:", dummyHcmUser);

// 3. Sign the token with a 24-hour expiry (giving you enough time to click the link)
const ssoToken = jwt.sign(dummyHcmUser, SHARED_SECRET, { expiresIn: '24h' });

// 4. Generate the exact URL the HCM would redirect the browser to
const LMS_FRONTEND_URL = "http://localhost:3010"; // Your local react app
const magicLink = `${LMS_FRONTEND_URL}/sso?token=${ssoToken}`;

console.log("\n✅ Token Generated Successfully!");
console.log("\n🔗 CLICK THIS LINK TO TEST THE SSO LOGIN FLOW:");
console.log(magicLink);
console.log("\n(Ctrl+Click on Windows to open in browser)");
console.log("=================================================\n");
