const fs = require('node:fs');
const path = require('node:path');

const root = path.join(process.cwd(), 'tests', 'e2e');
let changed = 0;
let prepared = 0;
let scanned = 0;

function visit(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      visit(target);
      continue;
    }
    if (!entry.isFile() || !entry.name.endsWith('.spec.js')) continue;
    scanned += 1;

    // This one browser test intentionally runs a real service worker and disables
    // image loading; route mocks cannot reliably intercept requests handled by it.
    if (entry.name === 'service-worker-navigation-cache.spec.js') continue;

    const before = fs.readFileSync(target, 'utf8');
    const after = before.replace(
      /require\((['"])@playwright\/test\1\)/g,
      "require('./fixtures')"
    );
    if (after !== before) {
      fs.writeFileSync(target, after);
      changed += 1;
    }
    if (after.includes("require('./fixtures')")) prepared += 1;
  }
}

visit(root);
if (prepared === 0 || scanned === 0) {
  throw new Error('No E2E specs were found using the deterministic Supabase fixtures.');
}
process.stdout.write(
  'Verified ' + prepared + ' E2E specs use local Supabase/Storage fixtures; updated ' +
  changed + ' spec imports.\n'
);
