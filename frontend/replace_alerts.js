const fs = require('fs');
const path = require('path');

const basePath = 'c:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src';

const files = [
  'components/Adminitems/GetVideos.jsx',
  'components/Adminitems/CategoryManager.jsx',
  'components/Adminitems/AddCourse.jsx',
  'components/Adminitems/EditPage.jsx',
  'components/Adminitems/ProjectGroups.jsx',
  'components/Adminitems/TeacherInsights.jsx',
  'components/TeacherComponents/TeacherDashboard.jsx',
  'components/TeacherComponents/EditPage.jsx',
  'components/TeacherComponents/TeacherCourses.jsx',
  'components/TeacherComponents/AddTeacherVideos.jsx',
  'components/TeacherComponents/GetTeacherVideos.jsx',
  'components/TeacherComponents/AddCourse.jsx',
  'components/Adminitems/AddVideos.jsx',
  'components/singlePageComps/SinglePage.jsx',
];

for (const rel of files) {
  const f = path.join(basePath, rel);
  try {
    let content = fs.readFileSync(f, 'utf8');
    let changed = false;

    if (content.includes('alert(') || content.includes('window.confirm(') || content.includes('window.prompt(')) {
      // Add import if not present
      if (!content.includes('useModalToast')) {
        const lines = content.split('\n');
        let lastImportIdx = 0;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].trimStart().startsWith('import ')) {
            lastImportIdx = i;
          }
        }
        lines.splice(lastImportIdx + 1, 0, `import { useModalToast } from "../../context/GlobalModalToast";`);
        content = lines.join('\n');
        changed = true;
      }

      // Simple alert replacements
      content = content.replace(/\balert\("([^"]+)"\);/g, (match, msg) => {
        if (msg.includes('Error') || msg.includes('Failed') || msg.includes('failed')) {
          return `toast({ title: "Error", description: "${msg}", status: "error" });`;
        } else if (msg.includes('Success') || msg.includes('Deleted') || msg.includes('Added') || msg.includes('Updated') || msg.includes('uploaded')) {
          return `toast({ title: "${msg}", status: "success", duration: 2000 });`;
        } else {
          return `toast({ title: "${msg}", status: "info" });`;
        }
      });

      // Template literal alerts: alert(`...`)
      content = content.replace(/\balert\(`([^`]+)`\);/g, (match, msg) => {
        if (msg.includes('Error') || msg.includes('Failed') || msg.includes('error') || msg.includes('failed')) {
          return `toast({ title: "Error", description: \`${msg}\`, status: "error" });`;
        } else if (msg.includes('Deleted') || msg.includes('Success') || msg.includes('Added') || msg.includes('invited')) {
          return `toast({ title: \`${msg}\`, status: "success", duration: 2000 });`;
        } else {
          return `toast({ title: \`${msg}\`, status: "info" });`;
        }
      });

      // Concatenated alerts: alert("text" + expr)
      content = content.replace(/\balert\("([^"]+)" \+ ([^)]+)\);/g, (match, prefix, expr) => {
        if (prefix.includes('Error') || prefix.includes('Failed') || prefix.includes('failed')) {
          return `toast({ title: "Error", description: "${prefix}" + ${expr}, status: "error" });`;
        } else {
          return `toast({ title: "${prefix}" + ${expr}, status: "info" });`;
        }
      });

      // Complex alerts with ternary: alert(expr ? "a" : "b")
      content = content.replace(/\balert\(([^;]+)\);/g, (match, expr) => {
        // skip if already converted
        if (expr.includes('toast(')) return match;
        return `toast({ title: ${expr}, status: "info" });`;
      });

      // Replace simple window.confirm patterns
      content = content.replace(
        /if\s*\(!window\.confirm\("([^"]+)"\)\)\s*return;/g,
        (match, msg) => `{ const _c = await confirm({ title: "Confirm", description: "${msg}", status: "warning" }); if (!_c) return; }`
      );
      content = content.replace(
        /if\s*\(window\.confirm\("([^"]+)"\)\)\s*\{/g,
        (match, msg) => `{ const _c = await confirm({ title: "Confirm", description: "${msg}", status: "warning" }); if (_c) {`
      );

      changed = true;
    }

    if (changed) {
      fs.writeFileSync(f, content);
      console.log('Updated:', rel);
    } else {
      console.log('No changes:', rel);
    }
  } catch (err) {
    console.log('Error:', rel, '-', err.message);
  }
}
console.log('Done!');
