const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'frontend', 'src');
const contextPath = path.join(srcDir, 'context', 'GlobalModalToast');

const files = [
  "Pages/ProfilePage.jsx",
  "Pages/SsoCallback.jsx",
  "Pages/Payment/Payment.js",
  "components/LogIn.jsx",
  "components/NavBarDrawer.jsx",
  "components/SignUp.jsx",
  "components/TeacherComponents/EditPage.jsx",
  "components/TeacherComponents/TeacherDashboard.jsx",
  "components/UserComponents/UserNavbar.jsx",
  "components/UserComponents/LiveSessionsWidget.jsx",
  "components/UserComponents/EmailOutboxDrawer.jsx",
  "components/singlePageComps/Quiz.jsx",
  "components/Adminitems/AddCourse.jsx",
  "components/Adminitems/CategoryManager.jsx",
  "components/Adminitems/EditPage.jsx",
  "components/Adminitems/ProjectGroups.jsx"
];

files.forEach(file => {
  const filePath = path.join(srcDir, file);
  if (!fs.existsSync(filePath)) return;

  let content = fs.readFileSync(filePath, 'utf-8');
  
  if (!content.includes('useToast')) return;

  // 1. Remove useToast from chakra-ui imports
  content = content.replace(/useToast,?/g, (match, offset, fullString) => {
    // Only remove if it's inside an import statement
    const preceding = fullString.substring(Math.max(0, offset - 50), offset);
    if (preceding.includes('import')) return '';
    return match; // Keep instances like const toast = useToast()
  });

  // Clean up empty commas in import { , Button }
  content = content.replace(/{\s*,/g, '{');
  content = content.replace(/,\s*,/g, ',');
  content = content.replace(/,\s*}/g, '}');
  content = content.replace(/import\s*{\s*}\s*from\s*['"]@chakra-ui\/react['"];?\n?/g, '');

  // 2. Add custom import
  const relativePath = path.relative(path.dirname(filePath), contextPath).replace(/\\/g, '/');
  const importStatement = `import { useModalToast } from "${relativePath}";\n`;
  
  // Insert import after the last import statement or at top
  const lastImportIndex = content.lastIndexOf('import ');
  if (lastImportIndex !== -1) {
    const endOfLine = content.indexOf('\n', lastImportIndex);
    content = content.slice(0, endOfLine + 1) + importStatement + content.slice(endOfLine + 1);
  } else {
    content = importStatement + content;
  }

  // 3. Replace hook call
  content = content.replace(/useToast\(\)/g, 'useModalToast()');

  fs.writeFileSync(filePath, content);
  console.log(`Updated ${file}`);
});
