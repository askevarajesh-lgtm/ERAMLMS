const fs = require('fs');
const files = [
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/CategoryManager.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/Courses.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/EditPage.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/ProjectGroups.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/TeacherInsights.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/Users.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/TeacherComponents/EditPage.jsx',
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/TeacherComponents/TeacherDashboard.jsx'
];

for (const f of files) {
  try {
    let content = fs.readFileSync(f, 'utf8');
    let changed = false;

    if (content.match(/toast,\s*confirm\s*\}/)) {
      content = content.replace(/toast,\s*confirm\s*\}/g, 'toast, confirm: confirmModal }');
      changed = true;
    }
    
    // Also catch cases where they might have destructured { confirm } alone, though unlikely
    if (content.includes('const { confirm } = useModalToast();')) {
      content = content.replace('const { confirm } = useModalToast();', 'const { confirm: confirmModal } = useModalToast();');
      changed = true;
    }

    if (content.includes('await confirm({')) {
      content = content.replace(/await confirm\(\{/g, 'await confirmModal({');
      changed = true;
    }

    if (changed) {
      fs.writeFileSync(f, content);
      console.log('Fixed', f);
    }
  } catch (err) {
    console.log('Error reading', f, err.message);
  }
}
