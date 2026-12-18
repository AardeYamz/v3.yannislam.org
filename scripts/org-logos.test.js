const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = path.join(__dirname, '..', 'src');
const config = JSON.parse(fs.readFileSync(path.join(src, 'assets', 'config.json'), 'utf8'));
const sources = Object.values(config.logos).map((logo) => logo.src);

test('config.json hotlinks no logo', () => {
  assert.deepEqual(sources.filter((s) => /^https?:/.test(s)), []);
});

test('config.json and the committed logo files agree', () => {
  const used = sources.filter((s) => s.startsWith('assets/images/org-logos/')).map((s) => path.basename(s));
  const committed = fs.readdirSync(path.join(src, 'assets', 'images', 'org-logos'));
  assert.deepEqual(used.sort(), committed.sort());
});
