const fs = require('node:fs');
const path = require('node:path');

const root = path.join(process.cwd(), 'tests', 'e2e');
let changed = 0;

function visit(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      visit(target);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.spec.js')) continue;
    const before = fs.readFileSync(target, 'utf8');
    const after = before.replace(
      /require\((['"])@playwright\/test\1\)/g,
      "require('./fixtures')"
    );
    if (after !== before) {
      fs.writeFileSync(target, after);
      changed += 1;
    }
  }
}

visit(root);
if (changed === 0) {
  throw new Error('No Playwright specs were wired to the deterministic image fixture.');
}
process.stdout.write('Prepared ' + changed + ' E2E specs with local Storage image fixtures.\n');
