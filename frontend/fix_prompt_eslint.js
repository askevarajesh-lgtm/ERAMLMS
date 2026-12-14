const fs = require('fs');
const files = [
  'C:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src/components/Adminitems/Users.jsx'
];

for (const f of files) {
  try {
    let content = fs.readFileSync(f, 'utf8');
    let changed = false;

    if (content.match(/toast,\s*confirmModal,\s*prompt\s*\}/)) {
      content = content.replace(/toast,\s*confirmModal,\s*prompt\s*\}/g, 'toast, confirmModal, prompt: promptModal }');
      changed = true;
    } else if (content.match(/toast,\s*confirm:\s*confirmModal,\s*prompt\s*\}/)) {
      content = content.replace(/toast,\s*confirm:\s*confirmModal,\s*prompt\s*\}/g, 'toast, confirm: confirmModal, prompt: promptModal }');
      changed = true;
    } else if (content.match(/confirm:\s*confirmModal,\s*prompt\s*\}/)) {
      content = content.replace(/confirm:\s*confirmModal,\s*prompt\s*\}/g, 'confirm: confirmModal, prompt: promptModal }');
      changed = true;
    }

    if (content.includes('await prompt({')) {
      content = content.replace(/await prompt\(\{/g, 'await promptModal({');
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
