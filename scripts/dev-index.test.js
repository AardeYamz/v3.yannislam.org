const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { renderDevIndex, writeDevIndex, PLACEHOLDER } = require('./dev-index.js');
const { GA_PLACEHOLDER } = require('./inject-env.js');

const SRC_INDEX = path.join(__dirname, '..', 'src', 'index.html');
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'dev-index-'));

test('replaces the placeholder everywhere it appears', () => {
  const html = `<script src="gtag/js?id=${PLACEHOLDER}"></script><script>gtag('config', '${PLACEHOLDER}');</script>`;

  const out = renderDevIndex(html);

  assert.equal(out, `<script src="gtag/js?id=${GA_PLACEHOLDER}"></script><script>gtag('config', '${GA_PLACEHOLDER}');</script>`);
  assert.equal(out.includes(PLACEHOLDER), false);
});

test('changes nothing else in the markup', () => {
  const html = '<!doctype html>\n<html lang="en">\n<body><app-root></app-root></body>\n</html>\n';

  assert.equal(renderDevIndex(html), html);
});

test('writes the rendered markup to the target path', () => {
  const dir = tmpDir();
  const source = path.join(dir, 'index.html');
  const target = path.join(dir, 'nested', 'index.dev.html');
  fs.writeFileSync(source, `<meta content="${PLACEHOLDER}">`);

  assert.equal(writeDevIndex(source, target), target);
  assert.equal(fs.readFileSync(target, 'utf8'), `<meta content="${GA_PLACEHOLDER}">`);
});

test('src/index.html still carries the placeholder the production build substitutes', () => {
  // If someone replaced the token in the source file, scripts/inject-env.js
  // would have nothing to substitute and the build would ship whatever value
  // was hardcoded — including a real measurement ID. Keep the token.
  const html = fs.readFileSync(SRC_INDEX, 'utf8');

  assert.ok(html.includes(PLACEHOLDER), 'src/index.html must keep %GOOGLE_ANALYTICS_ID%');
  assert.equal(renderDevIndex(html).includes(PLACEHOLDER), false);
});

test('renders the real index.html with the inert ID and no live request left behind', () => {
  const out = renderDevIndex(fs.readFileSync(SRC_INDEX, 'utf8'));

  assert.ok(out.includes(`gtag/js?id=${GA_PLACEHOLDER}`));
  assert.ok(out.includes(`gtag('config', '${GA_PLACEHOLDER}')`));
});
