const fs = require('fs');
const path = require('path');

const basePath = 'c:/Users/emilm/Desktop/Elearning-Platform-Using-MERN-main/frontend/src';

const files = [
  'components/Adminitems/AddVideos.jsx',
  'components/Adminitems/GetVideos.jsx',
  'components/Adminitems/TeacherInsights.jsx',
  'components/singlePageComps/SinglePage.jsx',
  'components/TeacherComponents/AddCourse.jsx',
  'components/TeacherComponents/AddTeacherVideos.jsx',
  'components/TeacherComponents/GetTeacherVideos.jsx',
  'components/TeacherComponents/TeacherCourses.jsx',
];

for (const rel of files) {
  const f = path.join(basePath, rel);
  try {
    let content = fs.readFileSync(f, 'utf8');
    
    if (content.includes('toast({') && !content.includes('const { toast')) {
      // Find the component function start and add destructure after first line with const/let
      // Pattern: find "const ComponentName = ..." then add after the opening brace
      // Simple approach: find first "useDispatch" or "useSelector" or "useParams" or "useState" and add before it
      const hookLine = '  const { toast, confirm } = useModalToast();\n';
      
      // Try to insert after the first useDispatch/useSelector/useState call
      const patterns = [
        /^(\s*const dispatch = useDispatch\(\);?\s*\n)/m,
        /^(\s*const store = useSelector[^;]+;\s*\n)/m,
        /^(\s*const \[[\w]+, set[\w]+\] = useState[^;]+;\s*\n)/m,
        /^(\s*const navigate = useNavigate\(\);?\s*\n)/m,
      ];
      
      let inserted = false;
      for (const pat of patterns) {
        if (pat.test(content)) {
          content = content.replace(pat, '$1' + hookLine);
          inserted = true;
          break;
        }
      }
      
      if (!inserted) {
        // Fallback: insert after the function opening
        content = content.replace(
          /^(const \w+ = \([^)]*\) => \{\s*\n)/m,
          '$1' + hookLine
        );
      }
      
      fs.writeFileSync(f, content);
      console.log('Fixed:', rel);
    } else {
      console.log('OK:', rel);
    }
  } catch (err) {
    console.log('Error:', rel, '-', err.message);
  }
}
console.log('Done!');
