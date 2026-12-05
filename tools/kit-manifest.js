/* Lists the files in kit/ into kit/manifest.json, which the website's "Game Kit" download uses.
   Run after adding or removing files in kit/:  node tools/kit-manifest.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'kit'), out = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, f), rel = path.relative(root, p).split(path.sep).join('/');
    if (fs.statSync(p).isDirectory()) walk(p); else if (rel !== 'manifest.json') out.push(rel);
  }
})(root);
fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify({ files: out }, null, 1) + '\n');
console.log(`kit/manifest.json: ${out.length} files`);
