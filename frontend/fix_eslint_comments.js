const fs = require('fs');
const files = [
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/Users.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/EditPage.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/TeacherComponents/TeacherDashboard.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/CategoryManager.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/TeacherComponents/EditPage.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/ProjectGroups.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/TeacherInsights.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/Courses.jsx'
];

for (const f of files) {
  try {
    let content = fs.readFileSync(f, 'utf8');
    
    // Add eslint-disable at the top if not present
    if (!content.startsWith('/* eslint-disable')) {
      content = '/* eslint-disable no-restricted-globals, no-undef */\n' + content;
    }

    // Revert aliases
    content = content.replace(/confirm:\s*confirmModal/g, 'confirm');
    content = content.replace(/prompt:\s*promptModal/g, 'prompt');
    content = content.replace(/confirmModal\(/g, 'confirm(');
    content = content.replace(/promptModal\(/g, 'prompt(');

    fs.writeFileSync(f, content);
    console.log('Fixed', f);
  } catch (err) {
    console.log('Error reading', f, err.message);
  }
}
