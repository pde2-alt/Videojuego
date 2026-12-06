const fs = require('fs');
const path = require('path');
const REPO = require('path').resolve(__dirname, '..');
const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f); else if (f.endsWith('.js')) files.push(f);
  }
})(path.join(REPO, 'scripts'));

let bad = 0;
// ids created at runtime by the scripts themselves
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\.id = '([^']+)'/g)) ids.add(m[1]);
}
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const refs = new Set([...src.matchAll(/(?:\$\(|getElementById\()'([^']+)'/g)].map(m => m[1]));
  for (const id of refs) {
    if (!ids.has(id)) { console.log('MISSING #' + id + '  <- ' + path.relative(REPO, f)); bad++; }
  }
}
// every script the HTML loads must exist
for (const m of html.matchAll(/<script src="([^"]+)"/g)) {
  if (!fs.existsSync(path.join(REPO, m[1]))) { console.log('MISSING SCRIPT ' + m[1]); bad++; }
}
for (const m of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
  if (!fs.existsSync(path.join(REPO, m[1]))) { console.log('MISSING CSS ' + m[1]); bad++; }
}
console.log(bad ? bad + ' broken references' : 'all ' + files.length + ' scripts and their DOM ids resolve');
process.exit(bad ? 1 : 0);
