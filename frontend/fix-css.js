const fs = require('fs');
const path = 'frontend/src/components/CertificateGenerator.css';
let css = fs.readFileSync(path, 'utf8');

// Replace global body selector with wrapper
css = css.replace(/body\s*\{/g, '.certificate-generator-wrapper {');

// Prefix all dot classes, and bare elements (input, select, button)
css = css.replace(/(\n|^)(\.[a-zA-Z0-9_-]+)(?=\s*\{|\s*,|\s+)/g, '$1.certificate-generator-wrapper $2');
css = css.replace(/(\n|^)(input|select|button)(?=\s*\{|\s*,|\s+|:)/g, '$1.certificate-generator-wrapper $2');

fs.writeFileSync(path, css);
console.log('Fixed CSS scoping');
